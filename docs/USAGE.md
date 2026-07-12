# Usage

## Quick Start

```bash
# Setup (first time only)
devstack install

# Start web UI
devstack serve
# → Buka http://localhost:9876

# Or use CLI directly
devstack start
devstack status
```

## CLI Commands

### Global Controls

```bash
devstack start              # Start all services
devstack stop               # Stop all services
devstack restart            # Restart all services
devstack status             # Status semua service
devstack serve              # Start web UI di :9876
```

### Project Management

```bash
devstack project add ~/Projects/my-app     # Tambah project lokal
devstack project add https://github.com/... # Clone dari git + setup
devstack project remove my-app             # Hapus project
devstack project list                      # List semua project
devstack project start my-app              # Start 1 project
devstack project stop my-app               # Stop 1 project
```

### Port Management

```bash
devstack port list          # Lihat semua port
devstack port set mysql 3307    # Ganti port
devstack port reset         # Reset ke default
devstack port check         # Scan port conflict
devstack port auto-fix      # Assign port kosong otomatis
```

### DNS

```bash
devstack dns setup          # Setup dnsmasq untuk *.test
devstack dns status         # Cek status DNS
devstack dns remove         # Balikin ke semula
devstack dns test           # Test resolve domain
```

### System

```bash
devstack install            # Full setup wizard (silent)
devstack doctor             # System check
devstack doctor --fix       # System check + auto-fix
devstack update             # Update ke versi terbaru
devstack uninstall          # Hapus Devstack
devstack license set KEY    # Aktivasi license pro
devstack license status     # Cek status license
```

### Profiles

```bash
devstack profile list       # Lihat semua profile
devstack profile set minimal    # Set profile (minimal/web/full/db)
devstack start --profile minimal # Start dengan profile tertentu
```

## Per Environment

### macOS

**Optimal.** Semua fitur berjalan native.

```bash
# Setup DNS untuk .test domain
devstack dns setup   # otomatis via dnsmasq

# Podman machine otomatis di-start
devstack start       # VM start jika perlu
```

**.test domain** langsung jalan di browser:
```
http://my-project.test
http://apache.test
http://pma.test
```

### Linux

**Podman native (no VM).** Performa lebih cepat.

```bash
# DNS via dnsmasq
sudo apt install dnsmasq
devstack dns setup

# Atau tanpa DNS — akses via port
http://localhost:8080
```

### Windows

**Via WSL2.** Podman jalan di dalam WSL2.

```bash
# Devstack auto-detect WSL2
devstack serve

# Akses via browser Windows
http://localhost:9876

# Project files di Windows filesystem
# WSL2 mount otomatis di /mnt/c/
```

**.test domain tidak support native di Windows.**
Gunakan /etc/hosts atau akses via port.

## Service Endpoints

| Service | URL (dengan DNS) | Port |
|---|---|---|
| Apache (default) | http://apache.test | 8080 |
| Nginx | http://nginx.test | 8081 |
| phpMyAdmin | http://pma.test | 8082 |
| Adminer | http://adminer.test | 8083 |
| Mailpit UI | http://mail.test | 8025 |
| MySQL | localhost:3307 | 3307 |
| MariaDB | localhost:3308 | 3308 |
| MongoDB | localhost:27018 | 27018 |
| Redis | localhost:6380 | 6380 |
