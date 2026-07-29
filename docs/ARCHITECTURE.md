# Architecture: Devstack

## Tech Stack

| Layer | Technology | Alasan |
|---|---|---|
| **Desktop Framework** | Tauri v2.11.5 | Binary kecil (~16 MB), Rust backend, bukan Electron |
| **Frontend** | React 19.2.7 + TypeScript 7.0 (strict) | UI deklaratif, type-safe |
| **Styling** | Tailwind CSS v4.3.2 | Utility-first, `@theme inline` untuk runtime token |
| **State** | Zustand 5.0.14 (9 stores) | Ringan, tanpa boilerplate Redux |
| **Charts** | Recharts 3.9 | CPU/RAM/Disk monitoring |
| **Icons** | Lucide React 1.24 | Consistent icon set |
| **Build Tool** | Vite 8.1.4 + Rolldown | Fast HMR |
| **Backend** | Rust 1.97 (edition 2021) | Memory safe, fast, Tauri native |
| **Container Runtime** | Podman | Daemonless, rootless, ringan vs Docker |
| **Terminal** | Tauri Shell Plugin 2.3.5 | Multi-tab native terminal |
| **File Dialog** | Tauri Dialog Plugin 2.7.1 | Native file/folder picker |
| **Auto-updater** | Tauri Updater Plugin 2.10.1 | Self-update via GitHub Releases |
| **Encryption** | AES-GCM + Argon2 | Vault untuk API keys |
| **Testing** | Playwright 1.61.1 | 25 E2E test cases |
| **Distribution** | Homebrew, Winget, Open VSX | Cross-platform |
| **Monitoring** | Recharts + Tauri events | Realtime resource monitoring |

---

## Struktur Folder

