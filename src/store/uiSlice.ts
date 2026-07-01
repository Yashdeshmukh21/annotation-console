// src/store/uiSlice.ts
//
// UI/view state (filters, sort, search, selection) is kept separate from
// tasksSlice (server-derived data). This split is also why redux-persist
// for "filter and UI state" (the bonus item) is a clean fit later: you'd
// persist this slice only, never the entity data.
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { TaskStatus } from "@/types/task";

export type SortField = "updatedAt" | "title";
export type SortDir = "asc" | "desc";

interface UiState {
  search: string;
  typeFilter: string | "all";
  statusFilter: TaskStatus | "all";
  sortField: SortField;
  sortDir: SortDir;
  selectedTaskId: string | null;
}

const initialState: UiState = {
  search: "",
  typeFilter: "all",
  statusFilter: "all",
  sortField: "updatedAt",
  sortDir: "desc",
  selectedTaskId: null,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
    },
    setTypeFilter(state, action: PayloadAction<string | "all">) {
      state.typeFilter = action.payload;
    },
    setStatusFilter(state, action: PayloadAction<TaskStatus | "all">) {
      state.statusFilter = action.payload;
    },
    setSort(state, action: PayloadAction<{ field: SortField; dir: SortDir }>) {
      state.sortField = action.payload.field;
      state.sortDir = action.payload.dir;
    },
    selectTask(state, action: PayloadAction<string | null>) {
      state.selectedTaskId = action.payload;
    },
  },
});

export const {
  setSearch,
  setTypeFilter,
  setStatusFilter,
  setSort,
  selectTask,
} = uiSlice.actions;
export default uiSlice.reducer;
