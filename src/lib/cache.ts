// src/lib/cache.ts
//
// Caches the most recently loaded task list in IndexedDB via localforage,
// so a reload shows something instantly instead of a blank loading state.
//
// "Don't block the main thread on large writes": IndexedDB transactions are
// asynchronous by nature (localforage wraps them in Promises), so a single
// setItem call already doesn't block rendering. The one thing that WOULD
// block is JSON.stringify-ing a huge object synchronously before the write —
// for this dataset size (a couple hundred tasks) that's negligible, but if
// the list were much larger we'd chunk the write or move serialization to
// a Web Worker. Documented as a known limitation in DECISIONS.md.
import localforage from "localforage";
import type { Task } from "@/types/task";

const store = localforage.createInstance({
  name: "annotation-console",
  storeName: "task_cache",
});

const TASKS_KEY = "cachedTasks";
const CACHED_AT_KEY = "cachedAt";

export async function saveTasksToCache(tasks: Task[]): Promise<void> {
  try {
    await store.setItem(TASKS_KEY, tasks);
    await store.setItem(CACHED_AT_KEY, Date.now());
  } catch {
    // Caching is a UX nicety, not a correctness requirement — a failed
    // write (private browsing, quota exceeded) should never break the app.
  }
}

export async function loadTasksFromCache(): Promise<{
  tasks: Task[];
  cachedAt: number;
} | null> {
  try {
    const tasks = await store.getItem<Task[]>(TASKS_KEY);
    const cachedAt = await store.getItem<number>(CACHED_AT_KEY);
    if (!tasks || !cachedAt) return null;
    return { tasks, cachedAt };
  } catch {
    return null;
  }
}
