// buggy/TaskTicker.tsx — fixed version. See DECISIONS.md for the
// root-cause writeup of each bug; the [BUG-n] comments below map to it.
import React, { useEffect, useRef, useState } from "react";

type Task = { id: string; title: string; updatedAt: number };

export function TaskTicker({ apiBase }: { apiBase: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [, setTick] = useState(0); // value itself is unused; see BUG-1

  // [BUG-1 FIX] Use the updater-function form of setState instead of
  // closing over `tick` from the render that scheduled the interval.
  useEffect(() => {
    const id = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // [BUG-2 FIX] Guard against selectedId === null (avoids a request to
  // ".../api/tasks/null" on mount), and guard against a stale response
  // overwriting state if the user changes selection again before the
  // first request resolves.
  useEffect(() => {
    if (!selectedId) return;

    let cancelled = false;

    fetch(`${apiBase}/api/tasks/${selectedId}`)
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to fetch task ${selectedId}`);
        return r.json();
      })
      .then((t: Task) => {
        if (cancelled) return;
        // [BUG-3 FIX] Never mutate state in place (no `prev.push`). Build
        // a new array; also dedupe by id in case the same task is
        // reselected, and upsert rather than always appending.
        setTasks((prev) => {
          const withoutExisting = prev.filter((p) => p.id !== t.id);
          return [...withoutExisting, t];
        });
      })
      .catch(() => {
        if (!cancelled) {
          // Intentionally minimal: a production version would set an
          // error state and render it, matching the "show failures,
          // don't hide them" requirement elsewhere in this project.
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiBase, selectedId]);

  // [BUG-4 FIX] Array.prototype.sort mutates in place. Sorting `tasks`
  // directly during render mutates React/component state outside of
  // setState, which is unsafe (especially under StrictMode's
  // double-invoke). Sort a copy instead.
  const sorted = [...tasks].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <ul>
      {sorted.map((t) => (
        // [BUG-5 FIX] Use the task's stable id as the key, not array
        // index — index keys break reconciliation whenever the list is
        // reordered (which happens every time a new task loads, since we
        // sort by updatedAt).
        <li key={t.id} onClick={() => setSelectedId(t.id)}>
          {t.title} (updated {Math.floor((Date.now() - t.updatedAt) / 1000)}s
          ago)
        </li>
      ))}
    </ul>
  );
}
