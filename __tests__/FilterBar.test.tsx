import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { makeStore } from "@/store/store";
import { hydrateFromCache } from "@/store/tasksSlice";
import { FilterBar } from "@/components/FilterBar";
import { TaskTable } from "@/components/TaskTable";
import type { Task } from "@/types/task";

function task(overrides: Partial<Task> & { id: string }): Task {
  return {
    title: "Untitled",
    type: "text",
    status: "todo",
    assignee: null,
    annotationCount: 0,
    updatedAt: Date.now(),
    meta: {},
    ...overrides,
  } as Task;
}

function renderWithStore() {
  const store = makeStore();
  store.dispatch(
    hydrateFromCache([
      task({ id: "1", title: "Caption the sunset image" }),
      task({ id: "2", title: "Transcribe interview audio" }),
    ])
  );
  render(
    <Provider store={store}>
      <FilterBar />
      <TaskTable />
    </Provider>
  );
}

describe("FilterBar + TaskTable integration", () => {
  it("filters visible rows as the user types in search", async () => {
    renderWithStore();

    expect(screen.getByText("Caption the sunset image")).toBeInTheDocument();
    expect(screen.getByText("Transcribe interview audio")).toBeInTheDocument();

    const search = screen.getByPlaceholderText("Search by title…");
    await userEvent.type(search, "sunset");

    expect(screen.getByText("Caption the sunset image")).toBeInTheDocument();
    expect(
      screen.queryByText("Transcribe interview audio")
    ).not.toBeInTheDocument();
  });
});
