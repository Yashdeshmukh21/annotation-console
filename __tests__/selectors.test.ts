import { makeStore } from "@/store/store";
import { hydrateFromCache } from "@/store/tasksSlice";
import { setStatusFilter, setSearch, setTypeFilter } from "@/store/uiSlice";
import { selectVisibleTasks } from "@/store/selectors";
import type { Task } from "@/types/task";

function task(overrides: Partial<Task> & { id: string }): Task {
  return {
    title: "Untitled",
    type: "text",
    status: "todo",
    assignee: null,
    annotationCount: 0,
    updatedAt: 0,
    meta: {},
    ...overrides,
  } as Task;
}

describe("selectVisibleTasks", () => {
  it("applies status filter, type filter, and search together", () => {
    const store = makeStore();
    store.dispatch(
      hydrateFromCache([
        task({ id: "1", title: "Review cat photo", type: "image", status: "todo" }),
        task({ id: "2", title: "Review dog photo", type: "image", status: "done" }),
        task({ id: "3", title: "Transcribe audio", type: "audio", status: "todo" }),
      ])
    );

    store.dispatch(setTypeFilter("image"));
    store.dispatch(setStatusFilter("todo"));
    store.dispatch(setSearch("cat"));

    const visible = selectVisibleTasks(store.getState());
    expect(visible).toHaveLength(1);
    expect(visible[0]?.id).toBe("1");
  });

  it("sorts by updatedAt descending by default", () => {
    const store = makeStore();
    store.dispatch(
      hydrateFromCache([
        task({ id: "1", updatedAt: 100 }),
        task({ id: "2", updatedAt: 300 }),
        task({ id: "3", updatedAt: 200 }),
      ])
    );

    const visible = selectVisibleTasks(store.getState());
    expect(visible.map((t) => t.id)).toEqual(["2", "3", "1"]);
  });
});
