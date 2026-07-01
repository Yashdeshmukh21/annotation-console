// src/store/tasksSlice.ts
import {
  createSlice,
  createEntityAdapter,
  createAsyncThunk,
  type PayloadAction,
} from "@reduxjs/toolkit";
import type { Task, TaskFeedEvent } from "@/types/task";
import { normalizeTaskPage } from "@/lib/normalize";
import { normalizeStatus } from "@/lib/statusMap";
import { fetchTasksPage } from "@/lib/api";
import type { RootState } from "./store";

const adapter = createEntityAdapter<Task>();

type FetchStatus = "idle" | "loading" | "succeeded" | "failed";

interface TasksExtraState {
  status: FetchStatus;
  error: string | null;
  page: number;
  pageSize: number;
  total: number;
  /** True until the first successful network fetch completes. Used to show
   * cached IndexedDB data as "stale" rather than pretending it's fresh. */
  hydratedFromCache: boolean;
  /** Events for tasks not yet in the store (e.g. WS event for a task on a
   * page we haven't loaded). Buffered by task id and replayed the moment
   * that task is upserted, instead of being dropped. */
  pendingEventsByTaskId: Record<string, TaskFeedEvent[]>;
}

const initialExtraState: TasksExtraState = {
  status: "idle",
  error: null,
  page: 0,
  pageSize: 20,
  total: 0,
  hydratedFromCache: false,
  pendingEventsByTaskId: {},
};

export const fetchTasks = createAsyncThunk(
  "tasks/fetchTasks",
  async (params: { page: number; pageSize?: number }) => {
    const raw = await fetchTasksPage({
      page: params.page,
      pageSize: params.pageSize ?? 20,
    });
    return normalizeTaskPage(raw);
  }
);

function applyEvent(task: Task, event: TaskFeedEvent): Task {
  switch (event.kind) {
    case "task.updated":
      // status here is raw/messy from the WS stream too — reuse the same
      // mapping the REST path uses so both entry points agree.
      return {
        ...task,
        status: normalizeStatus(event.payload.status),
        updatedAt: event.payload.updatedAt,
      };
    case "task.assigned":
      return { ...task, assignee: event.payload.assignee };
    case "annotation.created":
      return { ...task, annotationCount: task.annotationCount + 1 };
  }
}

const tasksSlice = createSlice({
  name: "tasks",
  initialState: adapter.getInitialState(initialExtraState),
  reducers: {
    hydrateFromCache(state, action: PayloadAction<Task[]>) {
      adapter.setAll(state, action.payload);
      state.hydratedFromCache = true;
    },
    taskEventReceived(state, action: PayloadAction<TaskFeedEvent>) {
      const event = action.payload;
      const taskId =
        event.kind === "annotation.created"
          ? event.payload.taskId
          : event.payload.id;

      const existing = state.entities[taskId];
      if (existing) {
        adapter.updateOne(state, {
          id: taskId,
          changes: applyEvent(existing, event),
        });
      } else {
        // Task not loaded yet — buffer the event instead of dropping it.
        const bucket = state.pendingEventsByTaskId[taskId] ?? [];
        bucket.push(event);
        state.pendingEventsByTaskId[taskId] = bucket;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.page = action.payload.page;
        state.pageSize = action.payload.pageSize;
        state.total = action.payload.total;
        adapter.upsertMany(state, action.payload.items);

        // Replay any buffered events for tasks that just arrived.
        for (const task of action.payload.items) {
          const pending = state.pendingEventsByTaskId[task.id];
          if (pending?.length) {
            let updated = task;
            for (const ev of pending) updated = applyEvent(updated, ev);
            adapter.updateOne(state, { id: task.id, changes: updated });
            delete state.pendingEventsByTaskId[task.id];
          }
        }
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load tasks";
      });
  },
});

export const { hydrateFromCache, taskEventReceived } = tasksSlice.actions;
export default tasksSlice.reducer;

export const tasksAdapterSelectors = adapter.getSelectors<RootState>(
  (state) => state.tasks
);
