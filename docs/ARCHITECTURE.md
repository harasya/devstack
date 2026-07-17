# Devstack — Architecture

## System Overview

Devstack is a Tauri v2 desktop app with a Rust backend and React frontend. It manages local web development environments via Podman containers, providing a native GUI for services, projects, databases, deployment, and monitoring.

```
┌─────────────────────────────────────────────────────┐
│                   Devstack App                      │
│  ┌─────────────┐  ┌─────────────────────────────┐  │
│  │  Frontend   │  │        Backend (Rust)       │  │
│  │  React/TS   │◄─┤  Tauri Commands + Plugins   │  │
│  │  Tailwind   │  │  Podman │ DNS │ Deploy     │  │
│  └─────────────┘  └─────────────────────────────┘  │
│                          │                          │
│                          ▼                          │
│              ┌─────────────────────┐               │
│              │   Podman Machine    │               │
│              │  ┌─────┐ ┌─────┐   │               │
│              │  │Apache│ │MySQL│   │               │
│              │  │Nginx │ │Mongo│   │               │
│              │  │PHP   │ │Redis│   │               │
│              │  └─────┘ └─────┘   │               │
│              └─────────────────────┘               │
│                          │                          │
│              ┌─────────────────────┐               │
│              │   dnsmasq (.test)   │               │
│              │   mkcert (HTTPS)    │               │
│              │   Mutagen (sync)    │               │
│              └─────────────────────┘               │
└─────────────────────────────────────────────────────┘
```

## Frontend Architecture

### Tech Stack
- **React 19** with TypeScript strict mode
- **Tailwind CSS v4** — Design system with `@theme inline` runtime tokens
- **Zustand** — Centralized state management
- **Recharts** — Resource monitoring charts
- **Vite 8** — Build tool with HMR

### Component Hierarchy

```
App
├── Sidebar (navigation + VM status + service count)
├── MainContent
│   ├── Dashboard
│   │   ├── ServiceCard[] (per service)
│   │   ├── QuickActions (phpMyAdmin, Mailpit)
│   │   ├── ResourceChart (CPU/RAM/Disk)
│   │   └── RecentLogs
│   ├── ProjectsPage
│   │   ├── ProjectCard[] (start/stop/restart)
│   │   └── AddProjectModal (Local/Git/Template)
│   ├── DatabasePage
│   │   ├── ServerList (MySQL, MariaDB, MongoDB)
│   │   ├── DatabaseList
│   │   └── QueryRunner
│   ├── DeployPage
│   │   ├── VpsConfigForm
│   │   ├── ProjectDeployList
│   │   └── DeploymentHistory
│   ├── SettingsPage
│   │   ├── SystemSection
│   │   ├── AppearanceSection (theme toggle)
│   │   ├── PortsSection
│   │   ├── DnsSection
│   │   ├── SslSection
│   │   ├── MutagenSection
│   │   ├── UpdatesSection
│   │   ├── PhpExtensionsSection
│   │   ├── LicenseSection
│   │   └── AdvancedSection
│   └── LogsPage
│       ├── LogFilters (level, search)
│       └── LogStream (realtime via Tauri events)
└── TerminalPanel (multi-tab, Ctrl+J toggle)
```

### State Management (Zustand Store)

Single store at `src/lib/store.ts` with these domains:

| Domain | State | Actions |
|---|---|---|
| Services | `services`, `servicesLoading` | `fetchServices`, `startService`, `stopService`, `restartService`, `startAll`, `stopAll`, `restartAll` |
| Projects | `projects`, `projectsLoading` | `fetchProjects`, `addProject`, `removeProject` |
| Ports | `ports` | `fetchPorts` |
| Logs | `logs` | `addLog`, `clearLogs` |
| System | `vmRunning`, `vmRamUsed`, `vmRamTotal` | — |
| Doctor | `doctorReport` | `runDoctor` |
| Databases | `dbServers`, `selectedDbServer`, `dbTables` | `fetchDbServers`, `setSelectedDbServer`, `fetchDbTables` |
| Mutagen | `mutagenStatus`, `mutagenSyncEnabled` | `fetchMutagenStatus`, `mutagenInstall`, `setMutagenSync` |
| Deploy | `vpsConfig`, `deployments`, `deploying` | `fetchVpsConfig`, `saveVpsConfig`, `testVpsConnection`, `deployProject`, `fetchDeployments` |
| UI | `confirm` | `showConfirm`, `closeConfirm` |

### Design System (Tailwind v4)

