// src/types/task.ts
//
// These are the CLEAN internal types — what the rest of the app is allowed
// to see. Raw server shapes live in raw.ts and never leak past normalize.ts.

/** Normalized status. The mock server sends inconsistent casing/spelling
 * ("InProgress", "QA", "todo", "BLOCKED", ...). We collapse all variants
 * into this fixed set so every component can switch over a known list. */
export type TaskStatus = "todo" | "in_progress" | "qa" | "blocked" | "done";

export const TASK_STATUSES: readonly TaskStatus[] = [
  "todo",
  "in_progress",
  "qa",
  "blocked",
  "done",
] as const;

export interface Assignee {
  id: string;
  name: string;
}

/** Fields every task has, regardless of type. */
interface TaskBase {
  id: string;
  title: string;
  status: TaskStatus;
  /** null is a real, valid state (unassigned) — not a data error. */
  assignee: Assignee | null;
  annotationCount: number;
  /** Always a real epoch-ms number after normalization, even though the
   * server mixes epoch-ms and ISO strings. */
  updatedAt: number;
  /** Free-form server metadata we don't model strongly (e.g. priority/note).
   * Kept as unknown-but-typed-as-record, not `any`, and never rendered
   * without a check. */
  meta: Record<string, unknown>;
}

/** Discriminated union on `type`. Each known task type gets its own branch,
 * so a component can narrow with `if (task.type === "image")` and get
 * type-specific fields. The mock server also emits `type: "video"`, which
 * we don't have a modeled branch for — that becomes the `unknown` branch
 * below rather than being dropped or crashing the app. */
export type Task =
  | (TaskBase & { type: "image" })
  | (TaskBase & { type: "audio" })
  | (TaskBase & { type: "text" })
  | (TaskBase & { type: "unknown"; rawType: string });

/** Result of paginating /api/tasks, normalized. */
export interface TaskPage {
  page: number;
  pageSize: number;
  total: number;
  items: Task[];
}

// ---- WebSocket event shapes (already fairly clean from the mock) ----

export interface TaskUpdatedEvent {
  kind: "task.updated";
  payload: { id: string; status: string; updatedAt: number };
}

export interface TaskAssignedEvent {
  kind: "task.assigned";
  payload: { id: string; assignee: Assignee | null };
}

export interface AnnotationCreatedEvent {
  kind: "annotation.created";
  payload: { taskId: string; by: string; at: number };
}

export type TaskFeedEvent =
  | TaskUpdatedEvent
  | TaskAssignedEvent
  | AnnotationCreatedEvent;
