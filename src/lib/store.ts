import { create } from "zustand";
import type {
  ServiceState,
  Project as ProjectType,
  PortInfo,
  LogEntry,
  DoctorReport,
} from "@/lib/types";
import * as api from "@/lib/api";
import { sendNotification } from "@/lib/api";
import { toastSuccess, toastError } from "@/lib/toast";

// Mock logs for demo — will be replaced by Tauri events
const mockLogs: LogEntry[] = [
  { timestamp: "18:32:01", level: "info", project: "System", service: "core", message: "Devstack v1.0.0 starting..." },
  { timestamp: "18:32:02", level: "info", project: "System", service: "core", message: "VM is running" },
  { timestamp: "18:32:03", level: "info", project: "System", service: "web", message: "Apache started on port 8080" },
  { timestamp: "18:32:04", level: "info", project: "System", service: "db", message: "MySQL started on port 3307" },
  { timestamp: "18:32:05", level: "request", project: "laravel", service: "http", message: "GET / → 200 :120ms" },
  { timestamp: "18:32:06", level: "info", project: "System", service: "tools", message: "phpMyAdmin ready at :8082" },
  { timestamp: "18:38:10", level: "query", project: "laravel", service: "mysql", message: "SELECT * FROM users" },
  { timestamp: "18:38:15", level: "warn", project: "laravel", service: "php", message: "Undefined variable: $name in /var/www/routes/web.php:25" },
  { timestamp: "18:38:20", level: "info", project: "System", service: "dns", message: "dnsmasq resolving *.test → 127.0.0.1" },
  { timestamp: "18:40:00", level: "request", project: "nuxt-blog", service: "http", message: "GET /api/posts → 200 :45ms" },
];

const mockServices: ServiceState[] = [
  { name: "Apache", port: 8080, status: "running", cpu: "2.1%", memory: "45MB" },
  { name: "Nginx", port: 8081, status: "stopped" },
  { name: "MySQL", port: 3307, status: "running", cpu: "0.8%", memory: "256MB" },
  { name: "MariaDB", port: 3308, status: "stopped" },
  { name: "MongoDB", port: 27018, status: "running", cpu: "0.3%", memory: "89MB" },
  { name: "Redis", port: 6380, status: "running", cpu: "0.1%", memory: "3MB" },
  { name: "Mailpit", port: 8025, status: "stopped" },
  { name: "phpMyAdmin", port: 8082, status: "running", cpu: "0.2%", memory: "12MB" },
];

interface AppState {
  // Services
  services: ServiceState[];
  servicesLoading: boolean;
  fetchServices: () => Promise<void>;
  startService: (name: string) => Promise<void>;
  stopService: (name: string) => Promise<void>;
  restartService: (name: string) => Promise<void>;
  startAll: () => Promise<void>;
  stopAll: () => Promise<void>;
  restartAll: () => Promise<void>;

  // Projects
  projects: ProjectType[];
  projectsLoading: boolean;
  fetchProjects: () => Promise<void>;
  addProject: (path: string, name: string) => Promise<void>;
  removeProject: (id: string) => Promise<void>;

  // Ports
  ports: PortInfo[];
  fetchPorts: () => Promise<void>;

  // Logs
  logs: LogEntry[];
  addLog: (entry: LogEntry) => void;

  // System
  vmRunning: boolean;
  vmRamUsed: number;
  vmRamTotal: number;

  // Doctor
  doctorReport: DoctorReport | null;
  runDoctor: () => Promise<void>;

  // Confirm dialog
  confirm: { open: boolean; title: string; message: string; onConfirm: () => void };
  showConfirm: (title: string, message: string, onConfirm: () => void) => void;
  closeConfirm: () => void;
}

