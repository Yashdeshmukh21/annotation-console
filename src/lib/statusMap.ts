// src/lib/statusMap.ts
//
// Extracted so both the REST payload normalizer and the WebSocket event
// handler map raw status strings to the same TaskStatus enum. Both sources
// send equally messy casing/spelling, so they must agree.
import type { TaskStatus } from "@/types/task";

export function normalizeStatus(raw: string): TaskStatus {
  const key = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
  switch (key) {
    case "todo":
      return "todo";
    case "in_progress":
    case "inprogress":
      return "in_progress";
    case "qa":
      return "qa";
    case "blocked":
      return "blocked";
    case "done":
      return "done";
    default:
      return "todo";
  }
}
