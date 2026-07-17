import { create } from "zustand";
import type { Project as ProjectType } from "@/lib/types";
import * as api from "@/lib/api";
import { useLogsStore } from "./logsStore";
import { toastSuccess, toastError } from "@/lib/toast";

interface ProjectsState {
  projects: ProjectType[];
  projectsLoading: boolean;
  selectedProjectId: string | null;
  projectStatuses: Record<string, "stopped" | "starting" | "running" | "stopping">;
  fetchProjects: () => Promise<void>;
  addProject: (path: string, name: string) => Promise<void>;
  removeProject: (id: string) => Promise<void>;
  updateProject: (id: string, opts: {
    packageManager?: string;
    devScript?: string;
    customDevScript?: string;
    nodeMemoryMb?: number;
  }) => Promise<void>;
  setSelectedProjectId: (id: string | null) => void;
  startProject: (id: string) => Promise<void>;
  stopProject: (id: string) => Promise<void>;
  restartProject: (id: string) => Promise<void>;
}

export const useProjectsStore = create<ProjectsState>((set, get) => ({
  projects: [],
  projectsLoading: false,
  selectedProjectId: null,
  projectStatuses: {},

  fetchProjects: async () => {
    set({ projectsLoading: true });
    try {
      const projects = await api.listProjects();
      set({ projects });
    } catch {
      // Keep mock
    } finally {
      set({ projectsLoading: false });
    }
  },

  addProject: async (path, name) => {
    try {
      const project = await api.addProject(path, name);
      set((state) => ({
        projects: [...state.projects.filter((p) => p.id !== project.id), project],
      }));
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "info", project: name, service: "core", message: `Project '${name}' added from ${path}` });
      toastSuccess(`Project '${name}' added`, path);
    } catch (e) {
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "error", project: "System", service: "core", message: `Failed to add project: ${e}` });
      toastError("Failed to add project", String(e));
    }
  },

  removeProject: async (id) => {
    try {
      await api.removeProject(id);
      set((state) => ({
        projects: state.projects.filter((p) => p.id !== id),
      }));
      toastSuccess("Project removed");
    } catch (e) {
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(),
        level: "error",
        project: "System",
        service: "core",
        message: `Failed to remove project: ${e}`,
      });
    }
  },

  updateProject: async (id, opts) => {
    try {
      const updated = await api.updateProject(id, opts);
      set((state) => ({
        projects: state.projects.map((p) => (p.id === id ? updated : p)),
      }));
      toastSuccess("Project updated");
    } catch (e) {
      toastError("Failed to update project", String(e));
    }
  },

  setSelectedProjectId: (id) => set({ selectedProjectId: id }),

  startProject: async (id) => {
    set((s) => ({ projectStatuses: { ...s.projectStatuses, [id]: "starting" } }));
    useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "info", project: id, service: "core", message: "Starting project..." });
    try {
      await api.startProject(id);
      // Poll health until ready
      const poll = async (attempts: number) => {
        if (attempts <= 0) {
          set((s) => ({ projectStatuses: { ...s.projectStatuses, [id]: "running" } }));
          useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "warn", project: id, service: "core", message: "Health check timed out — assuming ready" });
          return;
        }
        try {
          const health = await api.projectHealth(id);
          if (health.ready) {
            set((s) => ({ projectStatuses: { ...s.projectStatuses, [id]: "running" } }));
            useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "info", project: id, service: "core", message: health.message });
            toastSuccess(`${id} is ready`, health.message);
            return;
          }
        } catch {
          // retry
        }
        set((s) => ({ projectStatuses: { ...s.projectStatuses, [id]: "starting" } }));
        setTimeout(() => poll(attempts - 1), 1500);
      };
      poll(20);
    } catch (e) {
      set((s) => ({ projectStatuses: { ...s.projectStatuses, [id]: "stopped" } }));
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "error", project: id, service: "core", message: `Start failed: ${e}` });
      toastError(`Failed to start ${id}`, String(e));
    }
  },

  stopProject: async (id) => {
    set((s) => ({ projectStatuses: { ...s.projectStatuses, [id]: "stopping" } }));
    useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "info", project: id, service: "core", message: "Stopping project..." });
    try {
      await api.stopProject(id);
      set((s) => ({ projectStatuses: { ...s.projectStatuses, [id]: "stopped" } }));
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "info", project: id, service: "core", message: "Project stopped" });
      toastSuccess(`${id} stopped`);
    } catch (e) {
      set((s) => ({ projectStatuses: { ...s.projectStatuses, [id]: "running" } }));
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "error", project: id, service: "core", message: `Stop failed: ${e}` });
      toastError(`Failed to stop ${id}`, String(e));
    }
  },

  restartProject: async (id) => {
    await get().stopProject(id);
    await new Promise((r) => setTimeout(r, 1000));
    await get().startProject(id);
  },
}));
