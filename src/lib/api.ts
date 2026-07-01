// src/lib/api.ts
import type { RawTaskPage } from "@/types/raw";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000";

export interface FetchTasksParams {
  page: number;
  pageSize: number;
  type?: string;
  status?: string;
}

// NOTE: per the appendix, the mock only paginates server-side — it ignores
// type/status query params. We still accept them here (so this function's
// contract wouldn't need to change if the mock later added real filtering),
// but filter/search/sort for the current dataset happens client-side in
// selectors.ts over whatever pages have been loaded into the store.
export async function fetchTasksPage(
  params: FetchTasksParams
): Promise<RawTaskPage> {
  const qs = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
  });
  if (params.type) qs.set("type", params.type);
  if (params.status) qs.set("status", params.status);

  const res = await fetch(`${API_BASE}/api/tasks?${qs.toString()}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch tasks: ${res.status} ${res.statusText}`);
  }
  return res.json();
}
