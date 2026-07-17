import { create } from "zustand";
import type { PortInfo } from "@/lib/types";
import * as api from "@/lib/api";

interface PortsState {
  ports: PortInfo[];
  fetchPorts: () => Promise<void>;
}

export const usePortsStore = create<PortsState>((set) => ({
  ports: [],

  fetchPorts: async () => {
    try {
      const ports = await api.listPorts();
      set({ ports });
    } catch {
      // Keep empty
    }
  },
}));
