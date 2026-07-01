// src/store/selectors.ts
import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "./store";
import { tasksAdapterSelectors } from "./tasksSlice";

export const selectAllTasks = tasksAdapterSelectors.selectAll;
export const selectTasksStatus = (state: RootState) => state.tasks.status;
export const selectTasksError = (state: RootState) => state.tasks.error;
export const selectTasksHydratedFromCache = (state: RootState) =>
  state.tasks.hydratedFromCache;

const selectSearch = (state: RootState) => state.ui.search;
const selectTypeFilter = (state: RootState) => state.ui.typeFilter;
const selectStatusFilter = (state: RootState) => state.ui.statusFilter;
const selectSortField = (state: RootState) => state.ui.sortField;
const selectSortDir = (state: RootState) => state.ui.sortDir;

/** The single selector every list component should read from. Memoized so
 * it only recomputes when tasks or the relevant UI filters actually change,
 * not on every store update (e.g. an unrelated WS tick). */
export const selectVisibleTasks = createSelector(
  [
    selectAllTasks,
    selectSearch,
    selectTypeFilter,
    selectStatusFilter,
    selectSortField,
    selectSortDir,
  ],
  (tasks, search, typeFilter, statusFilter, sortField, sortDir) => {
    const q = search.trim().toLowerCase();

    let result = tasks.filter((t) => {
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (q && !t.title.toLowerCase().includes(q)) return false;
      return true;
    });

    result = [...result].sort((a, b) => {
      const dir = sortDir === "asc" ? 1 : -1;
      if (sortField === "title") return a.title.localeCompare(b.title) * dir;
      return (a.updatedAt - b.updatedAt) * dir;
    });

    return result;
  }
);

/** Uses the entity adapter's own selectById (an O(1) lookup by id in the
 * normalized `entities` map) instead of scanning selectAllTasks — the
 * point of normalizing into an entity adapter in the first place. */
export function selectTaskById(state: RootState, id: string | null) {
  if (!id) return null;
  return tasksAdapterSelectors.selectById(state, id) ?? null;
}

/** Bonus-metric friendly: counts per status, for a tasks-per-status chart. */
export const selectStatusCounts = createSelector(selectAllTasks, (tasks) => {
  const counts: Record<string, number> = {};
  for (const t of tasks) counts[t.status] = (counts[t.status] ?? 0) + 1;
  return counts;
});
