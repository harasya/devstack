import { create } from "zustand";
import type { MutagenStatus } from "@/lib/types";
import * as api from "@/lib/api";
import { useLogsStore } from "./logsStore";
import { toastSuccess, toastError } from "@/lib/toast";

interface MutagenState {
  mutagenStatus: MutagenStatus | null;
  mutagenSyncEnabled: Record<string, boolean>;
  fetchMutagenStatus: () => Promise<void>;
  mutagenInstall: () => Promise<void>;
  setMutagenSync: (projectId: string, enabled: boolean) => void;
}

export const useMutagenStore = create<MutagenState>((set, get) => ({
  mutagenStatus: null,
  mutagenSyncEnabled: {},

  fetchMutagenStatus: async () => {
    try {
      const status = await api.getMutagenStatus();
      set({ mutagenStatus: status });
    } catch {
      // keep null
    }
  },

  mutagenInstall: async () => {
    try {
      const result = await api.installMutagen();
      toastSuccess("Mutagen installed");
      get().fetchMutagenStatus();
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "info", project: "System", service: "core", message: result });
    } catch (e) {
      toastError("Failed to install Mutagen", String(e));
    }
  },

  setMutagenSync: (projectId, enabled) => {
    set((state) => ({
      mutagenSyncEnabled: { ...state.mutagenSyncEnabled, [projectId]: enabled },
    }));
  },
}));
