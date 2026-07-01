"use client";

import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "@/store/store";
import {
  setSearch,
  setTypeFilter,
  setStatusFilter,
  setSort,
  type SortField,
} from "@/store/uiSlice";
import { TASK_STATUSES, type TaskStatus } from "@/types/task";

function isTaskStatus(value: string): value is TaskStatus {
  return (TASK_STATUSES as readonly string[]).includes(value);
}

export function FilterBar() {
  const dispatch = useDispatch<AppDispatch>();
  const { search, typeFilter, statusFilter, sortField, sortDir } = useSelector(
    (s: RootState) => s.ui
  );

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/70 bg-white p-3 shadow-card">
      <input
        type="text"
        value={search}
        onChange={(e) => dispatch(setSearch(e.target.value))}
        placeholder="Search by title…"
        className="w-56 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-ink placeholder:text-slate-400 focus:border-accent-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-accent-100"
      />

      <select
        value={typeFilter}
        onChange={(e) => dispatch(setTypeFilter(e.target.value))}
        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-sm text-ink focus:border-accent-500 focus:outline-none"
      >
        <option value="all">All types</option>
        <option value="image">Image</option>
        <option value="audio">Audio</option>
        <option value="text">Text</option>
        <option value="unknown">Unknown</option>
      </select>

      <select
        value={statusFilter}
        onChange={(e) => {
          const v = e.target.value;
          dispatch(setStatusFilter(v === "all" || isTaskStatus(v) ? v : "all"));
        }}
        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-sm text-ink focus:border-accent-500 focus:outline-none"
      >
        <option value="all">All statuses</option>
        {TASK_STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>

      <div className="flex w-full items-center gap-2 text-sm sm:ml-auto sm:w-auto">
        <span className="text-slate-400">Sort</span>
        {(["updatedAt", "title"] as SortField[]).map((field) => (
          <button
            key={field}
            onClick={() =>
              dispatch(
                setSort({
                  field,
                  dir:
                    sortField === field && sortDir === "desc" ? "asc" : "desc",
                })
              )
            }
            className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
              sortField === field
                ? "bg-accent-600 text-white shadow-card"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {field === "updatedAt" ? "Updated" : "Title"}
            {sortField === field && (sortDir === "desc" ? " ↓" : " ↑")}
          </button>
        ))}
      </div>
    </div>
  );
}