```
Devstack/
├── src/                          # Frontend (React + TypeScript)
│   ├── App.tsx                   # Root component + routing
│   ├── main.tsx                  # Entry point
│   ├── components/
│   │   ├── AiProfiles/           # AI Profiles management UI
│   │   │   └── OpenCodeConfigModal.tsx
│   │   ├── Common/               # Shared components
│   │   │   ├── ConfirmDialog.tsx
│   │   │   ├── Spinner.tsx
│   │   │   ├── ToastContainer.tsx
│   │   │   └── PullProgress.tsx
│   │   ├── Dashboard/            # Dashboard widgets
│   │   │   ├── ServiceCard.tsx
│   │   │   └── ResourceChart.tsx
│   │   ├── Layout/               # App shell
│   │   │   ├── Sidebar.tsx
│   │   │   └── TerminalPanel.tsx
│   │   ├── Projects/             # Project management
│   │   │   ├── ProjectCard.tsx
│   │   │   └── AddProjectModal.tsx
│   │   └── Vault/                # Encrypted secrets vault
│   ├── pages/                    # Route pages
│   │   ├── AiProfilesPage.tsx
│   │   ├── Dashboard.tsx
│   │   ├── DatabasePage.tsx
│   │   ├── DeployPage.tsx
│   │   ├── LogsPage.tsx
│   │   ├── ProjectsPage.tsx
│   │   └── SettingsPage.tsx
│   ├── hooks/                    # Custom hooks
│   │   ├── useKeyboardShortcuts.ts
│   │   ├── useLogStream.ts
│   │   └── useWindowState.ts
│   ├── lib/                      # Core logic
│   │   ├── api.ts                # Tauri command wrappers
│   │   ├── open-url.ts          # External URL handler
│   │   ├── pricing.ts           # Model pricing data
│   │   ├── theme.ts             # Theme management
│   │   ├── toast.ts             # Toast notification system
│   │   ├── types.ts             # TypeScript type definitions
│   │   └── stores/              # Zustand stores (split by domain)
│   │       ├── confirmStore.ts
│   │       ├── databaseStore.ts
│   │       ├── deployStore.ts
│   │       ├── logsStore.ts
│   │       ├── mutagenStore.ts
│   │       ├── portsStore.ts
│   │       ├── projectsStore.ts
│   │       ├── servicesStore.ts
│   │       └── systemStore.ts
│   └── styles/
│       └── index.css             # Tailwind + design system
│
├── src-tauri/                    # Backend (Rust)
│   ├── src/
│   │   ├── main.rs               # Entry point
│   │   ├── lib.rs                # Command registration + plugins
│   │   ├── commands/             # Tauri command handlers (20 modules)
│   │   │   ├── mod.rs
│   │   │   ├── ai_profiles.rs    # AI profile CRUD + opencode config
│   │   │   ├── cert.rs           # HTTPS certificate management
│   │   │   ├── database.rs       # Database browsing
│   │   │   ├── deploy.rs         # VPS deployment
│   │   │   ├── dns.rs            # dnsmasq configuration
│   │   │   ├── editors.rs        # Code editor integration
│   │   │   ├── install.rs        # Doctor, install, uninstall
│   │   │   ├── license.rs        # License validation
│   │   │   ├── logs.rs           # Log streaming
│   │   │   ├── mutagen.rs        # File sync
│   │   │   ├── opencode_editor.rs # OpenCode config editor backend
│   │   │   ├── phpext.rs         # PHP extension management
│   │   │   ├── podman.rs         # Container lifecycle
│   │   │   ├── port.rs           # Port management
│   │   │   ├── project.rs        # Project CRUD
│   │   │   ├── resources.rs      # Resource monitoring
│   │   │   ├── settings.rs       # App settings
│   │   │   ├── share.rs          # Export/import
│   │   │   └── vault.rs          # Encrypted secret storage
│   │   ├── services/             # Business logic
│   │   │   ├── mod.rs
│   │   │   ├── compose.rs        # Docker-compose generation
│   │   │   ├── dnsmasq.rs        # DNS resolver
│   │   │   ├── installer.rs      # Dependency installation
│   │   │   ├── logs.rs           # Log streaming implementation
│   │   │   └── podman.rs         # Podman CLI wrapper
│   │   ├── models/               # Data structures
│   │   │   ├── mod.rs
│   │   │   ├── config.rs         # App configuration
│   │   │   ├── deploy.rs         # VpsConfig, Deployment
│   │   │   ├── project.rs        # Project, ProjectType
│   │   │   └── service.rs        # ServiceInfo, ServiceState
│   │   └── notifications.rs      # Native OS notifications
│   ├── Cargo.toml
│   └── tauri.conf.json
│
├── vscode-extension/             # AI Profiles VS Code Extension
│   ├── src/                      # TypeScript source
│   │   ├── extension.ts          # Activation + command registration
│   │   ├── types.ts              # Profile, Model types
│   │   ├── profileStore.ts       # Profile persistence (JSON file)
│   │   ├── terminalLauncher.ts   # Launch opencode in terminal
│   │   ├── sidebarWebview.ts     # Sidebar webview provider
│   │   ├── webview.ts            # Webview HTML/JS content
│   │   ├── importManager.ts      # Scan & import configs
│   │   ├── modelFetcher.ts       # Fetch models from provider APIs
│   │   ├── modelsService.ts      # opencode CLI model list
│   │   ├── pricing.ts            # Model pricing lookup
│   │   ├── configGenerator.ts    # Generate opencode config
│   │   ├── healthCheck.ts        # Pre-launch provider health verification
│   │   ├── statusBar.ts          # Status bar indicator
│   │   ├── profileTreeProvider.ts # Tree view data provider
│   │   └── utils.ts              # UUID generation
│   ├── out/                      # Compiled JS output
│   ├── resources/                # SVG icons
│   ├── package.json              # v1.0.48
│   └── tsconfig.json
│
├── scripts/                      # Bash helpers
│   ├── build-extension.sh        # Build VSIX
│   ├── doctor.sh
│   ├── install.sh
│   ├── compose.sh
│   └── podman.sh
├── e2e/                          # Playwright E2E tests
│   └── app.spec.ts               # 25 test cases
├── docs/                         # Documentation
├── projects/                     # User projects directory
├── public/                       # Static assets
├── data/                         # App data
├── dist/                         # Build output
├── package.json
├── vite.config.ts
├── playwright.config.ts
├── tsconfig.json
├── docker-compose.yml
├── update.json                   # Tauri updater manifest
└── LICENSE
```

