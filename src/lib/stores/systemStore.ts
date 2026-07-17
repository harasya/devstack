import { create } from "zustand";
import type { DoctorReport } from "@/lib/types";
import * as api from "@/lib/api";

interface SystemState {
  proxyPort: number;
  doctorReport: DoctorReport | null;
  fetchProxyInfo: () => Promise<void>;
  runDoctor: () => Promise<void>;
}

export const useSystemStore = create<SystemState>((set) => ({
  proxyPort: 0,
  doctorReport: null,

  fetchProxyInfo: async () => {
    try {
      const info = await api.proxyInfo();
      set({ proxyPort: info.port });
    } catch {
      // keep default
    }
  },

  runDoctor: async () => {
    try {
      const report = await api.doctor();
      set({ doctorReport: report });
    } catch {
      // keep null
    }
  },
}));
