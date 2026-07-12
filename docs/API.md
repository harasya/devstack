# Devstack API

## Tauri Commands (Rust → Frontend)

### Podman

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `start_all` | — | `string` | Start all containers via `podman compose up -d` |
| `stop_all` | — | `string` | Stop all containers via `podman compose stop` |
| `restart_all` | — | `string` | Stop then start all services |
| `get_status` | — | `DevstackStatus` | VM status + container states + RAM usage |

### Projects

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `add_project` | `path: string, name: string` | `Project` | Add project, detect type, setup env |
| `remove_project` | `id: string` | `string` | Remove project from config |
| `list_projects` | — | `Project[]` | List registered projects |

### Ports

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `list_ports` | — | `PortInfo[]` | All service ports |
| `set_port` | `service: string, port: u16` | `string` | Change service port |
| `check_conflicts` | — | `ConflictInfo[]` | Scan for port conflicts |

### Install

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `doctor` | — | `DoctorReport` | System health check |
| `install` | — | `string` | Silent install all dependencies |
| `uninstall` | — | `string` | Stop services + remove VM |

### DNS

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `setup_dns` | — | `string` | Config dnsmasq for `.test` domains |
| `dns_status` | — | `string` | Check if dnsmasq is running |
| `remove_dns` | — | `string` | Remove dnsmasq config |

### License

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `validate_license` | `key: string` | `LicenseInfo` | Verify key via LemonSqueezy API |
| `license_status` | — | `LicenseInfo` | Check cached license status |

### Notifications

| Command | Parameters | Returns | Description |
|---|---|---|---|
| `send_notification` | `title, body, level` | — | macOS/Linux/Windows native notification |

## Events (Rust → Frontend)

| Event | Payload | Trigger |
|---|---|---|
| `log-event` | `LogEntry` | Every service action |
| `stats-event` | `ContainerStats[]` | Every 2 seconds |
| `pull-progress` | `ImagePull[]` | During image pull |

## Frontend State (Zustand Store)

```typescript
interface AppState {
  // Services
  services: ServiceState[];
  servicesLoading: boolean;
  fetchServices: () => Promise<void>;

  // Projects
  projects: Project[];
  projectsLoading: boolean;

  // System
  vmRunning: boolean;
  vmRamUsed: number;
  vmRamTotal: number;
  doctorReport: DoctorReport | null;

  // Confirm dialog
  confirm: { open: boolean; title: string; message: string; onConfirm: () => void };
  showConfirm: (title: string, message: string, onConfirm: () => void) => void;
  closeConfirm: () => void;
}
```

## Frontend Components

```
src/
├── components/
│   ├── Common/
│   │   ├── ConfirmDialog.tsx      # Reusable confirm modal
│   │   ├── Spinner.tsx            # Loading spinner
│   │   ├── ToastContainer.tsx     # Toast notifications
│   │   └── PullProgress.tsx       # Image pull progress
│   ├── Dashboard/
│   │   └── ServiceCard.tsx        # Start/stop/restart per service
│   ├── Layout/
│   │   ├── Sidebar.tsx            # Navigation + global controls
│   │   └── TerminalPanel.tsx      # Bottom terminal (Pro)
│   └── Projects/
│       ├── ProjectCard.tsx        # Project with controls
│       └── AddProjectModal.tsx    # Local or Git
└── pages/
    ├── Dashboard.tsx              # Service grid + quick actions
    ├── ProjectsPage.tsx           # Project list
    ├── SettingsPage.tsx           # System config
    └── LogsPage.tsx               # Filterable log viewer
```