Runtime CSS variables switched via `data-theme` attribute on `<html>`:

```css
:root, [data-theme="light"] { --color-bg: #fafafa; ... }
[data-theme="dark"] { --color-bg: #09090b; ... }

@theme inline {
  --color-bg: var(--color-bg);
  --color-primary: var(--color-primary);
  /* ... all tokens mapped */
}
```

Component classes in `@layer components`:
- `.card`, `.card-interactive` — Container surfaces
- `.btn`, `.btn-primary`, `.btn-danger`, `.btn-success`, `.btn-ghost` — Buttons
- `.badge-success`, `.badge-warning`, `.badge-error`, `.badge-primary`, `.badge-muted` — Status indicators
- `.input`, `.select` — Form controls
- `.nav-item`, `.nav-item-active` — Sidebar navigation
- `.segmented` — Tab controls
- `.toggle` — Switch toggles
- `.modal`, `.modal-overlay` — Dialogs
- `.panel-header` — Section headers

### Hooks

| Hook | Purpose |
|---|---|
| `useKeyboardShortcuts` | Global shortcuts (Cmd+1-6, Cmd+J, Esc) |
| `useLogStream` | Realtime log streaming via Tauri events |
| `useWindowState` | Persist window size/position/last page |

### Theme System

- Light, Dark, and System (follows OS preference)
- Stored in `localStorage`
- Applied via `data-theme` attribute on `<html>`
- All colors use CSS variables for instant switching

## Backend Architecture (Rust)

### Module Structure

```
src-tauri/src/
├── main.rs              # Entry point
├── lib.rs               # Command registration + plugin setup
├── commands/            # Tauri command handlers (12 modules)
│   ├── mod.rs
│   ├── podman.rs        # start_all, stop_all, restart_all, get_status
│   ├── project.rs       # add_project, remove_project, list_projects
│   ├── port.rs          # list_ports, set_port, check_conflicts
│   ├── install.rs       # doctor, install, uninstall
│   ├── dns.rs           # setup_dns, dns_status, remove_dns
│   ├── license.rs       # validate_license, license_status
│   ├── mutagen.rs       # mutagen_status, mutagen_install, enable/disable/pause/resume
│   ├── deploy.rs        # vps_get_config, vps_save_config, vps_test_connection, vps_deploy_project, vps_list_deployments
│   ├── logs.rs          # start_log_streaming, stop_log_streaming
│   ├── share.rs         # export_project_config, import_project_config, share_project_via_clipboard
│   ├── resources.rs     # get_resource_history
│   └── phpext.rs        # list_php_extensions, toggle_php_extension, apply_php_extensions
├── services/            # Business logic (5 modules)
│   ├── mod.rs
│   ├── podman.rs        # Podman CLI wrapper
│   ├── compose.rs       # docker-compose generation
│   ├── dnsmasq.rs       # dnsmasq configuration
│   ├── installer.rs     # Dependency installation
│   └── logs.rs          # Log streaming implementation
├── models/              # Data structures (4 modules)
│   ├── mod.rs
│   ├── config.rs        # App configuration
│   ├── deploy.rs        # VpsConfig, Deployment
│   ├── project.rs       # Project, ProjectType
│   └── service.rs       # ServiceInfo, ServiceState
└── notifications.rs     # Native notifications
```

### Tauri Plugins

| Plugin | Version | Purpose |
|---|---|---|
| `tauri-plugin-shell` | 2.3.5 | Multi-tab terminal execution |
| `tauri-plugin-updater` | 2.10.1 | Auto-update from GitHub Releases |
| `tauri-plugin-dialog` | 2.7.1 | Native file/folder picker |

### Command Registration

All commands registered in `lib.rs` via `tauri::generate_handler![]`:

