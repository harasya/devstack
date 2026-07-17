# Devstack — Rencana Lengkap (Master Plan)

## Overview

**Devstack** adalah desktop app untuk manage local web development environment menggunakan Podman. Alternatif modern XAMPP/MAMP dengan antarmuka desktop native yang elegan dan modern.

**Target Users:**
- Web developers (PHP, Node.js, Python, Go)
- Laravel/WordPress/Next.js developers
- Tim yang butuh local dev environment konsisten
- Freelancer yang butuh quick setup untuk client projects

**Unique Selling Points:**
- Native desktop app (bukan Electron, bukan web-based)
- Podman-based (lebih ringan dari Docker Desktop)
- Modern UI dengan dark/light mode
- One-command deploy ke VPS
- Database management built-in
- Realtime log streaming

---

## Tech Stack

| Layer | Tech | Version | Notes |
|---|---|---|---|
| **Desktop Framework** | Tauri v2 | 2.11.5 | Rust-based, small binary (~16MB) |
| **Frontend** | React | 19.2.7 | Latest stable |
| **Language** | TypeScript | 7.0.2 | Strict mode |
| **Styling** | Tailwind CSS | 4.3.2 | v4 with @theme directive |
| **State Management** | Zustand | 5.0.14 | Lightweight, no boilerplate |
| **Charts** | Recharts | latest | CPU/RAM/Disk monitoring |
| **Build Tool** | Vite | 8.1.4 | Fast HMR, Rolldown |
| **Backend** | Rust | 1.97.0 | Memory safe, fast |
| **Container Runtime** | Podman | latest | Daemonless, rootless |
| **Terminal** | Tauri Shell Plugin | 2.3.5 | Multi-tab shell |
| **File Dialog** | Tauri Dialog Plugin | 2.7.1 | Native file picker |
| **Auto-updater** | Tauri Updater Plugin | 2.10.1 | GitHub Releases |
| **Testing** | Playwright | 1.61.1 | E2E tests |
| **Distribution** | Brew cask / Winget | — | Cross-platform |

---

## Fitur Lengkap

### Core Services
- **Web Server**: Apache + Nginx (bisa pilih atau keduanya)
- **PHP**: Multi-version (8.1, 8.2, 8.3) via PHP-FPM
- **Database**: MySQL, MariaDB, MongoDB, Redis
- **Tools**: phpMyAdmin, Adminer, Mailpit (email catching)
- **Reverse Proxy**: Traefik atau Caddy (bisa switch)

### v1 Features (Core)
1. **Service Management** — Start/stop/restart individual services
2. **Project Management** — Add/remove projects, auto-detect type
3. **Port Management** — Configure ports, detect conflicts
4. **DNS Management** — dnsmasq for `.test` domains
5. **System Doctor** — Health check, dependency detection
6. **Logs Viewer** — Centralized log viewer with filtering
7. **Settings** — All configuration in one place

### v2 Features (Advanced)
8. **Dark/Light Mode** — Manual toggle + system preference
9. **Keyboard Shortcuts** — Cmd+1-6 navigation, Cmd+J terminal
10. **Database Management UI** — Browse servers, databases, query runner
11. **Project Templates** — Laravel, WordPress, Next.js scaffolding
12. **HTTPS via mkcert** — Per-project SSL toggle
13. **Mutagen Sync** — High-performance file sync for large projects
14. **One-command Deploy** — Deploy to VPS via SSH + rsync + docker-compose
15. **Realtime Log Streaming** — Tauri events, pause/resume, auto-scroll
16. **Team Sharing** — Export/import project config, clipboard share
17. **Window State Persistence** — Remember size, position, last page
18. **Drag & Drop** — Drop folder to add project
19. **Auto-updater** — Tauri updater + GitHub Releases
20. **Resource Monitor Charts** — Recharts CPU/RAM/Disk over time
21. **Multi-tab Terminal** — Multiple shell sessions
22. **PHP Extension Builder** — Toggle PHP extensions per project

### Pro Features ($29 one-time)
- Unlimited projects (Free: 1 project)
- Custom PHP extensions
- Multi-tab terminal
- Mutagen sync
- One-command deploy VPS
- HTTPS per project
- Priority support

---

## Feature Comparison Table

| Fitur | Free | Pro ($29) |
|---|---|---|
| Projects | 1 | Unlimited |
| Web Server | Pilih 1 (Apache/Nginx) | Keduanya + switch |
| Database | 1 (MySQL/MariaDB) | All + NoSQL |
| Git integration | Manual clone | Auto clone + setup |
| Custom PHP extensions | ❌ | ✅ |
| Terminal panel (multi-tab) | ❌ | ✅ |
| phpMyAdmin/Mailpit | ✅ | ✅ |
| Multi PHP version | ❌ | ✅ |
| Mutagen sync | ❌ | ✅ |
| One-command deploy VPS | ❌ | ✅ |
| HTTPS per project | ❌ | ✅ |
| Priority support | ❌ | ✅ |

---

## Fase Implementasi

### Fase 1 — Core CLI + Web UI (Selesai)
- Rust backend: HTTP server + Podman wrapper
- React frontend: Dashboard, Projects, Settings, Logs
- Bash scripts: doctor, install, compose generator
- Komunikasi: CLI ↔ Web UI via localhost API

