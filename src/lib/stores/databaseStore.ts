import { create } from "zustand";
import type { DbServer, DbTable } from "@/lib/types";
import * as api from "@/lib/api";

interface DatabaseState {
  dbServers: DbServer[];
  dbServersLoading: boolean;
  selectedDbServer: string | null;
  dbTables: DbTable[];
  dbTablesLoading: boolean;
  fetchDbServers: () => Promise<void>;
  setSelectedDbServer: (name: string | null) => void;
  fetchDbTables: (server: string, database: string) => Promise<void>;
}

export const useDatabaseStore = create<DatabaseState>((set) => ({
  dbServers: [],
  dbServersLoading: false,
  selectedDbServer: null,
  dbTables: [],
  dbTablesLoading: false,

  fetchDbServers: async () => {
    set({ dbServersLoading: true });
    try {
      const servers = await api.listDbServers();
      set({ dbServers: servers });
    } catch {
      // Keep mock
    } finally {
      set({ dbServersLoading: false });
    }
  },

  setSelectedDbServer: (name) => set({ selectedDbServer: name }),

  fetchDbTables: async (server, database) => {
    set({ dbTablesLoading: true });
    try {
      const tables = await api.listDbTables(server, database);
      set({ dbTables: tables });
    } catch {
      set({ dbTables: [] });
    } finally {
      set({ dbTablesLoading: false });
    }
  },
}));
