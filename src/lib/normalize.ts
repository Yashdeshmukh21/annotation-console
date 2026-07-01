// src/lib/normalize.ts
//
// Single responsibility: turn RawTask (server, messy) into Task (app, clean).
// Rule followed throughout: never throw on bad data, never silently drop a
// task, always leave a trace of what we didn't fully understand.

import type { RawTask, RawTaskPage } from "@/types/raw";
import type { Task, Assignee } from "@/types/task";
import { normalizeStatus } from "@/lib/statusMap";

const KNOWN_TYPES = new Set(["image", "audio", "text"]);

/** Server sends epoch-ms numbers OR ISO strings for the same field. We
 * normalize to a number (epoch-ms) everywhere internally so sorting/date
 * math never has to branch on type again after this point. Invalid dates
 * fall back to Date.now() rather than NaN, which would silently break
 * every downstream sort. */
function normalizeTimestamp(raw: number | string): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const parsed = Date.parse(raw);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return Date.now();
}

/** annotationCount arrives as either a number or a numeric string. */
function normalizeCount(raw: number | string): number {
  const n = typeof raw === "string" ? Number(raw) : raw;
  return Number.isFinite(n) ? n : 0;
}

function normalizeAssignee(raw: RawTask["assignee"]): Assignee | null {
  if (!raw) return null; // null is valid, not an error
  if (typeof raw.id !== "string" || typeof raw.name !== "string") return null;
  return { id: raw.id, name: raw.name };
}

export function normalizeTask(raw: RawTask): Task {
  const base = {
    id: raw.id,
    title: raw.title ?? `Untitled (${raw.id})`,
    status: normalizeStatus(raw.status),
    assignee: normalizeAssignee(raw.assignee),
    annotationCount: normalizeCount(raw.annotationCount),
    updatedAt: normalizeTimestamp(raw.updatedAt),
    meta: raw.meta ?? {},
  };

  if (KNOWN_TYPES.has(raw.type)) {
    // Safe cast: KNOWN_TYPES is exactly the literal union's members.
    return { ...base, type: raw.type as "image" | "audio" | "text" };
  }

  // Unknown type (e.g. "video"): don't drop the task, don't guess a type.
  // Surface it as an explicit "unknown" branch carrying the original string,
  // so the UI can render a clear "unsupported type" badge instead of lying.
  return { ...base, type: "unknown", rawType: raw.type };
}

export function normalizeTaskPage(raw: RawTaskPage): {
  page: number;
  pageSize: number;
  total: number;
  items: Task[];
} {
  return {
    page: raw.page,
    pageSize: raw.pageSize,
    total: raw.total,
    items: raw.items.map(normalizeTask),
  };
}
