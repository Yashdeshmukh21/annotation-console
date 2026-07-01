"use client";

import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "@/store/store";
import {
  selectVisibleTasks,
  selectTasksStatus,
  selectTasksError,
} from "@/store/selectors";
import { fetchTasks } from "@/store/tasksSlice";
import { selectTask } from "@/store/uiSlice";
import { StatusBadge } from "./StatusBadge";

export function TaskTable() {
  const dispatch = useDispatch<AppDispatch>();
  const tasks = useSelector(selectVisibleTasks);
  const status = useSelector(selectTasksStatus);
  const error = useSelector(selectTasksError);
  const { page, pageSize, total } = useSelector((s: RootState) => s.tasks);
  const selectedTaskId = useSelector((s: RootState) => s.ui.selectedTaskId);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (status === "failed") {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 shadow-card">
        Failed to load tasks: {error}.{" "}
        <button
          onClick={() => dispatch(fetchTasks({ page: page || 1 }))}
          className="font-medium underline underline-offset-2"
        >
          Retry
        </button>
      </div>
    );
  }

  if (status === "loading" && tasks.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-200/70 bg-white p-10 text-sm text-slate-400 shadow-card">
        Loading tasks…
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-200/70 bg-white p-10 text-sm text-slate-400 shadow-card">
        No tasks match the current filters.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-card">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
        <thead className="border-b border-slate-100 bg-slate-50/60 text-left text-xs font-medium uppercase tracking-wide text-slate-400">
          <tr>
            <th className="px-4 py-2.5">Title</th>
            <th className="px-4 py-2.5">Type</th>
            <th className="px-4 py-2.5">Status</th>
            <th className="px-4 py-2.5">Assignee</th>
            <th className="px-4 py-2.5">Annotations</th>
            <th className="px-4 py-2.5">Updated</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tasks.map((task) => (
            <tr
              key={task.id}
              onClick={() => dispatch(selectTask(task.id))}
              className={`cursor-pointer transition-colors hover:bg-accent-50/60 ${
                selectedTaskId === task.id
                  ? "bg-accent-50 [&>td:first-child]:border-l-2 [&>td:first-child]:border-accent-600"
                  : ""
              }`}
            >
              <td className="px-4 py-2.5 font-medium text-ink">
                {task.title}
              </td>
              <td className="px-4 py-2.5 capitalize text-slate-600">
                {task.type === "unknown" ? (
                  <span className="italic text-slate-400" title={task.rawType}>
                    unknown ({task.rawType})
                  </span>
                ) : (
                  task.type
                )}
              </td>
              <td className="px-4 py-2.5">
                <StatusBadge status={task.status} />
              </td>
              <td className="px-4 py-2.5 text-slate-600">
                {task.assignee ? task.assignee.name : (
                  <span className="text-slate-400">Unassigned</span>
                )}
              </td>
              <td className="px-4 py-2.5 text-slate-600">
                {task.annotationCount}
              </td>
              <td className="px-4 py-2.5 text-slate-500">
                {new Date(task.updatedAt).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-2.5 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <span>
          Page {page || 1} of {totalPages} · {total} total tasks
        </span>
        <div className="flex gap-2">
          <button
            disabled={page <= 1 || status === "loading"}
            onClick={() => dispatch(fetchTasks({ page: page - 1 }))}
            className="rounded-md border border-slate-200 bg-white px-3 py-1 font-medium text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40"
          >
            Previous
          </button>
          <button
            disabled={page >= totalPages || status === "loading"}
            onClick={() => dispatch(fetchTasks({ page: page + 1 }))}
            className="rounded-md border border-slate-200 bg-white px-3 py-1 font-medium text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
