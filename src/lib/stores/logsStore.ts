import { create } from "zustand";
import type { LogEntry } from "@/lib/types";

interface LogsState {
  logs: LogEntry[];
  addLog: (entry: LogEntry) => void;
  clearLogs: () => void;
}

export const useLogsStore = create<LogsState>((set) => ({
  logs: [],

  addLog: (entry) => {
    set((state) => ({
      logs: [...state.logs.slice(-999), entry],
    }));
  },

  clearLogs: () => {
    set({ logs: [] });
  },
}));
