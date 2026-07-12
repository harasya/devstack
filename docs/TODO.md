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

## 📋 Backlog (v2)

### Features
- [ ] Project templates (Laravel, WordPress, Next.js, Nuxt)
- [ ] HTTPS via mkcert
- [ ] Mutagen sync (file performance for large projects)
- [ ] Database management UI (create/delete DB, browse tables)
- [ ] One-command deploy ke VPS
- [ ] Realtime log streaming per project (via Tauri events)
- [ ] Team sharing (export project config)
- [ ] Dark/light mode toggle (currently follows system)

### Testing & Release
- [ ] Test on macOS (Intel + ARM)
- [ ] Test on Linux (Ubuntu 22.04+)
- [ ] Test on Windows (WSL2)
- [ ] Performance testing (10+ containers)
- [ ] Release v1.0.0

### Polish
- [ ] Window state persistence (size, position)
- [ ] Keyboard shortcuts (Cmd+R start, Cmd+T stop)
- [ ] Drag & drop folder to add project
- [ ] Auto-updater (Tauri updater + GitHub releases)
- [ ] Resource monitor charts (Recharts)
- [ ] Multi-tab terminal panel (Pro)
- [ ] Custom PHP extension builder UI (Pro)
