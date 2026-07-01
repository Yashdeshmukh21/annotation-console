"use client";

import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch } from "@/store/store";
import { fetchTasks, hydrateFromCache } from "@/store/tasksSlice";
import {
  selectAllTasks,
  selectTasksStatus,
  selectTasksHydratedFromCache,
} from "@/store/selectors";
import { loadTasksFromCache, saveTasksToCache } from "@/lib/cache";
import { useTaskFeed } from "@/hooks/useTaskFeed";
import { FilterBar } from "./FilterBar";
import { TaskTable } from "./TaskTable";
import { TaskDetailPanel } from "./TaskDetailPanel";
import { ConnectionBadge } from "./ConnectionBadge";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:4000/ws";

export function Dashboard() {
  const dispatch = useDispatch<AppDispatch>();
  const tasks = useSelector(selectAllTasks);
  const status = useSelector(selectTasksStatus);
  const hydratedFromCache = useSelector(selectTasksHydratedFromCache);
  const connectionState = useTaskFeed(WS_URL);
  const hasHydrated = useRef(false);

  // 1. On mount: show cached data instantly (if any), then always kick off
  //    a real network fetch to revalidate. The network fetch's "loading"
  //    state is what tells the UI whether cached data is stale.
  useEffect(() => {
    if (hasHydrated.current) return;
    hasHydrated.current = true;

    loadTasksFromCache().then((cached) => {
      if (cached) dispatch(hydrateFromCache(cached.tasks));
    });
    dispatch(fetchTasks({ page: 1 }));
  }, [dispatch]);

  // 2. Whenever a network fetch succeeds, refresh the cache with the
  //    latest known set of tasks (best-effort — fire and forget).
  useEffect(() => {
    if (status === "succeeded" && tasks.length > 0) {
      saveTasksToCache(tasks);
    }
  }, [status, tasks]);

  const showingStaleCache = hydratedFromCache && status === "loading";

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-col gap-3 animate-fade-in-up sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-600 text-sm font-semibold text-white shadow-card">
            AC
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-tight text-ink">
              Annotation Activity Console
            </h1>
            <p className="text-sm leading-tight text-slate-500">
              {tasks.length} tasks loaded
            </p>
          </div>
        </div>
        <ConnectionBadge state={connectionState} />
      </header>

      {showingStaleCache && (
        <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700 animate-fade-in-up">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Showing cached data from your last visit — refreshing from the
          server…
        </div>
      )}

      <div
        className="animate-fade-in-up"
        style={{ animationDelay: "60ms" }}
      >
        <FilterBar />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[2fr_1fr]">
        <div className="animate-fade-in-up" style={{ animationDelay: "120ms" }}>
          <TaskTable />
        </div>
        <div className="animate-fade-in-up" style={{ animationDelay: "180ms" }}>
          <TaskDetailPanel />
        </div>
      </div>
    </div>
  );
}
