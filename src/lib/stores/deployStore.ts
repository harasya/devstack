import { create } from "zustand";
import type { VpsConfig, Deployment } from "@/lib/types";
import * as api from "@/lib/api";
import { useLogsStore } from "./logsStore";
import { toastSuccess, toastError } from "@/lib/toast";

interface DeployState {
  vpsConfig: VpsConfig;
  deployments: Deployment[];
  deploying: Record<string, boolean>;
  fetchVpsConfig: () => Promise<void>;
  saveVpsConfig: (config: VpsConfig) => Promise<void>;
  testVpsConnection: () => Promise<string>;
  deployProject: (projectId: string, projectName: string, projectPath: string) => Promise<void>;
  fetchDeployments: () => Promise<void>;
}

export const useDeployStore = create<DeployState>((set, get) => ({
  vpsConfig: { host: "", port: 22, user: "root", ssh_key_path: "~/.ssh/id_rsa", remote_dir: "/opt/devstack", docker_compose: true },
  deployments: [],
  deploying: {},

  fetchVpsConfig: async () => {
    try {
      const config = await api.getVpsConfig();
      set({ vpsConfig: config });
    } catch {
      // keep default
    }
  },

  saveVpsConfig: async (config) => {
    try {
      await api.saveVpsConfig(config);
      set({ vpsConfig: config });
      toastSuccess("VPS config saved");
    } catch (e) {
      toastError("Failed to save VPS config", String(e));
    }
  },

  testVpsConnection: async () => {
    const result = await api.testVpsConnection();
    return result;
  },

  deployProject: async (projectId, projectName, projectPath) => {
    set((state) => ({ deploying: { ...state.deploying, [projectId]: true } }));
    try {
      const result = await api.deployProject(projectId, projectName, projectPath);
      toastSuccess(`Deployed ${projectName}`);
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "info", project: projectName, service: "deploy", message: result });
      get().fetchDeployments();
    } catch (e) {
      toastError("Deploy failed", String(e));
      useLogsStore.getState().addLog({ timestamp: new Date().toLocaleTimeString(), level: "error", project: projectName, service: "deploy", message: String(e) });
    } finally {
      set((state) => ({ deploying: { ...state.deploying, [projectId]: false } }));
    }
  },

  fetchDeployments: async () => {
    try {
      const deployments = await api.listDeployments();
      set({ deployments });
    } catch {
      // keep empty
    }
  },
}));
