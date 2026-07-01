"use client";

import { useSelector } from "react-redux";
import type { RootState } from "@/store/store";
import { selectTaskById } from "@/store/selectors";
import { StatusBadge } from "./StatusBadge";
import { SafeMarkdown } from "./SafeMarkdown";
import { useSummaryStream } from "@/hooks/useSummaryStream";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:4000";

export function TaskDetailPanel() {
  const selectedTaskId = useSelector((s: RootState) => s.ui.selectedTaskId);
  const task = useSelector((s: RootState) => selectTaskById(s, selectedTaskId));
  const { content, status } = useSummaryStream(selectedTaskId, API_BASE);

  if (!task) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-200/70 bg-white p-10 text-center text-sm text-slate-400 shadow-card">
        Select a task to see its details and AI summary.
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-slate-200/70 bg-white p-5 shadow-card">
      <div>
        <h2 className="text-lg font-semibold text-ink">{task.title}</h2>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <StatusBadge status={task.status} />
          <span className="capitalize">
            {task.type === "unknown" ? `unknown (${task.rawType})` : task.type}
          </span>
          <span className="text-slate-300">·</span>
          <span>
            {task.assignee ? task.assignee.name : "Unassigned"}
          </span>
          <span className="text-slate-300">·</span>
          <span>{task.annotationCount} annotations</span>
        </div>
      </div>

      <div className="border-t border-slate-100 pt-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-medium text-slate-500">AI summary</h3>
          <StreamStatusLabel status={status} />
        </div>

        {status === "error" ? (
          <p className="text-sm text-red-600">
            The summary stream failed. Try re-selecting the task.
          </p>
        ) : content ? (
          <SafeMarkdown>{content}</SafeMarkdown>
        ) : (
          <p className="text-sm text-slate-400">Waiting for summary…</p>
        )}
      </div>
    </div>
  );
}

function StreamStatusLabel({
  status,
}: {
  status: "idle" | "streaming" | "done" | "error";
}) {
  if (status === "streaming")
    return <span className="text-xs text-blue-500">Streaming…</span>;
  if (status === "done")
    return <span className="text-xs text-green-600">Complete</span>;
  if (status === "error")
    return <span className="text-xs text-red-600">Error</span>;
  return null;
}
