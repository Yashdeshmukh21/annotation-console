import type { FeedConnectionState } from "@/hooks/useTaskFeed";

const STYLES: Record<FeedConnectionState, string> = {
  connecting: "bg-slate-100 text-slate-500",
  open: "bg-green-100 text-green-700",
  reconnecting: "bg-amber-100 text-amber-700",
  closed: "bg-red-100 text-red-700",
};

const LABELS: Record<FeedConnectionState, string> = {
  connecting: "Connecting…",
  open: "Live",
  reconnecting: "Reconnecting…",
  closed: "Disconnected",
};

export function ConnectionBadge({ state }: { state: FeedConnectionState }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${STYLES[state]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full bg-current ${
          state === "open" ? "animate-pulse-soft" : "opacity-60"
        }`}
      />
      {LABELS[state]}
    </span>
  );
}
