import { invoke } from "@tauri-apps/api/core";
import type {
  Project,
  PortInfo,
  ConflictInfo,
  DoctorReport,
  LicenseInfo,
  DevstackStatus,
  DbServer,
  DbTable,
  MutagenStatus,
  VpsConfig,
  Deployment,
  ResourcePoint,
  PhpExtension,
  AiProfile,
  DetectedConfig,
  VaultEntry,
  VaultStatus,
  OpenCodeData,
  ModelInfo,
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

export async function ensurePodmanMachine(): Promise<string> {
  return invoke("ensure_podman_machine");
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

export async function updateProject(id: string, opts: {
  packageManager?: string;
  devScript?: string;
  customDevScript?: string;
  nodeMemoryMb?: number;
}): Promise<Project> {
  return invoke("update_project", { id, ...opts });
}

export async function listProjects(): Promise<Project[]> {
  return invoke("list_projects");
}

export async function startProject(projectId: string): Promise<string> {
  return invoke("start_project", { projectId });
}

export async function stopProject(projectId: string): Promise<string> {
  return invoke("stop_project", { projectId });
}

export async function restartProject(projectId: string): Promise<string> {
  return invoke("restart_project", { projectId });
}

export async function getProjectPort(projectId: string): Promise<number> {
  return invoke("get_project_port", { projectId });
}

export async function projectHealth(projectId: string): Promise<{ ready: boolean; url: string; message: string }> {
  return invoke("project_health", { projectId });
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
  return invoke("license_status", {});
}

// Databases
export async function listDbServers(): Promise<DbServer[]> {
  return invoke("list_db_servers");
}

export async function listDbTables(server: string, database: string): Promise<DbTable[]> {
  return invoke("list_db_tables", { server, database });
}

export async function createDatabase(server: string, name: string): Promise<string> {
  return invoke("create_database", { server, name });
}

export async function dropDatabase(server: string, name: string): Promise<string> {
  return invoke("drop_database", { server, name });
}

export async function runQuery(server: string, database: string, query: string): Promise<{ columns: string[]; rows: string[][] }> {
  return invoke("run_query", { server, database, query });
}

export async function exportDatabase(server: string, database: string, path: string): Promise<string> {
  return invoke("export_database", { server, database, path });
}

export async function importDatabase(server: string, database: string, path: string): Promise<string> {
  return invoke("import_database", { server, database, path });
}

// Templates
export async function scaffoldProject(template: string, name: string, path: string): Promise<Project> {
  return invoke("scaffold_project", { template, name, path });
}

// HTTPS / mkcert
export async function installCertCa(): Promise<string> {
  return invoke("install_cert_ca");
}

export async function createCert(domain: string): Promise<string> {
  return invoke("create_cert", { domain });
}

export async function enableHttps(projectId: string): Promise<string> {
  return invoke("enable_https", { projectId });
}

export async function disableHttps(projectId: string): Promise<string> {
  return invoke("disable_https", { projectId });
}

export async function certStatus(): Promise<{ ca_installed: boolean; certs: { domain: string; expires: string }[] }> {
  return invoke("cert_status");
}

// Mutagen sync
export async function getMutagenStatus(): Promise<MutagenStatus> {
  return invoke("mutagen_status");
}

export async function installMutagen(): Promise<string> {
  return invoke("mutagen_install");
}

export async function enableMutagenSync(projectId: string, projectPath: string): Promise<string> {
  return invoke("mutagen_enable_sync", { projectId, projectPath });
}

export async function disableMutagenSync(projectId: string): Promise<string> {
  return invoke("mutagen_disable_sync", { projectId });
}

export async function pauseMutagenSync(projectId: string): Promise<string> {
  return invoke("mutagen_pause_sync", { projectId });
}

export async function resumeMutagenSync(projectId: string): Promise<string> {
  return invoke("mutagen_resume_sync", { projectId });
}

// Deploy / VPS
export async function getVpsConfig(): Promise<VpsConfig> {
  return invoke("vps_get_config");
}

export async function saveVpsConfig(config: VpsConfig): Promise<string> {
  return invoke("vps_save_config", { config });
}

export async function testVpsConnection(): Promise<string> {
  return invoke("vps_test_connection");
}

export async function deployProject(projectId: string, projectName: string, projectPath: string): Promise<string> {
  return invoke("vps_deploy_project", { projectId, projectName, projectPath });
}

export async function listDeployments(): Promise<Deployment[]> {
  return invoke("vps_list_deployments");
}

export async function getDeployStatus(projectId: string): Promise<string> {
  return invoke("vps_deploy_status", { projectId });
}

// Project sharing
export async function exportProjectConfig(projectId: string): Promise<string> {
  return invoke("export_project_config", { projectId });
}

export async function importProjectConfig(filePath: string): Promise<Project> {
  return invoke("import_project_config", { filePath });
}

export async function shareProjectViaClipboard(projectId: string): Promise<string> {
  return invoke("share_project_via_clipboard", { projectId });
}

// PHP Extensions
export async function listPhpExtensions(): Promise<PhpExtension[]> {
  return invoke("list_php_extensions");
}

export async function togglePhpExtension(name: string, enable: boolean): Promise<string> {
  return invoke("toggle_php_extension", { name, enable });
}

export async function applyPhpExtensions(extensions: string[]): Promise<string> {
  return invoke("apply_php_extensions", { extensions });
}

// ========== AI Profiles ==========
export async function fetchModels(): Promise<ModelInfo[]> {
  return invoke("fetch_models");
}

export async function listProfiles(): Promise<AiProfile[]> {
  return invoke("list_profiles");
}

export async function addProfile(profile: AiProfile): Promise<AiProfile[]> {
  return invoke("add_profile", { profile });
}

export async function updateProfile(profile: AiProfile): Promise<AiProfile[]> {
  return invoke("update_profile", { profile });
}

export async function deleteProfile(id: string): Promise<AiProfile[]> {
  return invoke("delete_profile", { id });
}

export async function launchOpencode(profile: AiProfile): Promise<string> {
  return invoke("launch_opencode", { profile });
}

export async function scanConfigs(): Promise<DetectedConfig[]> {
  return invoke("scan_configs");
}

// ========== OpenCode Config Editor ==========
export async function readOpenCodeData(): Promise<OpenCodeData> {
  return invoke("read_opencode_data");
}

export async function saveOpenCodeData(data: OpenCodeData): Promise<string> {
  return invoke("save_opencode_data", { data });
}

export async function importAllFromOpencode(): Promise<AiProfile[]> {
  return invoke("import_all_from_opencode");
}

// ========== Secret Vault ==========
export async function vaultStatus(): Promise<VaultStatus> {
  return invoke("vault_status");
}

export async function vaultUnlock(password: string): Promise<VaultStatus> {
  return invoke("vault_unlock", { password });
}

export async function vaultLock(): Promise<void> {
  return invoke("vault_lock");
}

export async function vaultListEntries(): Promise<VaultEntry[]> {
  return invoke("vault_list_entries");
}

export async function vaultGetEntry(id: string): Promise<VaultEntry> {
  return invoke("vault_get_entry", { id });
}

export async function vaultSaveEntry(entry: VaultEntry): Promise<VaultEntry> {
  return invoke("vault_save_entry", { entry });
}

export async function vaultDeleteEntry(id: string): Promise<void> {
  return invoke("vault_delete_entry", { id });
}

export async function vaultExport(): Promise<string> {
  return invoke("vault_export");
}

export async function vaultImport(path: string, merge: boolean): Promise<VaultStatus> {
  return invoke("vault_import", { path, merge });
}

export async function vaultListBackups(): Promise<string[]> {
  return invoke("vault_list_backups");
}

export async function vaultChangePassword(newPassword: string): Promise<void> {
  return invoke("vault_change_password", { newPassword });
}

// Resources
export async function getResourceHistory(minutes: number): Promise<ResourcePoint[]> {
  return invoke("get_resource_history", { minutes });
}

// Log streaming
export async function startLogStreaming(): Promise<string> {
  return invoke("start_log_streaming");
}

export async function stopLogStreaming(): Promise<string> {
  return invoke("stop_log_streaming");
}

// Proxy
export async function proxyInfo(): Promise<{ port: number; running: boolean }> {
  return invoke("proxy_info");
}

// VS Code Extension auto-deploy
export async function getVscodePat(): Promise<string> {
  return invoke("get_vscode_pat");
}

export async function setVscodePat(pat: string): Promise<string> {
  return invoke("set_vscode_pat", { pat });
}

export async function buildExtension(): Promise<string> {
  return invoke("build_extension");
}

export async function publishExtension(): Promise<string> {
  return invoke("publish_extension");
}

// Editors
export interface DetectedEditor {
  id: string;
  name: string;
  binary: string;
  args: string[];
}

export async function detectEditors(): Promise<DetectedEditor[]> {
  return invoke("detect_editors");
}

export async function openInEditor(editorId: string, path: string): Promise<string> {
  return invoke("open_in_editor", { editorId, path });
}

// Settings
export async function getPort80Enabled(): Promise<boolean> {
  return invoke("get_port_80_enabled");
}

export async function togglePort80(enable: boolean): Promise<string> {
  return invoke("toggle_port_80", { enable });
}
