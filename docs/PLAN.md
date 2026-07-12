# Devstack — Rencana Lengkap

## Overview

Devstack adalah desktop app untuk manage local web development environment menggunakan Podman.
Alternatif modern XAMPP/MAMP dengan antarmuka desktop native.

## Tech Stack

| Layer | Tech |
|---|---|
| Desktop Framework | Tauri v2 |
| Frontend | React + TypeScript + Tailwind CSS |
| Icons | Lucide React |
| Charts | Recharts (resource monitor) |
| Terminal | xterm.js + @xterm/addon-fit (v2) |
| Backend (Rust) | axum, tokio-tungstenite, serde_json, tauri-plugin-shell |
| Build Tool | Vite |
| Container Runtime | Podman |
| Distribution | Brew cask (macOS/Linux), Winget (Windows) |

## Fitur

### Core Services
- **Web Server**: Apache + Nginx (bisa pilih atau keduanya)
- **PHP**: Multi-version (8.1, 8.2, 8.3) via PHP-FPM
- **Database**: MySQL, MariaDB, MongoDB, Redis
- **Tools**: phpMyAdmin, Adminer, Mailpit (email catching)
- **Reverse Proxy**: Traefik atau Caddy (bisa switch)

### Feature List

| Fitur | Free | Pro ($29) |
|---|---|---|
| Project | 1 project | Unlimited |
| Web Server | Pilih 1 (Apache/Nginx) | Keduanya + switch |
| Database | 1 (MySQL/MariaDB) | All + NoSQL |
| Git integration | Manual clone | Auto clone + setup |
| Custom PHP extensions | ❌ | ✅ |
| Terminal panel | ❌ | ✅ |
| phpMyAdmin/Mailpit | ✅ | ✅ |
| Multi PHP version | ❌ | ✅ |
| Priority support | ❌ | ✅ |

## Fase Implementasi

### Fase 1 — Core CLI + Web UI
- Rust backend: HTTP server + Podman wrapper
- React frontend: Dashboard, Projects, Settings, Logs
- Bash scripts: doctor, install, compose generator
- Komunikasi: CLI ↔ Web UI via localhost API

### Fase 2 — Desktop App (Tauri)
- Native window (React + Tailwind)
- Embedded terminal (xterm.js)
- System tray, notifications
- Auto-update via Tauri updater

### Fase 3 — Advanced
- Project templates (Laravel, WordPress, Node.js)
- One-command deploy ke VPS
- Database management via UI
- Realtime logs streaming

## Monetisasi

- **Model**: Open Core — Free + Pro ($29 one-time)
- **License**: Proprietary / Source-available (PolyForm Shield)
- **Payment**: LemonSqueezy
- **License key**: Verifikasi via CLI/settings
- **Trial**: 14 hari full features

## Distribution

| Platform | Method | Signing | Biaya |
|---|---|---|---|
| macOS | `brew install --cask devstack` | Tidak (via xattr postflight otomatis) | $0 |
| Linux | `brew install --cask devstack` (Linuxbrew) | Tidak | $0 |
| Windows | `winget install devstack` | Tidak | $0 |

## Struktur Direktori

```
~/Devstack/
├── docs/                    # Dokumentasi
├── scripts/                 # Bash helper scripts
│   ├── doctor.sh
│   ├── install.sh
│   ├── compose.sh
│   └── podman.sh
├── src/                     # Frontend (React)
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   ├── lib/
│   └── styles/
├── src-tauri/               # Backend (Rust)
│   ├── src/
│   │   ├── main.rs
│   │   ├── commands/
│   │   ├── services/
│   │   └── models/
│   ├── Cargo.toml
│   └── tauri.conf.json
├── package.json
├── vite.config.ts
└── README.md
```

## Estimasi Timeline

| Fase | Estimasi | Output |
|---|---|---|
| 1. Core CLI + Web UI | 5-7 hari | App bisa digunakan via browser |
| 2. Desktop App (Tauri) | 5-7 hari | Native app siap distribusi |
| 3. Polish & testing | 3-5 hari | Error handling, edge cases |
| **Total** | **~14-19 hari** | |
