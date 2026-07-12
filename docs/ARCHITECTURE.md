# Architecture

## System Architecture

```
┌─────────────────────────────────────────────────────┐
│                   User                              │
│  ┌──────────────┐  ┌──────────────────────────────┐ │
│  │   Terminal   │  │    Browser (Web UI)           │ │
│  │  (optional)  │  │  http://localhost:9876         │ │
│  └──────┬───────┘  └──────────────┬────────────────┘ │
│         │                        │                    │
└─────────┼────────────────────────┼────────────────────┘
          │                   HTTP/WS
          ▼                        ▼
┌─────────────────────────────────────────────────────┐
│              Rust Binary (devstack)                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │ CLI      │  │ HTTP     │  │ Podman Wrapper   │  │
│  │ Commands │  │ Server   │  │ spawn podman     │  │
│  │          │  │ (axum)   │  │ commands         │  │
│  └──────────┘  └──────────┘  └────────┬─────────┘  │
│                                        │            │
└────────────────────────────────────────┼────────────┘
                                         │ exec
                                         ▼
┌─────────────────────────────────────────────────────┐
│                  Podman                               │
│  ┌──────────────┐  ┌──────────────────────────────┐ │
│  │  Machine VM  │  │  Containers                  │ │
│  │  (macOS)     │  │  Apache Nginx MySQL Redis    │ │
│  └──────────────┘  └──────────────────────────────┘ │
└─────────────────────────────────────────────────────┘
```

## Data Flow

### Start Devstack
```
User klik "Start All"
  → Rust: validasi Podman machine running
  → Rust: generate docker-compose.yml dari config
  → Rust: spawn `podman compose up -d`
  → Streaming stdout ke frontend via event
  → Frontend: update service card status
```

### Add Project
```
User klik "Add Project" → pilih folder / Git URL
  → Rust: scan project type (Laravel/WordPress/Node/etc)
  → Rust: generate vhost config (Apache/Nginx)
  → Rust: buat database jika diperlukan
  → Rust: update docker-compose.yml
  → Rust: restart service terkait
  → Frontend: tampilkan project card
```

## Rust Modules

### src-tauri/src/

```
├── main.rs              # Entry point, Tauri setup
├── commands/
│   ├── mod.rs
│   ├── podman.rs        # start, stop, restart, status, stats
│   ├── project.rs       # add, remove, list, detect type, setup
│   ├── port.rs          # check, assign, list
│   ├── dns.rs           # setup, teardown, status
│   ├── install.rs       # doctor, install, uninstall
│   └── license.rs       # validate license key
├── services/
│   ├── mod.rs
│   ├── podman.rs        # podman machine management
│   ├── compose.rs       # generate & manage docker-compose.yml
│   ├── dnsmasq.rs       # DNS config management
│   └── installer.rs     # dependency installation logic
├── models/
│   ├── mod.rs
│   ├── config.rs        # devstack.conf (serde)
│   ├── project.rs       # Project struct
│   └── service.rs       # ServiceState, ContainerStats
└── events.rs            # Tauri event definitions
```

## Frontend Routes

```
/           → Dashboard
/projects   → Projects list
/projects/:id → Project detail
/settings   → Settings
/logs       → Logs viewer
```

## Component Tree

```
App
├── Sidebar
│   ├── Navigation
│   ├── GlobalControls (Start/Stop/Restart)
│   └── VMStatus
├── MainContent
│   ├── Dashboard
│   │   ├── ServiceGrid
│   │   │   └── ServiceCard[]
│   │   ├── QuickActions
│   │   └── MiniLog
│   ├── ProjectsPage
│   │   ├── ProjectCard[]
│   │   └── AddProjectModal
│   ├── SettingsPage
│   │   ├── GeneralPanel
│   │   ├── PortPanel
│   │   ├── ProxyPanel
│   │   ├── PhpPanel
│   │   ├── DnsPanel
│   │   ├── ResourcePanel
│   │   └── AdvancedPanel
│   └── LogsPage
│       ├── LogViewer
│       ├── LogFilter
│       └── LogDetail
└── TerminalPanel (bottom, collapsible)
```

## Event System (Rust → Frontend)

| Event | Payload | Trigger |
|---|---|---|
| `log-event` | `{level, service, project, message, timestamp}` | Setiap log line |
| `stats-event` | `{service, cpu, memory, io, timestamp}` | Tiap 2 detik |
| `pull-progress` | `{image, current, total, status}` | Image pull |
| `vm-status` | `{state, cpu_usage, memory_usage}` | VM health change |
| `service-status` | `{service, state, port}` | Service start/stop |
