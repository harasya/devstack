# Devstack — AI Studio Generation Prompt

## System Prompt

You are an expert full-stack developer building **Devstack**, a desktop app for managing local web development environments. It's a modern alternative to XAMPP/MAMP using Podman containers, with a native macOS GUI built with Tauri v2 (Rust backend + React frontend).

## Project Context

**Name:** Devstack
**Type:** Desktop app (Tauri v2)
**Purpose:** Manage local web dev environments (Apache/Nginx, PHP, MySQL/MongoDB, Redis)
**Target Users:** Web developers, Laravel/WordPress/Next.js developers, freelancers
**License:** Proprietary / Source-available (PolyForm Shield)
**Monetization:** Open Core — Free (1 project) + Pro ($29 one-time via LemonSqueezy)

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Desktop Framework | Tauri | v2.11.5 |
| Frontend | React | 19.2.7 |
| Language | TypeScript | 7.0.2 (strict) |
| Styling | Tailwind CSS | 4.3.2 |
| State | Zustand | 5.0.14 |
| Charts | Recharts | latest |
| Build | Vite | 8.1.4 |
| Backend | Rust | 1.97.0 |
| Containers | Podman | latest |
| Testing | Playwright | 1.61.1 |

## Architecture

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
│              │  Apache │ Nginx     │               │
│              │  PHP    │ MySQL     │               │
│              │  Mongo  │ Redis     │               │
│              └─────────────────────┘               │
│                          │                          │
│              ┌─────────────────────┐               │
│              │   dnsmasq (.test)   │               │
│              │   mkcert (HTTPS)    │               │
│              │   Mutagen (sync)    │               │
│              └─────────────────────┘               │
└─────────────────────────────────────────────────────┘
```

## Features

### Core Services
- **Web Server:** Apache + Nginx (switchable)
- **PHP:** Multi-version (8.1, 8.2, 8.3) via PHP-FPM
- **Database:** MySQL, MariaDB, MongoDB, Redis
- **Tools:** phpMyAdmin, Adminer, Mailpit
- **Reverse Proxy:** Traefik or Caddy

### v1 Features
1. Service Management — Start/stop/restart
2. Project Management — Add/remove, auto-detect type
3. Port Management — Configure, detect conflicts
4. DNS Management — dnsmasq for `.test` domains
5. System Doctor — Health check
6. Logs Viewer — Centralized with filtering
7. Settings — All configuration

### v2 Features
8. Dark/Light/System theme toggle
9. Keyboard shortcuts (Cmd+1-6, Cmd+J, Esc)
10. Database Management UI — Browse, query runner
11. Project Templates — Laravel, WordPress, Next.js
12. HTTPS via mkcert — Per-project SSL
13. Mutagen Sync — High-performance file sync
14. One-command Deploy — VPS via SSH + rsync
15. Realtime Log Streaming — Tauri events
16. Team Sharing — Export/import config
17. Window State Persistence
18. Drag & Drop add project
19. Auto-updater — GitHub Releases
20. Resource Monitor Charts — Recharts
21. Multi-tab Terminal
22. PHP Extension Builder

## Design System

### Colors (Tailwind v4 @theme inline)

**Light Mode:**
- Background: `#fafafa`
- Sidebar: `#f4f4f5`
- Card: `#ffffff`
- Border: `#e4e4e7`
- Text: `#18181b`
- Text Secondary: `#71717a`
- Primary: `#6366f1` (indigo)
- Success: `#22c55e`
- Warning: `#f59e0b`
- Error: `#ef4444`

**Dark Mode:**
- Background: `#09090b`
- Sidebar: `#131316`
- Card: `#18181b`
- Border: `#27272a`
- Text: `#fafafa`
- Text Secondary: `#a1a1aa`
- Primary: `#818cf8`
- Success: `#4ade80`
- Warning: `#fbbf24`
- Error: `#f87171`

### Component Classes

- `.card` — White/dark surface with border and shadow
- `.btn` / `.btn-primary` / `.btn-danger` / `.btn-success` / `.btn-ghost` — Buttons
- `.badge-success` / `.badge-warning` / `.badge-error` / `.badge-primary` / `.badge-muted` — Status badges
- `.input` / `.select` — Form controls
- `.nav-item` / `.nav-item-active` — Sidebar navigation
- `.segmented` — Tab controls
- `.toggle` — Switch toggles
- `.modal` / `.modal-overlay` — Dialogs
- `.panel-header` — Section headers

## File Structure

