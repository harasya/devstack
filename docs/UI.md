# UI Mockup

## Global Layout

```
┌─────────────────────────────────────────────────────┐
│  Devstack                                    — ☐ ✕ │
├──────────────────┬──────────────────────────────────┤
│  ● Dashboard     │                                  │
│  ■ Projects      │        MAIN CONTENT              │
│  ⚙ Settings      │                                  │
│  📋 Logs         │                                  │
│                  │                                  │
│  ─────────────── │                                  │
│                  │                                  │
│  [▶ Start All]   │                                  │
│  [■ Stop All]    │                                  │
│  [⟳ Restart]     │                                  │
│                  │                                  │
│  ● VM Running    │                                  │
│  RAM 2.1/4GB     │                                  │
├──────────────────┴──────────────────────────────────┤
│ [my-laravel-app]  [nuxt-blog]  [+ tab]   ☐ ☐ ✕     │
│ ~/Devstack/projects/laravel-app                     │
│ $ _                                                 │
└─────────────────────────────────────────────────────┘
```

## Screen 1: Dashboard

```
┌──────────────────────────────────────────────────────┐
│  Dashboard                                            │
├──────────────────────────────────────────────────────┤
│  ● All systems running  |  4 projects  |  VM 2.1/4GB │
│                                                        │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │ Apache   │ │ Nginx    │ │ MySQL    │ │ MariaDB  │ │
│  │ ● 8080   │ │ ○ 8081   │ │ ● 3307   │ │ ○ 3308   │ │
│  │ CPU 2.1% │ │          │ │ CPU 0.8% │ │          │ │
│  │ RAM 45MB │ │          │ │ RAM 256MB│ │          │ │
│  │ [▶][■][⟳]│ │ [▶][■][⟳]│ │ [▶][■][⟳]│ │ [▶][■][⟳]│ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │ MongoDB  │ │ Redis    │ │ Mailpit  │ │ phpMyAdm │ │
│  │ ● 27018  │ │ ● 6380   │ │ ○ 8025   │ │ ● 8082   │ │
│  │ CPU 0.3% │ │ CPU 0.1% │ │          │ │          │ │
│  │ RAM 89MB │ │ RAM 3MB  │ │          │ │          │ │
│  │ [▶][■][⟳]│ │ [▶][■][⟳]│ │ [▶][■][⟳]│ │ [▶][■][⟳]│ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
│                                                        │
│  ● Quick Actions                                       │
│  [Open phpMyAdmin] [Open Mailpit] [Open Project ▼]    │
│                                                        │
│  ▼ Recent Logs                                         │
│  [18:32:01] ✅ Apache started on port 8080             │
│  [18:32:01] ✅ MySQL started on port 3307              │
│  [18:32:10] 📥 GET / → laravel.test :200               │
└──────────────────────────────────────────────────────┘
```

## Screen 2: Projects

