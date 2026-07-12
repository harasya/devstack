# Devstack — TODO List

## Fase 1 — Core CLI + Web UI (5-7 hari)

### 1.1 Rust Backend
- [ ] `main.rs` — Entry point Tauri
- [ ] `commands/podman.rs` — start, stop, restart, status, stats
- [ ] `commands/project.rs` — add, remove, list, detect, setup
- [ ] `commands/port.rs` — check, assign, list, auto-fix
- [ ] `commands/dns.rs` — setup, teardown, status
- [ ] `commands/install.rs` — doctor, install, uninstall
- [ ] `commands/license.rs` — validate, status
- [ ] `services/podman.rs` — podman machine management
- [ ] `services/compose.rs` — generate docker-compose.yml
- [ ] `services/dnsmasq.rs` — DNS config management
- [ ] `services/installer.rs` — dependency installation
- [ ] `models/config.rs` — devstack.conf struct
- [ ] `models/project.rs` — Project struct
- [ ] `models/service.rs` — ServiceState, ContainerStats
- [ ] `events.rs` — Tauri event definitions

### 1.2 React Frontend
- [ ] Project scaffold (Vite + React + Tailwind)
- [ ] Layout — Sidebar, TopBar, MainContent
- [ ] Dashboard — ServiceGrid, ServiceCard, QuickActions, MiniLog
- [ ] Projects — ProjectCard, AddProjectModal
- [ ] Settings — General, Ports, Proxy, PHP, DNS, Resources, License, Advanced
- [ ] Logs — LogViewer, LogFilter, LogDetail
- [ ] ConfirmDialog (reusable)
- [ ] Zustand store untuk state management
- [ ] Dark/light mode (ikuti sistem)

### 1.3 Bash Scripts
- [ ] `scripts/doctor.sh` — system scan
- [ ] `scripts/install.sh` — silent install wizard
- [ ] `scripts/compose.sh` — generate docker-compose.yml
- [ ] `scripts/podman.sh` — podman machine helpers

### 1.4 Docker Compose
- [ ] docker-compose.yml template (Traefik/Caddy, Apache, Nginx, PHP 8.1/8.2/8.3, MySQL, MariaDB, MongoDB, Redis, phpMyAdmin, Adminer, Mailpit)
- [ ] PHP Dockerfile builder (custom extensions)
- [ ] Network config (internal service discovery)

## Fase 2 — Desktop App (Tauri) (5-7 hari)

- [ ] Tauri v2 integration
- [ ] Native window config
- [ ] System tray icon
- [ ] macOS menu bar
- [ ] Auto-update via Tauri updater
- [ ] xterm.js terminal panel (Pro feature)
- [ ] Resource monitor charts (Recharts)
- [ ] Notifications (macOS native)
- [ ] Keyboard shortcuts
- [ ] Brew formula (cask)
- [ ] GitHub Actions CI (build for macOS/Linux/Windows)

## Fase 3 — Polish & Testing (3-5 hari)

- [ ] Error handling (container crash, VM crash, port conflict)
- [ ] Loading states & spinners
- [ ] Image pull progress bar
- [ ] Recovery (restart policy + VM health check)
- [ ] Performance optimization
- [ ] Testing on macOS (Intel + ARM)
- [ ] Testing on Linux (Ubuntu)
- [ ] Testing on Windows (WSL2)
- [ ] Documentation final review
- [ ] Release v1.0.0

## Backlog (v2)

- [ ] Project templates (Laravel, WordPress, Next.js, Nuxt)
- [ ] HTTPS via mkcert
- [ ] Mutagen sync (file performance)
- [ ] Database management UI (create/delete DB, browse tables)
- [ ] One-command deploy ke VPS
- [ ] Realtime log streaming per project
- [ ] Team sharing (export project config)
