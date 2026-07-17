import { create } from "zustand";
import type { ServiceState } from "@/lib/types";
import * as api from "@/lib/api";
import { sendNotification } from "@/lib/api";
import { useLogsStore } from "./logsStore";
import { toastSuccess, toastError } from "@/lib/toast";

interface ServicesState {
  services: ServiceState[];
  servicesLoading: boolean;
  initialFetchDone: boolean;
  vmRunning: boolean;
  vmRamUsed: number;
  vmRamTotal: number;
  fetchServices: (background?: boolean) => Promise<void>;
  startService: (name: string) => Promise<void>;
  stopService: (name: string) => Promise<void>;
  restartService: (name: string) => Promise<void>;
  startAll: () => Promise<void>;
  stopAll: () => Promise<void>;
  restartAll: () => Promise<void>;
}

export const useServicesStore = create<ServicesState>((set, get) => ({
  services: [],
  servicesLoading: false,
  initialFetchDone: false,
  vmRunning: false,
  vmRamUsed: 0,
  vmRamTotal: 0,

  fetchServices: async (background = false) => {
    if (!background) set({ servicesLoading: true });
    try {
      const status = await api.getStatus();
      set({
        services: status.services.map((s) => ({
          name: s.name,
          port: s.port,
          status: s.running ? "running" : "stopped",
        })),
        vmRunning: status.vm_running,
        vmRamUsed: status.vm_ram_used,
        vmRamTotal: status.vm_ram_total,
        initialFetchDone: true,
      });
    } catch {
      // Fallback to mock
    } finally {
      set({ servicesLoading: false });
    }
  },

  startService: async (name) => {
    try {
      await api.startAll();
      const entry = {
        timestamp: new Date().toLocaleTimeString(),
        level: "info" as const,
        project: "System",
        service: name.toLowerCase(),
        message: `${name} starting...`,
      };
      useLogsStore.getState().addLog(entry);
    } catch {
      // silent
    }
  },

  stopService: async (_name) => {
    try {
      await api.stopAll();
    } catch {
      // silent
    }
  },

  restartService: async (_name) => {
    try {
      await api.restartAll();
    } catch {
      // silent
    }
  },

  startAll: async () => {
    try {
      await api.startAll();
      useLogsStore.getState().addLog({
        timestamp: new Date().toLocaleTimeString(),
        level: "info",
        project: "System",
        service: "core",
        message: "All services started",
      });
      toastSuccess("All services started");
      sendNotification("Devstack", "All services started", "info");
    } catch (e) {
      const msg = `Failed to start: ${e}`;
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "error", project: "System", service: "core", message: msg });
      toastError("Failed to start services", String(e));
      sendNotification("Devstack", msg, "error");
    }
    get().fetchServices(true);
  },

  stopAll: async () => {
    try {
      await api.stopAll();
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "info", project: "System", service: "core", message: "All services stopped" });
      toastSuccess("All services stopped");
      sendNotification("Devstack", "All services stopped", "info");
    } catch (e) {
      const msg = `Failed to stop: ${e}`;
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "error", project: "System", service: "core", message: msg });
      toastError("Failed to stop services", String(e));
      sendNotification("Devstack", msg, "error");
    }
    get().fetchServices(true);
  },

  restartAll: async () => {
    try {
      await api.restartAll();
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "info", project: "System", service: "core", message: "All services restarted" });
      toastSuccess("All services restarted");
      sendNotification("Devstack", "All services restarted", "info");
    } catch (e) {
      const msg = `Failed to restart: ${e}`;
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "error", project: "System", service: "core", message: msg });
      toastError("Failed to restart services", String(e));
      sendNotification("Devstack", msg, "error");
    }
    get().fetchServices(true);
  },
}));
