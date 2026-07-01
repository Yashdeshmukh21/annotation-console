// src/types/raw.ts
//
// This models what the server ACTUALLY sends, warts and all. It's the only
// place `unknown` fields are expected. normalize.ts is the sole reader of
// these types — nothing else in the app should import from here.

export interface RawAssignee {
  id: string;
  name: string;
}

export interface RawTask {
  id: string;
  title: string;
  type: string; // e.g. "image" | "audio" | "text" | "video" (unmodeled)
  status: string; // inconsistent casing/spelling
  assignee: RawAssignee | null;
  annotationCount: number | string; // sometimes a numeric string
  updatedAt: number | string; // epoch-ms OR ISO string
  meta?: Record<string, unknown>;
}

export interface RawTaskPage {
  page: number;
  pageSize: number;
  total: number;
  items: RawTask[];
}