---

## Flow Data

### 1. Service Control Flow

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
Store: servicesStore.fetchServices() → update UI
```

### 2. Log Streaming Flow

```
User opens Logs page
    ↓
Frontend: startLogStreaming()
    ↓
Tauri: invoke("start_log_streaming")
    ↓
Rust: spawns background task → emits "log-entry" events every 500ms
    ↓
Frontend: useLogStream hook listens → addLog()
    ↓
logsStore: append to logs array (max 1000 entries)
    ↓
UI: auto-scroll, pause/resume, filter by level/search
```

### 3. Project Deploy Flow

```
User clicks Deploy
    ↓
Frontend: deployProject(projectId, name, path)
    ↓
Tauri: invoke("vps_deploy_project", {...})
    ↓
Rust:
  1. Test SSH connection
  2. rsync project files to VPS
  3. Generate docker-compose.yml
  4. SSH: docker compose up -d
  5. Record deployment state
    ↓
Return: Deployment status + URL
    ↓
Frontend: toastSuccess + update deployments list
```

### 4. AI Profiles Launch Flow

```
User clicks Launch on profile
    ↓
Extension: promptModelAndLaunch(profile)
    ↓
Model selection: API models + opencode CLI models merged
    ↓
terminalLauncher: spawn terminal with opencode command
    ↓
Environment: profile env vars + API key injected
    ↓
store.markUsed(profile.id) → statusBar.update
```

### 5. OpenCode Config Edit Flow

```
User opens Config Editor (from Devstack or VS Code)
    ↓
read_opencode_data()
    ↓
Parse opencode.jsonc + auth.json → struct
    ↓
UI: 3-tab form (General, Providers, MCP Servers)
    ↓
User edits → save_opencode_data()
    ↓
Serialize struct → write to both files
    ↓