### Fase 2 — Desktop App (Tauri) (Selesai)
- Native window (React + Tailwind)
- Embedded terminal (Tauri shell plugin)
- System tray, notifications
- Auto-update via Tauri updater plugin

### Fase 3 — Advanced (Selesai)
- Project templates (Laravel, WordPress, Node.js)
- One-command deploy ke VPS (SSH + rsync + docker-compose)
- Database management via UI (browse, query runner)
- Realtime logs streaming (Tauri events)
- Team sharing (export/import config, clipboard share)
- Resource monitor charts (Recharts: CPU, RAM, Disk)

### Fase 4 — Polish & Pro Features (Selesai)
- Dark/light mode toggle
- Keyboard shortcuts
- Window state persistence
- Drag & drop add project
- Mutagen sync (large project file perf)
- HTTPS via mkcert (per-project toggle)
- Multi-tab terminal panel (Pro)
- Custom PHP extension builder UI (Pro)

### Fase 5 — UI/UX Polish (Selesai)
- Tailwind CSS v4 design system
- Modern component library (cards, buttons, badges, modals)
- Smooth animations and transitions
- Consistent spacing and typography
- Playwright E2E tests (25 tests passing)

---

## Monetisasi

- **Model**: Open Core — Free + Pro ($29 one-time)
- **License**: Proprietary / Source-available (PolyForm Shield)
- **Payment**: LemonSqueezy
- **License key**: Verifikasi via CLI/settings
- **Trial**: 14 hari full features

---

## Distribution

| Platform | Method | Signing | Biaya |
|---|---|---|---|
| macOS | `brew install --cask devstack` | Tidak (via xattr postflight otomatis) | $0 |
| Linux | `brew install --cask devstack` (Linuxbrew) | Tidak | $0 |
| Windows | `winget install devstack` | Tidak | $0 |

---

## Struktur Direktori

```
~/Devstack/
├── docs/                    # Dokumentasi lengkap
│   ├── PLAN.md              # Master plan (this file)
│   ├── ARCHITECTURE.md      # System architecture
│   ├── UI.md                # UI/UX specification
│   ├── API.md               # API documentation
│   ├── COMPONENTS.md        # Component specifications
│   ├── TESTING.md           # Test strategy
│   ├── BUILD.md             # Build & release
│   ├── PROMPT.md            # AI Studio generation prompt
│   ├── INSTALL.md           # Installation guide
│   ├── USAGE.md             # Usage examples
│   ├── EXAMPLES.md          # Code examples
│   ├── MONETIZATION.md      # Pricing & licensing
│   ├── RELEASE.md           # Release checklist
│   └── TODO.md              # Task tracking
├── e2e/                     # Playwright E2E tests
│   └── app.spec.ts          # 25 test cases
├── scripts/                 # Bash helper scripts
│   ├── doctor.sh
│   ├── install.sh
│   ├── compose.sh
│   └── podman.sh
├── src/                     # Frontend (React + TypeScript)
│   ├── components/
│   │   ├── Common/
│   │   │   ├── ConfirmDialog.tsx
│   │   │   ├── Spinner.tsx
│   │   │   ├── ToastContainer.tsx
│   │   │   └── PullProgress.tsx
│   │   ├── Dashboard/
│   │   │   ├── ServiceCard.tsx
│   │   │   └── ResourceChart.tsx
│   │   ├── Layout/
│   │   │   ├── Sidebar.tsx
│   │   │   └── TerminalPanel.tsx
│   │   └── Projects/
│   │       ├── ProjectCard.tsx
│   │       └── AddProjectModal.tsx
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
│   │   ├── api.ts
│   │   ├── store.ts
│   │   ├── theme.ts
│   │   ├── toast.ts
│   │   └── types.ts
│   └── styles/
│       └── index.css
├── src-tauri/               # Backend (Rust)
│   ├── src/
│   │   ├── main.rs
│   │   ├── lib.rs
│   │   ├── commands/
│   │   │   ├── mod.rs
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
│   │   ├── services/
│   │   │   ├── mod.rs
│   │   │   ├── podman.rs
│   │   │   ├── compose.rs
│   │   │   ├── dnsmasq.rs
│   │   │   ├── installer.rs
│   │   │   └── logs.rs
│   │   ├── models/
│   │   │   ├── mod.rs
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

---

## Estimasi Timeline

| Fase | Estimasi | Output |
|---|---|---|
| 1. Core CLI + Web UI | 5-7 hari | App bisa digunakan via browser |
| 2. Desktop App (Tauri) | 5-7 hari | Native app siap distribusi |
| 3. Advanced Features | 5-7 hari | Deploy, database, realtime logs |
| 4. Polish & Pro | 3-5 hari | Dark mode, shortcuts, Pro features |
| 5. UI/UX Polish | 3-5 hari | Design system, E2E tests |
| **Total** | **~21-31 hari** | Production-ready app |

---

## Success Metrics

- [x] 25 E2E tests passing
- [x] Build size < 20MB (actual: 16MB binary, 5.3MB DMG)
- [x] Zero TypeScript errors
- [x] Zero Rust warnings (except 1 unused variable)
- [x] Dark/light mode working
- [x] All v2 features implemented
- [x] Documentation complete
