export interface ServiceState {
  name: string;
  port: number;
  status: "running" | "stopped" | "error";
  cpu?: string;
  memory?: string;
}

export interface Project {
  id: string;
  name: string;
  path: string;
  domain: string;
  status: "running" | "stopped";
  stack: string;
  web_server: string;
  php_version: string;
  databases: string[];
}

export interface PortInfo {
  service: string;
  port: number;
  status: string;
}

export interface ConflictInfo {
  port: number;
  used_by: string;
}

export interface DoctorReport {
  os: string;
  arch: string;
  ram_total_gb: number;
  ram_free_gb: number;
  disk_free: string;
  podman_version: string | null;
  podman_machine: string;
  missing_deps: string[];
  port_conflicts: number[];
  dnsmasq_installed: boolean;
}

export interface LogEntry {
  timestamp: string;
  level: string;
  project: string;
  service: string;
  message: string;
}

export interface LicenseInfo {
  status: string;
  tier: string;
  expires_at: string | null;
}

export interface DevstackStatus {
  vm_running: boolean;
  vm_ram_used: number;
  vm_ram_total: number;
  services: ServiceInfo[];
}

export interface ServiceInfo {
  name: string;
  running: boolean;
  port: number;
}