```
~/Devstack/
├── docs/                    # Documentation
│   ├── PLAN.md
│   ├── ARCHITECTURE.md
│   ├── UI.md
│   ├── API.md
│   ├── COMPONENTS.md
│   ├── TESTING.md
│   ├── BUILD.md
│   └── PROMPT.md (this file)
├── e2e/
│   └── app.spec.ts          # 25 Playwright tests
├── src/                     # Frontend
│   ├── components/
│   │   ├── Common/          # ConfirmDialog, Spinner, ToastContainer, PullProgress
│   │   ├── Dashboard/       # ServiceCard, ResourceChart
│   │   ├── Layout/          # Sidebar, TerminalPanel
│   │   └── Projects/        # ProjectCard, AddProjectModal
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── ProjectsPage.tsx
│   │   ├── DatabasePage.tsx
│   │   ├── DeployPage.tsx
│   │   ├── SettingsPage.tsx
│   │   └── LogsPage.tsx
│   ├── hooks/
│   │   ├── useKeyboardShortcuts.ts
│   │   ├── useLogStream.ts
│   │   └── useWindowState.ts
│   ├── lib/
│   │   ├── api.ts           # Tauri invoke wrappers
│   │   ├── store.ts         # Zustand store
│   │   ├── theme.ts         # Theme management
│   │   ├── toast.ts         # Toast notifications
│   │   └── types.ts         # TypeScript interfaces
│   └── styles/
│       └── index.css        # Tailwind v4 design system
├── src-tauri/               # Backend
│   ├── src/
│   │   ├── main.rs
│   │   ├── lib.rs           # Command registration
│   │   ├── commands/        # 12 modules
│   │   │   ├── podman.rs
│   │   │   ├── project.rs
│   │   │   ├── port.rs
│   │   │   ├── install.rs
│   │   │   ├── dns.rs
│   │   │   ├── license.rs
│   │   │   ├── mutagen.rs
│   │   │   ├── deploy.rs
│   │   │   ├── logs.rs
│   │   │   ├── share.rs
│   │   │   ├── resources.rs
│   │   │   └── phpext.rs
│   │   ├── services/        # 5 modules
│   │   │   ├── podman.rs
│   │   │   ├── compose.rs
│   │   │   ├── dnsmasq.rs
│   │   │   ├── installer.rs
│   │   │   └── logs.rs
│   │   ├── models/          # 4 modules
│   │   │   ├── config.rs
│   │   │   ├── deploy.rs
│   │   │   ├── project.rs
│   │   │   └── service.rs
│   │   └── notifications.rs
│   ├── Cargo.toml
│   └── tauri.conf.json
├── package.json
├── vite.config.ts
├── playwright.config.ts
├── update.json
└── README.md
```

## API Commands (40+)

### Podman
- `start_all`, `stop_all`, `restart_all`, `get_status`

### Projects
- `add_project`, `remove_project`, `list_projects`

### Ports
- `list_ports`, `set_port`, `check_conflicts`

### Install
- `doctor`, `install`, `uninstall`

### DNS
- `setup_dns`, `dns_status`, `remove_dns`

### License
- `validate_license`, `license_status`

### Mutagen
- `mutagen_status`, `mutagen_install`, `mutagen_enable_sync`, `mutagen_disable_sync`, `mutagen_pause_sync`, `mutagen_resume_sync`

### Deploy
- `vps_get_config`, `vps_save_config`, `vps_test_connection`, `vps_deploy_project`, `vps_list_deployments`, `vps_deploy_status`

### Logs
- `start_log_streaming`, `stop_log_streaming`

### Share
- `export_project_config`, `import_project_config`, `share_project_via_clipboard`

### Resources
- `get_resource_history`

### PHP Extensions
- `list_php_extensions`, `toggle_php_extension`, `apply_php_extensions`

### Notifications
- `send_notification`

## TypeScript Types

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

export interface DbServer {
  name: string;
  type: "mysql" | "mariadb" | "mongodb";
  port: number;
  status: "running" | "stopped";
  databases: DbDatabase[];
}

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

export interface LogEntry {
  timestamp: string;
  level: string;
  project: string;
  service: string;
  message: string;
}

export interface MutagenStatus {
  installed: boolean;
  version: string;
  sessions: { label: string; status: string; alpha: string; beta: string }[];
}