```
┌──────────────────────────────────────────────────────┐
│  Projects                           [+ Add Project]  │
├──────────────────────────────────────────────────────┤
│                                                        │
│  ┌──────────────────────────────────────────────────┐ │
│  │ my-laravel-app                         ● Running │ │
│  │ 📁 ~/Devstack/projects/laravel-app              │ │
│  │ Apache : PHP 8.2 : MySQL : Redis                 │ │
│  │ 🌐 my-laravel-app.test                           │ │
│  │ [▶][■][⟳]  [Open] [⚙ Edit] [✕ Remove]           │ │
│  └──────────────────────────────────────────────────┘ │
│  ┌──────────────────────────────────────────────────┐ │
│  │ nuxt-blog                               ○ Stopped│ │
│  │ 📁 ~/Devstack/projects/nuxt-blog                │ │
│  │ Nginx : Node.js 20 : MongoDB                      │ │
│  │ 🌐 nuxt-blog.test                                 │ │
│  │ [▶][■][⟳]  [Open] [⚙ Edit] [✕ Remove]           │ │
│  └──────────────────────────────────────────────────┘ │
│  ┌──────────────────────────────────────────────────┐ │
│  │ wordpress-site                          ● Running │ │
│  │ 📁 ~/Devstack/projects/wordpress                │ │
│  │ Apache : PHP 8.1 : MariaDB                        │ │
│  │ 🌐 wordpress-site.test                            │ │
│  │ [▶][■][⟳]  [Open] [⚙ Edit] [✕ Remove]           │ │
│  └──────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

## Screen 3: Settings

```
┌──────────────────────────────────────────────────────┐
│  Settings                                             │
├──────────────────────────────────────────────────────┤
│                                                        │
│  ▼ General                                             │
│    Projects dir:  ~/Devstack/projects                 │
│    Default domain: .test                               │
│    Auto start services on app launch:  ● Yes  ○ No    │
│                                                        │
│  ▼ Ports                                               │
│    Service        Port     Status                      │
│    Apache       [8080]  ● Free                        │
│    Nginx        [8081]  ● Free                        │
│    MySQL        [3307]  ● Free                        │
│    MariaDB      [3308]  ● Free                        │
│    MongoDB      [27018] ● Free                        │
│    Redis        [6380]  ● Free                        │
│    phpMyAdmin   [8082]  ● Free                        │
│    Mailpit UI   [8025]  ● Free                        │
│    Mailpit SMTP [1025]  ● Free                        │
│    [Auto-fix Conflicts]                                │
│                                                        │
│  ▼ Reverse Proxy                                       │
│    ● Traefik  ○ Caddy                                  │
│                                                        │
│  ▼ PHP                                                 │
│    Default version: [8.3 ▼]                           │
│    ☑ PHP 8.1  ☑ PHP 8.2  ☑ PHP 8.3                   │
│                                                        │
│  ▼ DNS                                                 │
│    ● dnsmasq (auto *.test → 127.0.0.1)                │
│    ○ /etc/hosts (manual)                               │
│    [Test DNS] [Restart DNS]                            │
│                                                        │
│  ▼ Resources                                           │
│    VM CPU:  [4] (detected: 8 cores)                    │
│    VM RAM:  [4] GB (detected: 16GB)                   │
│    Container memory limit: [512] MB per service        │
│                                                        │
│  ▼ License                                             │
│    ● Pro — Thank you for supporting!                   │
│    License key: [**********************************]   │
│    [Deactivate]                                         │
│                                                        │
│  ▼ Advanced                                            │
│    [Uninstall Devstack]                                 │
└──────────────────────────────────────────────────────┘
```

## Screen 4: Logs

```
┌──────────────────────────────────────────────────────┐
│  Logs                          Filter: [All ▼] [Search] │
├──────────────────────────────────────────────────────┤
│                                                        │
│  [18:32:01] ✅ [System] Apache started on port 8080   │
│  [18:32:01] ✅ [System] MySQL started on port 3307    │
│  [18:32:02] ✅ [System] phpMyAdmin ready at :8082     │
│  [18:32:05] ⚠ [nuxt-blog] Nginx failed — port conflict│
│  [18:32:05] ▶ [System] Auto-fixing port...             │
│  [18:32:06] ✅ [nuxt-blog] Nginx started on port 8083 │
│  [18:32:10] 📥 [laravel] GET / → 200 :120ms           │
│  [18:32:11] 📥 [laravel] GET /login → 200 :45ms       │
│  [18:32:12] 📥 [nuxt-blog] POST /api → 404 :32ms      │
│  [18:32:15] 🗄 [laravel] MySQL query: SELECT * FROM    │
│  [18:32:20] ⚠ [laravel] PHP Warning: Undefined var    │
│                                                        │
│  [───────────────────────────────────────────────]     │
│  ● Live  [Pause] [Clear]                               │
└──────────────────────────────────────────────────────┘
```

## Add Project Modal

```
┌──────────────────────────────────────────────┐
│  Add Project                                  │
├──────────────────────────────────────────────┤
│                                               │
│  ○ Local folder    ● Git URL                  │
│                                               │
│  Git URL: [https://github.com/user/repo.git] │
│  Branch:   [main ▼]                           │
│  Clone into: ~/Devstack/projects/[auto-fill ▼]│
│                                               │
│  ───────────────── OR ───────────────────    │
│                                               │
│  Local folder: [~/Projects/my-app]            │
│               [Browse...]                     │
│                                               │
│  Project name: [my-app] (auto from folder)   │
│                                               │
│  Web server:  ● Apache  ○ Nginx               │
│  PHP version: [8.3 ▼]                         │
│                                               │
│  Database (auto-create):                      │
│  ☑ MySQL  ☐ MariaDB  ☐ MongoDB  ☐ Redis      │
│                                               │
│  [Cancel]              [Add Project]          │
└──────────────────────────────────────────────┘
```

## Confirm Dialog

```
┌──────────────────────────────────────┐
│  Stop All Services?                   │
│                                       │
│  ⚠ This will stop:                    │
│  ☑ Apache (running)                   │
│  ☑ MySQL (running)                    │
│  ☐ Nginx (stopped)                    │
│  ☑ Redis (running)                    │
│                                       │
│  ☐ Don't show this again              │
│                                       │
│  [Cancel]   [Stop All]                │
└──────────────────────────────────────┘
```

## Color Scheme

| Element | Light | Dark |
|---|---|---|
| Background | White | Gray 900 |
| Sidebar | Gray 50 | Gray 800 |
| Service ON | Green 500 | Green 400 |
| Service OFF | Gray 300 | Gray 600 |
| Error | Red 500 | Red 400 |
| Warning | Amber 500 | Amber 400 |

Mengikuti mode sistem macOS (light/dark otomatis).
