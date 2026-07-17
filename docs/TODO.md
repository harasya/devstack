# Devstack — TODO List

## ✅ Completed

### Fase 1 — Core (docs + scaffold)
- [x] Project scaffold (Tauri + React + Tailwind + Vite)
- [x] Rust backend: commands (7 modules), services (4), models (3)
- [x] React frontend: all pages (Dashboard, Projects, Settings, Logs)
- [x] Bash scripts (doctor, install, compose)
- [x] LICENSE file (Proprietary)
- [x] All 9 docs (PLAN, ARCHITECTURE, UI, INSTALL, USAGE, EXAMPLES, MONETIZATION, TODO, API)
- [x] Git initialized with initial commit

### Fase 2 — Desktop App
- [x] macOS .icns + Windows .ico icons (16px → 1024px)
- [x] System tray icon + menu bar (Open / Start / Stop / Quit)
- [x] macOS native notifications (osascript)
- [x] GitHub Actions CI (macOS ARM+Intel, Linux, Windows)
- [x] Homebrew cask formula (.homebrew-tap/devstack.rb)

### Fase 3 — Polish
- [x] Toast notification system (success, error, warning, info)
- [x] Auto-dismiss toasts after 4s (8s for errors)
- [x] VM health check polling every 10s
- [x] Loading spinners for async operations
- [x] Image pull progress component
- [x] Error handling: all service actions wrapped in try/catch
- [x] Confirm dialogs: Stop/Restart/Delete with "Don't show again" option
- [x] Empty states: Dashboard (no services), Projects (no projects), Logs (no logs)
- [x] VM status in sidebar (running/stopped, RAM used/total)

### Fase 4 — v2 Features
- [x] Dark/light mode toggle (manual Light/Dark/System)
- [x] Keyboard shortcuts (Cmd+1-6 nav, Cmd+, Settings, Cmd+J terminal)
- [x] Database management UI (servers, databases, query runner)
- [x] Project templates (Laravel, WordPress, Next.js)
- [x] HTTPS via mkcert (per-project toggle)
- [x] Mutagen sync (high-perf file sync for large projects)
- [x] One-command deploy ke VPS (SSH + rsync + docker-compose)
- [x] Realtime log streaming (Tauri events, pause/resume, auto-scroll)
- [x] Team sharing (export/import project config, clipboard share)
- [x] Window state persistence (size, position, last page)
- [x] Drag & drop folder to add project
- [x] Auto-updater (Tauri updater plugin + GitHub Releases)
- [x] Resource monitor charts (Recharts: CPU, RAM, Disk)
- [x] Multi-tab terminal panel (Pro)
- [x] Custom PHP extension builder UI (Pro)

## 📋 Backlog (v3)

### Features
- [ ] Performance testing (10+ containers)
- [ ] Cross-platform testing workflow
- [ ] App Store / notarization (macOS)
- [ ] Team collaboration (shared projects via API)
- [ ] Plugin system (community extensions)
- [ ] VSCode extension integration
