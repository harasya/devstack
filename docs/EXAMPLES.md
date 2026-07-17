# Examples

## Laravel Project

### Dari Git

```bash
# Via CLI
devstack project add https://github.com/user/laravel-app.git

# Atau via Web UI
# Add Project → Git URL → paste → Add
```

**Auto-detection & setup:**
```
✔ Cloning laravel-app.git
✔ Detected: Laravel 11
✔ PHP 8.3 selected
✔ Database 'laravel_app' created (MySQL:3307)
✔ .env → DB_HOST=mysql, DB_PORT=3306
✔ composer install (completed)
✔ php artisan key:generate
✔ npm install && npm run build
✔ Project ready at: http://laravel-app.test
```

### Dari Folder Lokal

```bash
devstack project add ~/Projects/laravel-app
```

**Manual setup (jika auto-detect gagal):**
```bash
# Buka terminal di app
cd ~/Devstack/projects/laravel-app
cp .env.example .env
composer install
php artisan key:generate
```

### Run Artisan Commands

Via app (Quick Actions):
```
[my-laravel-app ▼]
├── Run artisan
│   ├── migrate
│   ├── make:model Post -m
│   ├── cache:clear
│   └── Custom...
```

Atau via CLI:
```bash
devstack project exec my-laravel-app "php artisan migrate"
```

---

## WordPress

```bash
# Download WordPress
devstack project add ~/Projects/wordpress-site

# Auto-detect: WordPress detected
# Database 'wordpress_site' created (MariaDB:3308)
# wp-config.php updated

# Buka browser → http://wordpress-site.test
# → Install wizard WordPress langsung jalan
```

---

## Node.js / Next.js

```bash
devstack project add ~/Projects/next-blog

# Auto-detect: Next.js detected
# Node.js 20 configured
# npm install completed
# npm run build completed
# → http://next-blog.test (Nginx proxy ke port 3000)
```

---

## Tanpa DNS (.test domain)

Jika `devstack dns setup` belum dijalankan:

### Via /etc/hosts

```bash
echo "127.0.0.1 laravel-app.test" | sudo tee -a /etc/hosts
echo "127.0.0.1 nuxt-blog.test" | sudo tee -a /etc/hosts
```

### Via port langsung

```
http://localhost:8080   → Apache default
http://localhost:8081   → Nginx
http://localhost:8080/project-a   → Project specific
```

---

## Multiple PHP Versions

### Per Project

Di UI:

```
Edit Project → my-legacy-app
  PHP version: [8.1 ▼]
```

Di CLI:

```bash
devstack project add ~/Projects/legacy-app --php 8.1
devstack project set-php my-legacy-app 8.1
```

### Architecture

```
php-8.1 → PHP-FPM :9001 → Apache/Nginx proxy
php-8.2 → PHP-FPM :9002
php-8.3 → PHP-FPM :9003
```

---

## Custom PHP Extensions

Di UI:

```
Edit Project → Extensions
☑ gd  ☑ pdo_mysql  ☐ imagick  ☑ mbstring
☑ xml  ☐ redis  ☐ sockets  ☐ gmp

[Build Custom Image] → ~30s, one-time
```

Build sekali, reuse untuk project lain dengan extension yang sama.

---

## Multiple Projects Running

2 project jalan bersamaan:

```
┌──────────────────────────────────────────────┐
│ my-laravel-app                     ● Running │
│ Apache : PHP 8.2 : MySQL : Redis             │
│ 📥 GET /    200 :120ms                       │
│ 📥 GET /login 200 :45ms                      │
├──────────────────────────────────────────────┤
│ nuxt-blog                          ● Running │
│ Nginx : Node.js 20 : MongoDB                 │
│ 📥 GET /api/users 200 :32ms                  │
│ 📥 POST /api/data 201 :15ms                  │
└──────────────────────────────────────────────┘
```

Log filter bisa pilih:
- `All Services` — campur, tag `[project]`
- `Project: my-laravel-app` — hanya project A
- `Service: Apache` — semua project, service Apache

### Deploy to VPS

```bash
# Via UI:
# 1. Buka Deploy page (Cmd+4)
# 2. Isi VPS config (host, user, SSH key, remote dir)
# 3. Klik "Test Connection"
# 4. Pilih project → klik "Deploy"

# What happens:
ssh -i ~/.ssh/id_rsa root@your-server.com mkdir -p /opt/devstack/my-app
rsync -avz --exclude .git --exclude node_modules ~/Devstack/projects/my-app/ root@your-server.com:/opt/devstack/my-app/
ssh root@your-server.com "cd /opt/devstack/my-app && docker-compose up -d --build"
```

### Database Management

```
DatabasePage (Cmd+3):
├── MySQL :3307 ●
│   ├── my_laravel_app (8 tables, 12 MB)
│   ├── my_wordpress  (12 tables, 24 MB)
│   └── + New Database
│
├── Query Runner
│   └── SELECT * FROM users WHERE id = 1
│   └── Results table with columns + rows
│
└── Drop database (with confirmation)
```

### Project Templates

```
AddProjectModal:
├── Local folder   (existing project)
├── Git URL        (clone from remote)
└── Template       (scaffold new project)
    ├── ⚡ Laravel    (PHP 8.2 · MySQL · Redis)
    ├── 🔵 WordPress (PHP 8.2 · MySQL · Apache)
    └── ▲ Next.js    (Node.js 20 · MongoDB · Nginx)
```

### PHP Extensions (Pro)

```
Settings → PHP Extensions:
├── Load available extensions (30+)
├── Toggle on/off per extension
│   ├── ✅ redis      (built-in)
│   ├── ✅ imagick    [EXT]
│   ├── ❌ xdebug     [EXT]
│   └── ❌ memcached  [EXT]
└── "Apply Changes" rebuilds PHP container
```