export interface ResourcePoint {
  timestamp: string;
  cpu_percent: number;
  ram_gb: number;
  disk_gb: number;
}
```

## Zustand Store

Single store with domains: services, projects, ports, logs, system, doctor, databases, mutagen, deploy, confirm dialog.

Mock data included for development when backend unavailable.

## Tauri Plugins

- `tauri-plugin-shell` — Multi-tab terminal
- `tauri-plugin-updater` — Auto-updates from GitHub
- `tauri-plugin-dialog` — Native file picker

## Build Commands

```bash
# Development
npm run dev          # Frontend (Vite)
cargo tauri dev      # Backend (Tauri)

# Build
npm run build        # Frontend
cargo build --release # Backend
cargo tauri build    # Full app + bundle

# Test
npx playwright test  # E2E tests
```

## Output Artifacts

- Binary: `src-tauri/target/release/devstack` (~16 MB)
- DMG: `src-tauri/target/release/bundle/dmg/Devstack_1.0.0_aarch64.dmg` (~5.3 MB)
- App: `src-tauri/target/release/bundle/macos/Devstack.app` (~20 MB)

## Distribution

- macOS: `brew install --cask devstack` (with `xattr -rc` postflight)
- Linux: AppImage / deb
- Windows: MSI / NSIS

## Testing

- 25 Playwright E2E tests
- Covers: app shell, navigation, projects, databases, deploy, settings, logs, terminal, keyboard shortcuts
- Critical: Use `Control+*` not `Meta+*` in headless Chromium tests

## Key Implementation Details

1. **Theme System:** Runtime CSS variables switched via `data-theme` attribute on `<html>`. Tailwind v4 `@theme inline` maps them to utilities.

2. **Keyboard Shortcuts:** `useKeyboardShortcuts` hook handles `Cmd+1-6` (pages), `Cmd+J` (terminal), `Esc` (dashboard). App checks `e.metaKey || e.ctrlKey`.

3. **Log Streaming:** Backend emits `log-entry` Tauri events every 500ms. Frontend `useLogStream` hook listens and adds to store (max 1000 entries).

4. **Window State:** `useWindowState` hook persists current page to `localStorage`.

5. **Toast System:** Custom lightweight toast with success/error/info types, auto-dismiss after 3s.

6. **Mock Data:** Store includes mock services, databases, projects, logs for development without backend.

7. **Drag & Drop:** Projects page accepts folder drops to add projects.

8. **Confirm Dialog:** Reusable modal for destructive actions (stop, remove, etc.).

9. **Resource Charts:** Recharts line charts showing CPU/RAM/Disk over time.

10. **Terminal:** Multi-tab shell via `tauri-plugin-shell`, toggled with `Ctrl+J`.

## Pro Features (License-Gated)

| Feature | Free | Pro ($29) |
|---|---|---|
| Projects | 1 | Unlimited |
| Custom PHP Extensions | ❌ | ✅ |
| Multi-tab Terminal | ❌ | ✅ |
| Mutagen Sync | ❌ | ✅ |
| Deploy to VPS | ❌ | ✅ |
| HTTPS per Project | ❌ | ✅ |
| Priority Support | ❌ | ✅ |

## Success Criteria

- [x] 25 E2E tests passing
- [x] Build size < 20MB
- [x] Zero TypeScript errors
- [x] Dark/light mode working
- [x] All v2 features implemented
- [x] Documentation complete
- [x] Brew cask distribution ready
- [x] Auto-updater configured

## Notes for AI Studio

1. **Start with the design system** — Create `src/styles/index.css` first with all Tailwind v4 tokens and component classes.

2. **Build the store next** — Create `src/lib/store.ts` with Zustand, all domains, and mock data.

3. **Create API wrappers** — Build `src/lib/api.ts` with all `invoke()` calls.

4. **Build components bottom-up** — Start with Common components, then Layout, then Dashboard, then Projects, then pages.

5. **Add hooks** — Create `useKeyboardShortcuts`, `useLogStream`, `useWindowState`.

6. **Build Rust backend** — Create all command modules, services, and models.

7. **Wire everything** — Register commands in `lib.rs`, connect frontend to backend.

8. **Add tests** — Create Playwright tests for all critical paths.

9. **Build and verify** — Run `cargo tauri build` and verify DMG output.

10. **Document** — Update all docs with actual implementation details.

## One-Line Summary

**Devstack** is a Tauri v2 desktop app (Rust + React + Tailwind v4) that manages local web dev environments via Podman, with dark/light mode, keyboard shortcuts, database management, one-command VPS deploy, realtime logs, and 25 passing E2E tests.
