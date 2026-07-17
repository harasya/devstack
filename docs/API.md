# Devstack — API Documentation

## Overview

All communication between frontend (React) and backend (Rust) uses Tauri's `invoke()` API. Frontend calls `invoke("command_name", { params })`, backend handles via `#[tauri::command]` functions.

## Command Modules

### 1. Podman (`commands/podman.rs`)

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `start_all` | — | `Result<String, String>` | Start all containers |
| `stop_all` | — | `Result<String, String>` | Stop all containers |
| `restart_all` | — | `Result<String, String>` | Restart all containers |
| `get_status` | — | `Result<DevstackStatus, String>` | Get VM + service status |

### 2. Project (`commands/project.rs`)

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `add_project` | `path: String, name: String` | `Result<Project, String>` | Add new project |
| `remove_project` | `id: String` | `Result<String, String>` | Remove project |
| `list_projects` | — | `Result<Vec<Project>, String>` | List all projects |

### 3. Port (`commands/port.rs`)

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `list_ports` | — | `Result<Vec<PortInfo>, String>` | List all ports |
| `set_port` | `service: String, port: u16` | `Result<String, String>` | Set service port |
| `check_conflicts` | — | `Result<Vec<ConflictInfo>, String>` | Check port conflicts |

### 4. Install (`commands/install.rs`)

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `doctor` | — | `Result<DoctorReport, String>` | System health check |
| `install` | — | `Result<String, String>` | Install dependencies |
| `uninstall` | — | `Result<String, String>` | Uninstall everything |

### 5. DNS (`commands/dns.rs`)

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `setup_dns` | — | `Result<String, String>` | Setup dnsmasq |
| `dns_status` | — | `Result<String, String>` | Get DNS status |
| `remove_dns` | — | `Result<String, String>` | Remove DNS config |

### 6. License (`commands/license.rs`)

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `validate_license` | `key: String` | `Result<LicenseInfo, String>` | Validate license key |
| `license_status` | — | `Result<LicenseInfo, String>` | Get license status |

### 7. Mutagen (`commands/mutagen.rs`)

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `mutagen_status` | — | `Result<MutagenStatus, String>` | Get Mutagen status |
| `mutagen_install` | — | `Result<String, String>` | Install Mutagen |
| `mutagen_enable_sync` | `project_id: String, project_path: String` | `Result<String, String>` | Enable sync for project |
| `mutagen_disable_sync` | `project_id: String` | `Result<String, String>` | Disable sync |
| `mutagen_pause_sync` | `project_id: String` | `Result<String, String>` | Pause sync |
| `mutagen_resume_sync` | `project_id: String` | `Result<String, String>` | Resume sync |

### 8. Deploy (`commands/deploy.rs`)

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `vps_get_config` | — | `Result<VpsConfig, String>` | Get VPS config |
| `vps_save_config` | `config: VpsConfig` | `Result<String, String>` | Save VPS config |
| `vps_test_connection` | — | `Result<String, String>` | Test SSH connection |
| `vps_deploy_project` | `project_id: String, project_name: String, project_path: String` | `Result<String, String>` | Deploy to VPS |
| `vps_list_deployments` | — | `Result<Vec<Deployment>, String>` | List deployments |
| `vps_deploy_status` | `project_id: String` | `Result<String, String>` | Get deploy status |

### 9. Logs (`commands/logs.rs`)

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `start_log_streaming` | — | `Result<String, String>` | Start log stream |
| `stop_log_streaming` | — | `Result<String, String>` | Stop log stream |

### 10. Share (`commands/share.rs`)

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `export_project_config` | `project_id: String` | `Result<String, String>` | Export project config |
| `import_project_config` | `file_path: String` | `Result<Project, String>` | Import project config |
| `share_project_via_clipboard` | `project_id: String` | `Result<String, String>` | Copy config to clipboard |

### 11. Resources (`commands/resources.rs`)

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `get_resource_history` | `minutes: u32` | `Result<Vec<ResourcePoint>, String>` | Get CPU/RAM/Disk history |

### 12. PHP Extensions (`commands/phpext.rs`)

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `list_php_extensions` | — | `Result<Vec<PhpExtension>, String>` | List PHP extensions |
| `toggle_php_extension` | `name: String, enable: bool` | `Result<String, String>` | Toggle extension |
| `apply_php_extensions` | `extensions: Vec<String>` | `Result<String, String>` | Apply extension changes |

### 13. Notifications (`notifications.rs`)

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `send_notification` | `title: String, body: String, level: String` | `Result<(), String>` | Send native notification |

## Frontend API Wrappers (`src/lib/api.ts`)

All commands wrapped in TypeScript functions:

```typescript
import { invoke } from "@tauri-apps/api/core";

// Podman
export async function startAll(): Promise<string> {
  return invoke("start_all");
}

export async function getStatus(): Promise<DevstackStatus> {
  return invoke("get_status");
}

// Projects
export async function addProject(path: string, name: string): Promise<Project> {
  return invoke("add_project", { path, name });
}

// ... 40+ more functions
```