export const useStore = create<AppState>((set, get) => ({
  // Services
  services: mockServices,
  servicesLoading: false,
  fetchServices: async () => {
    set({ servicesLoading: true });
    try {
      const status = await api.getStatus();
      set({
        services: status.services.map((s: any) => ({
          name: s.name,
          port: s.port,
          status: s.running ? "running" : "stopped",
        })),
        vmRunning: status.vm_running,
        vmRamUsed: status.vm_ram_used,
        vmRamTotal: status.vm_ram_total,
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
      const entry: LogEntry = {
        timestamp: new Date().toLocaleTimeString(),
        level: "info",
        project: "System",
        service: name.toLowerCase(),
        message: `${name} starting...`,
      };
      get().addLog(entry);
    } catch {}
  },
  stopService: async (name) => {
    try {
      await api.stopAll();
    } catch {}
  },
  restartService: async (name) => {
    try {
      await api.restartAll();
    } catch {}
  },
  startAll: async () => {
    try {
      await api.startAll();
      get().addLog({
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
      get().addLog({ timestamp: new Date().toLocaleTimeString(), level: "error", project: "System", service: "core", message: msg });
      toastError("Failed to start services", String(e));
      sendNotification("Devstack", msg, "error");
    }
    get().fetchServices();
  },
  stopAll: async () => {
    try {
      await api.stopAll();
      get().addLog({ timestamp: new Date().toLocaleTimeString(), level: "info", project: "System", service: "core", message: "All services stopped" });
      toastSuccess("All services stopped");
      sendNotification("Devstack", "All services stopped", "info");
    } catch (e) {
      const msg = `Failed to stop: ${e}`;
      get().addLog({ timestamp: new Date().toLocaleTimeString(), level: "error", project: "System", service: "core", message: msg });
      toastError("Failed to stop services", String(e));
      sendNotification("Devstack", msg, "error");
    }
    get().fetchServices();
  },
  restartAll: async () => {
    try {
      await api.restartAll();
      get().addLog({ timestamp: new Date().toLocaleTimeString(), level: "info", project: "System", service: "core", message: "All services restarted" });
      toastSuccess("All services restarted");
      sendNotification("Devstack", "All services restarted", "info");
    } catch (e) {
      const msg = `Failed to restart: ${e}`;
      get().addLog({ timestamp: new Date().toLocaleTimeString(), level: "error", project: "System", service: "core", message: msg });
      toastError("Failed to restart services", String(e));
      sendNotification("Devstack", msg, "error");
    }
    get().fetchServices();
  },

  // Projects
  projects: [
    {
      id: "1",
      name: "my-laravel-app",
      path: "~/Devstack/projects/laravel-app",
      domain: "my-laravel-app.test",
      status: "running",
      stack: "Apache : PHP 8.2 : MySQL : Redis",
      web_server: "Apache",
      php_version: "8.2",
      databases: ["MySQL", "Redis"],
    },
    {
      id: "2",
      name: "nuxt-blog",
      path: "~/Devstack/projects/nuxt-blog",
      domain: "nuxt-blog.test",
      status: "stopped",
      stack: "Nginx : Node.js 20 : MongoDB",
      web_server: "Nginx",
      php_version: "",
      databases: ["MongoDB"],
    },
  ],
  projectsLoading: false,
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
      set((state) => ({ projects: [...state.projects, project] }));
      get().addLog({ timestamp: new Date().toLocaleTimeString(), level: "info", project: name, service: "core", message: `Project '${name}' added from ${path}` });
      toastSuccess(`Project '${name}' added`, path);
    } catch (e) {
      get().addLog({ timestamp: new Date().toLocaleTimeString(), level: "error", project: "System", service: "core", message: `Failed to add project: ${e}` });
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
      get().addLog({ timestamp: new Date().toLocaleTimeString(),
        level: "error",
        project: "System",
        service: "core",
        message: `Failed to remove project: ${e}`,
      });
    }
  },

  // Ports
  ports: [],
  fetchPorts: async () => {
    try {
      const ports = await api.listPorts();
      set({ ports });
    } catch {
      // Keep empty
    }
  },

  // Logs
  logs: mockLogs,
  addLog: (entry) => {
    set((state) => ({
      logs: [...state.logs.slice(-999), entry],
    }));
  },

  // System
  vmRunning: true,
  vmRamUsed: 2.1,
  vmRamTotal: 4,

  // Doctor
  doctorReport: null,
  runDoctor: async () => {
    try {
      const report = await api.doctor();
      set({ doctorReport: report });
    } catch {}
  },

  // Confirm dialog
  confirm: { open: false, title: "", message: "", onConfirm: () => {} },
  showConfirm: (title, message, onConfirm) => {
    set({ confirm: { open: true, title, message, onConfirm } });
  },
  closeConfirm: () => {
    set((state) => ({ confirm: { ...state.confirm, open: false } }));
  },
}));
