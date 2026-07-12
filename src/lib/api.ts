import { invoke } from "@tauri-apps/api/core";
import type {
  Project,
  PortInfo,
  ConflictInfo,
  DoctorReport,
  LicenseInfo,
  DevstackStatus,
} from "@/lib/types";

// Podman
export async function startAll(): Promise<string> {
  return invoke("start_all");
}

export async function stopAll(): Promise<string> {
  return invoke("stop_all");
}

export async function restartAll(): Promise<string> {
  return invoke("restart_all");
}

export async function getStatus(): Promise<DevstackStatus> {
  return invoke("get_status");
}

// Projects
export async function addProject(path: string, name: string): Promise<Project> {
  return invoke("add_project", { path, name });
}

export async function removeProject(id: string): Promise<string> {
  return invoke("remove_project", { id });
}

export async function listProjects(): Promise<Project[]> {
  return invoke("list_projects");
}

// Ports
export async function listPorts(): Promise<PortInfo[]> {
  return invoke("list_ports");
}

export async function setPort(service: string, port: number): Promise<string> {
  return invoke("set_port", { service, port });
}

export async function checkConflicts(): Promise<ConflictInfo[]> {
  return invoke("check_conflicts");
}

// Install
export async function doctor(): Promise<DoctorReport> {
  return invoke("doctor");
}

export async function install(): Promise<string> {
  return invoke("install");
}

export async function uninstall(): Promise<string> {
  return invoke("uninstall");
}

// DNS
export async function setupDns(): Promise<string> {
  return invoke("setup_dns");
}

export async function dnsStatus(): Promise<string> {
  return invoke("dns_status");
}

export async function removeDns(): Promise<string> {
  return invoke("remove_dns");
}

// Notifications
export async function sendNotification(title: string, body: string, level: string = "info"): Promise<void> {
  return invoke("send_notification", { title, body, level });
}

// License
export async function validateLicense(key: string): Promise<LicenseInfo> {
  return invoke("validate_license", { key });
}

export async function licenseStatus(): Promise<LicenseInfo> {
  return invoke("license_status");
}