## TypeScript Types (`src/lib/types.ts`)

### Core Types

```typescript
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
```

### Database Types

```typescript
export interface DbServer {
  name: string;
  type: "mysql" | "mariadb" | "mongodb";
  port: number;
  status: "running" | "stopped";
  databases: DbDatabase[];
}

export interface DbDatabase {
  name: string;
  size: string;
  tables: number;
}

export interface DbTable {
  name: string;
  rows: number;
  engine: string;
  size: string;
  collation: string;
}
```

### Deploy Types

```typescript
export interface VpsConfig {
  host: string;
  port: number;
  user: string;
  ssh_key_path: string;
  remote_dir: string;
  docker_compose: boolean;
}

export interface Deployment {
  id: string;
  project_name: string;
  status: "idle" | "deploying" | "deployed" | "failed";
  url: string;
  last_deployed: string;
  error: string | null;
}
```

### Advanced Types

```typescript
export interface PhpExtension {
  name: string;
  enabled: boolean;
  built_in: boolean;
  description: string;
}

export interface ResourcePoint {
  timestamp: string;
  cpu_percent: number;
  ram_gb: number;
  disk_gb: number;
}

export interface MutagenStatus {
  installed: boolean;
  version: string;
  sessions: { label: string; status: string; alpha: string; beta: string }[];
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
```

## Zustand Store (`src/lib/store.ts`)

### Store Structure

```typescript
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
  clearLogs: () => void;

  // System
  vmRunning: boolean;
  vmRamUsed: number;
  vmRamTotal: number;

  // Doctor
  doctorReport: DoctorReport | null;
  runDoctor: () => Promise<void>;

  // Databases
  dbServers: DbServer[];
  dbServersLoading: boolean;
  fetchDbServers: () => Promise<void>;
  selectedDbServer: string | null;
  setSelectedDbServer: (name: string | null) => void;
  dbTables: DbTable[];
  dbTablesLoading: boolean;
  fetchDbTables: (server: string, database: string) => Promise<void>;

  // Mutagen sync
  mutagenStatus: MutagenStatus | null;
  fetchMutagenStatus: () => Promise<void>;
  mutagenInstall: () => Promise<void>;
  mutagenSyncEnabled: Record<string, boolean>;
  setMutagenSync: (projectId: string, enabled: boolean) => void;

  // Deploy / VPS
  vpsConfig: VpsConfig;
  deployments: Deployment[];
  deploying: Record<string, boolean>;
  fetchVpsConfig: () => Promise<void>;
  saveVpsConfig: (config: VpsConfig) => Promise<void>;
  testVpsConnection: () => Promise<string>;
  deployProject: (projectId: string, projectName: string, projectPath: string) => Promise<void>;
  fetchDeployments: () => Promise<void>;

  // Confirm dialog
  confirm: { open: boolean; title: string; message: string; onConfirm: () => void };
  showConfirm: (title: string, message: string, onConfirm: () => void) => void;
  closeConfirm: () => void;
}
```

### Store Actions

All actions follow this pattern:

```typescript
fetchServices: async () => {
  set({ servicesLoading: true });
  try {
    const status = await api.getStatus();
    set({ services: status.services.map(...) });
  } catch {
    // Fallback to mock data
  } finally {
    set({ servicesLoading: false });
  }
},
```

## Error Handling

- All API calls wrapped in `try/catch`
- Fallback to mock data on failure (development mode)
- User-facing errors via `toastError()`
- System errors logged via `addLog()` with `level: "error"`
- Native notifications for critical events

## Mock Data

Store includes mock data for development when backend is unavailable:

- `mockServices` — 8 services (Apache, Nginx, MySQL, MariaDB, MongoDB, Redis, Mailpit, phpMyAdmin)
- `mockDbServers` — 3 database servers with sample databases
- `mockLogs` — 10 sample log entries
- `projects` — 2 sample projects (laravel-app, nuxt-blog)

## Events (Tauri)

### Log Streaming

Backend emits `log-entry` events every 500ms:

```rust
app.emit("log-entry", LogEntry {
    timestamp: chrono::Utc::now().to_rfc3339(),
    level: "info".to_string(),
    project: "System".to_string(),
    service: "core".to_string(),
    message: "...".to_string(),
})?;
```

Frontend listens via `useLogStream` hook:

```typescript
useEffect(() => {
  const unlisten = listen<LogEntry>("log-entry", (event) => {
    addLog(event.payload);
  });
  return () => { unlisten.then(f => f()); };
}, []);
```

## Tauri Plugins

| Plugin | Commands | Purpose |
|---|---|---|
| `tauri-plugin-shell` | `shell.open()`, `shell.execute()` | Terminal execution |
| `tauri-plugin-updater` | `updater.check()`, `updater.install()` | Auto-updates |
| `tauri-plugin-dialog` | `dialog.open()`, `dialog.save()` | File picker |