```rust
.invoke_handler(tauri::generate_handler![
    commands::podman::start_all,
    commands::podman::stop_all,
    commands::podman::restart_all,
    commands::podman::get_status,
    commands::project::add_project,
    commands::project::remove_project,
    commands::project::list_projects,
    commands::port::list_ports,
    commands::port::set_port,
    commands::port::check_conflicts,
    commands::install::doctor,
    commands::install::install,
    commands::install::uninstall,
    commands::dns::setup_dns,
    commands::dns::dns_status,
    commands::dns::remove_dns,
    commands::license::validate_license,
    commands::license::license_status,
    commands::mutagen::mutagen_status,
    commands::mutagen::mutagen_install,
    commands::mutagen::mutagen_enable_sync,
    commands::mutagen::mutagen_disable_sync,
    commands::mutagen::mutagen_pause_sync,
    commands::mutagen::mutagen_resume_sync,
    commands::deploy::vps_get_config,
    commands::deploy::vps_save_config,
    commands::deploy::vps_test_connection,
    commands::deploy::vps_deploy_project,
    commands::deploy::vps_list_deployments,
    commands::deploy::vps_deploy_status,
    commands::logs::start_log_streaming,
    commands::logs::stop_log_streaming,
    commands::share::export_project_config,
    commands::share::import_project_config,
    commands::share::share_project_via_clipboard,
    commands::resources::get_resource_history,
    commands::phpext::list_php_extensions,
    commands::phpext::toggle_php_extension,
    commands::phpext::apply_php_extensions,
    notifications::send_notification,
])
```

### Podman Integration

- **Machine**: `podman machine init` / `podman machine start`
- **Containers**: Each service runs as a Podman container
- **Networks**: Bridge network for inter-container communication
- **Volumes**: Project code mounted into containers
- **Images**: Custom-built or official (apache, nginx, mysql, mongo, redis)

### DNS Resolution

- **dnsmasq** installed via Homebrew
- Configured to resolve `*.test` → `127.0.0.1`
- Each project gets `{project-name}.test` domain

### HTTPS (mkcert)

- Local CA installed via `mkcert -install`
- Per-project certificates generated on demand
- Apache/Nginx configured with SSL vhosts

### Mutagen Sync

- High-performance file sync for large projects
- Session-based: `alpha` (local) ↔ `beta` (container)
- Toggle per-project, pause/resume support

### Deploy to VPS

1. **SSH Connection**: Test via `ssh -i {key} -p {port} {user}@{host}`
2. **rsync**: Sync project files to remote directory
3. **docker-compose**: Generate and deploy on VPS
4. **Status Tracking**: `idle` → `deploying` → `deployed`/`failed`

## Data Flow

### Service Control Flow

```
User clicks Start
    ↓
Frontend: api.startAll()
    ↓
Tauri: invoke("start_all")
    ↓
Rust: commands::podman::start_all()
    ↓
Service: podman::start_all_containers()
    ↓
Shell: podman compose up -d
    ↓
Return: "All services started"
    ↓
Frontend: toastSuccess + addLog + sendNotification
    ↓
Store: fetchServices() → update UI
```

### Log Streaming Flow

```
User opens Logs page
    ↓
Frontend: startLogStreaming()
    ↓
Tauri: invoke("start_log_streaming")
    ↓
Rust: Spawns background task
    ↓
Emits Tauri events: "log-entry" every 500ms
    ↓
Frontend: useLogStream hook listens
    ↓
Store: addLog() → logs array (max 1000 entries)
    ↓
UI: Auto-scroll, pause/resume, filter
```

### Project Deploy Flow

```
User clicks Deploy on project
    ↓
Frontend: deployProject(projectId, name, path)
    ↓
Tauri: invoke("vps_deploy_project", {...})
    ↓
Rust:
  1. Test SSH connection
  2. rsync project files to VPS
  3. Generate docker-compose.yml
  4. Deploy via SSH: docker compose up -d
  5. Record deployment in state
    ↓
Return: Deployment status + URL
    ↓
Frontend: toastSuccess + update deployments list
```

## Security

- **License**: Proprietary / Source-available (PolyForm Shield)
- **License Key**: LemonSqueezy API validation
- **Free Tier**: 1 project limit
- **Pro Tier**: $29 one-time, unlimited projects
- **SSH Keys**: Stored in `~/.ssh/`, paths configurable
- **No Telemetry**: Zero data collection

## File Locations

| Data | Path |
|---|---|
| App Config | `~/Library/Application Support/devstack/config.json` |
| Projects | `~/Devstack/projects/` |
| Logs | `~/Library/Logs/devstack/` |
| Certificates | `~/Library/Application Support/devstack/certs/` |
| Deployments | `~/Library/Application Support/devstack/deployments.json` |
| Brew Cask | `~/Library/Caches/Homebrew/downloads/` |

## Build Artifacts

| Artifact | Path | Size |
|---|---|---|
| Binary | `src-tauri/target/release/devstack` | ~16 MB |
| DMG (macOS) | `src-tauri/target/release/bundle/dmg/Devstack_1.0.0_aarch64.dmg` | ~5.3 MB |
| App Bundle | `src-tauri/target/release/bundle/macos/Devstack.app` | ~20 MB |