Reload: opencode picks up new config
```

---

## Keputusan Teknis

### ADR-1: Tauri vs Electron

- **Konteks**: Desktop app untuk manage local dev environment
- **Alternatif**: Electron, NW.js, Neutralino, Wails
- **Keputusan**: **Tauri v2**
- **Alasan**: Binary kecil (~16 MB vs 100+ MB Electron), Rust backend performant, native API via plugins, security sandboxing. Wails (Go) dipertimbangkan tapi ekosistem Rust lebih mature.

### ADR-2: Podman vs Docker

- **Konteks**: Container runtime untuk local services
- **Alternatif**: Docker Desktop, OrbStack, Colima
- **Keputusan**: **Podman**
- **Alasan**: Daemonless (tidak ada background process), rootless (security), open-source murni (bukan corporate product), ringan. Docker Desktop butuh lisensi komersial. OrbStack proprietary.

### ADR-3: Zustand vs Redux

- **Konteks**: State management di frontend React
- **Alternatif**: Redux Toolkit, Jotai, MobX, React Context
- **Keputusan**: **Zustand 5.0**, split into **9 domain stores**
- **Alasan**: Minimal boilerplate, TypeScript-friendly, no providers needed. 9 stores (services, projects, ports, logs, system, database, mutagen, deploy, confirm) memberikan separation of concerns tanpa overhead Redux middleware.

### ADR-4: Tailwind v4 vs CSS-in-JS

- **Konteks**: Styling strategy untuk desktop app
- **Alternatif**: Styled Components, CSS Modules, Vanilla Extract
- **Keputusan**: **Tailwind CSS v4** dengan `@theme inline`
- **Alasan**: Utility-first cocok untuk desktop app, v4 runtime tokens memungkinkan dark/light mode tanpa rebuild, zero-runtime CSS (performa), design system terdefinisi via `@layer components`.

### ADR-5: AES-GCM Vault vs System Keychain

- **Konteks**: Menyimpan API keys untuk AI providers
- **Alternatif**: macOS Keychain, file plaintext, .env
- **Keputusan**: **AES-GCM + Argon2** encrypted vault (`src-tauri/src/commands/vault.rs`)
- **Alasan**: Self-contained (tidak depend pada OS keychain), password-protected dengan key derivation, portabel antar platform. Keychain bagus tapi macOS-only — tidak untuk cross-platform.

### ADR-6: VS Code Extension vs Standalone UI

- **Konteks**: Interface untuk memilih dan launch opencode profile
- **Alternatif**: Hanya di Devstack desktop, CLI tool, web app
- **Keputusan**: **VS Code Extension** sebagai companion Devstack
- **Alasan**: Developer sudah di VS Code, Webview sidebar + status bar = low-friction. Bisa launch langsung dari editor. Dipublish ke VS Code Marketplace + Open VSX.

### ADR-7: Monorepo vs Multi-Repo

- **Konteks**: Devstack (desktop app) + vscode-extension + homebrew-tap
- **Alternatif**: Repo terpisah per produk
- **Keputusan**: **Single monorepo** di `harasya/devstack`
- **Alasan**: Shared types dan logic, satu CI/CD pipeline, versioning terkoordinasi. Extension publish dari monorepo yang sama.

---

## AI Profiles (VS Code Extension)

### Overview

Extension companion untuk Devstack yang memungkinkan developer membuat, mengelola, dan menjalankan profile opencode langsung dari VS Code. Bukan bagian dari Devstack desktop app — tapi sibling product di monorepo yang sama.

### Architecture

```
┌─────────────────────────────────────────────────────┐
│               VS Code Extension                      │
│  ┌─────────────┐  ┌────────────────────────────┐    │
│  │  Activity    │  │     Sidebar Webview        │    │
│  │  Bar Icon    │  │  ┌───────────────────┐    │    │
│  │             │  │  │ Profile List       │    │    │
│  └─────────────┘  │  │ ┌───────────────┐ │    │    │
│                    │  │ │ Launch / Edit │ │    │    │
│  ┌─────────────┐  │  │ └───────────────┘ │    │    │
│  │  Status Bar  │  │  └───────────────────┘    │    │
│  │  Indicator   │  │                            │    │
│  └─────────────┘  │  Commands:                  │    │
│                    │  - Quick Pick (Cmd+Shift+P) │    │
│  ┌─────────────┐  │  - Config Editor (webview)  │    │
│  │  Storage    │  │  - Import scan              │    │
│  │  JSON File  │  │                            │    │
│  └─────────────┘  └────────────────────────────┘    │
└─────────────────────────────────────────────────────┘
```

### Module Map

| Module | File | Responsibility |
|---|---|---|
| **Entry** | `extension.ts` | Activation, command registration, lifecycle |
| **Store** | `profileStore.ts` | CRUD profiles, persist to JSON |
| **Launcher** | `terminalLauncher.ts` | Spawn terminal with opencode CLI, inject RTK compaction & Caveman instruction |
| **Webview UI** | `sidebarWebview.ts`, `webview.ts` | Sidebar webview rendering with RTK/Caveman/Fallback details |
| **Config Import** | `importManager.ts` | Scan opencode.jsonc + auth.json |
| **Model Fetch** | `modelFetcher.ts` | Fetch models from provider APIs |
| **Model List** | `modelsService.ts` | Parse `opencode models list` output |
| **Pricing** | `pricing.ts` | Model pricing lookup table |
| **Health Check** | `healthCheck.ts` | Pre-launch provider API verification + fallback resolution |
| **Config Gen** | `configGenerator.ts` | Generate opencode config from profile |
| **Status Bar** | `statusBar.ts` | Show active profile in status bar |
| **Types** | `types.ts` | Profile, Model interfaces (Caveman, RTK, Fallback, Quota fields) |
| **Utils** | `utils.ts` | UUID generation |

### Data Flow

```
Extension activate
    ↓
ProfileStore.load() → read JSON from ~/.ai-profiles/profiles.json
    ↓
SidebarWebview: render profile list with search, model pricing, details
    ↓
User launches profile:
   1. Health check (if fallback chain configured)
      - Ping provider API to verify key
      - If primary fails → auto-select first healthy fallback
   2. promptModelAndLaunch() → show model picker with pricing info
   3. terminalLauncher.launchInTerminal()
      - Write run config with compaction (RTK) + instruction (Caveman)
      - Copy opencode.jsonc to workDir
      - Spawn terminal with env vars: PROVIDER, API_KEY, MODEL
   4. opencode CLI picks up the local config and starts
    ↓
store.markUsed() + webview refresh
```

### Publisher: harasya

| Marketplace | URL | Status |
|---|---|---|
| VS Code Marketplace | https://marketplace.visualstudio.com/items?itemName=harasya.ai-profiles | Live v1.0.48 |
| Open VSX | https://open-vsx.org/extension/harasya/ai-profiles | Live v1.0.48 |

---

## Infrastruktur & Deployment

- **Hosting**: Desktop app — distributed via Homebrew (macOS/Linux) & Winget (Windows)
- **VS Code Extension**: Published via `vsce` (VS Code Marketplace) + `ovsx` (Open VSX)
- **Scaling**: Single-machine local dev — tidak butuh horizontal scaling
- **CI/CD**: GitHub Actions (`.github/workflows/ci.yml`, `release.yml`)
- **Environments**: N/A (desktop app, no server environments)
- **Auto-update**: Tauri Updater Plugin → GitHub Releases → `update.json`

### File Locations (macOS)

| Data | Path |
|---|---|
| App Config | `~/Library/Application Support/devstack/config.json` |
| Projects | `~/Devstack/projects/` |
| Logs | `~/Library/Logs/devstack/` |
| Certificates | `~/Library/Application Support/devstack/certs/` |
| Deployments | `~/Library/Application Support/devstack/deployments.json` |
| Extension Profiles | VS Code globalState |

### Build Artifacts

| Artifact | Path | Size |
|---|---|---|
| Binary | `src-tauri/target/release/devstack` | ~16 MB |
| DMG (macOS) | `src-tauri/target/release/bundle/dmg/` | ~5.3 MB |
| App Bundle | `src-tauri/target/release/bundle/macos/Devstack.app` | ~20 MB |
| VSIX | `vscode-extension/ai-profiles-*.vsix` | ~35 KB |

---

## External Dependencies

| Service | Purpose | Fallback |
|---|---|---|
| **Podman** | Container runtime (required) | N/A (core dependency) |
| **dnsmasq** | `.test` domain resolution | Manual `/etc/hosts` |
| **mkcert** | Local HTTPS certificates | Self-signed cert |
| **Mutagen** | High-perf file sync (Pro) | Docker volumes |
| **LemonSqueezy** | License key validation | N/A (Pro features disabled) |
| **GitHub Releases** | Auto-update source | Manual download |
| **GitHub API** | Template scaffold, import | Manual git clone |
| **Open VSX / VS Code Marketplace** | Extension distribution | Manual `.vsix` install |
| **Provider APIs** (OpenAI, Anthropic, DeepSeek, etc.) | Model listing via extension | Manual model ID input |
| **opencode CLI** | Model list, config parsing | N/A (required for extension) |

---

## Infrastruktur & CI/CD

```
GitHub (harasya/devstack)
    │
    ├── main branch → CI (build.yml)
    │   ├── TypeScript typecheck (tsc --noEmit)
    │   ├── Rust build (cargo build)
    │   ├── Playwright E2E tests
    │   └── VSIX package (dry run)
    │
    └── tag v* → Release (release.yml)
        ├── Build DMG (macOS)
        ├── Build AppImage (Linux)
        ├── Generate update.json
        ├── Publish to GitHub Releases
        ├── Update Homebrew formula
        └── Publish VSIX (VS Code Marketplace + Open VSX)
```
