use crate::models::project::{Project, ProjectStatus};
use crate::services::proxy;
use std::io::{BufRead, BufReader};
use std::path::PathBuf;
use std::process::{Command, Stdio};
use tauri::{AppHandle, Emitter};

// ── Persistence ──────────────────────────────────────────────────────────────

pub fn projects_file() -> Result<PathBuf, String> {
    let home = dirs::home_dir().ok_or("Could not determine home directory")?;
    let dir = home.join("Library/Application Support/devstack");
    std::fs::create_dir_all(&dir).map_err(|e| format!("Failed to create app dir: {}", e))?;
    Ok(dir.join("projects.json"))
}

pub fn load_projects() -> Vec<Project> {
    let path = match projects_file() {
        Ok(p) => p,
        Err(_) => return vec![],
    };
    match std::fs::read_to_string(&path) {
        Ok(content) => serde_json::from_str(&content).unwrap_or_default(),
        Err(_) => vec![],
    }
}

pub fn save_projects(projects: &[Project]) -> Result<(), String> {
    let path = projects_file()?;
    let json =
        serde_json::to_string_pretty(projects).map_err(|e| format!("Failed to serialize projects: {}", e))?;
    std::fs::write(&path, json).map_err(|e| format!("Failed to save projects: {}", e))?;
    Ok(())
}

// ── Detection helpers ────────────────────────────────────────────────────────

pub fn detect_package_manager(path: &str) -> String {
    if std::path::Path::new(&format!("{}/pnpm-lock.yaml", path)).exists() {
        "pnpm".to_string()
    } else if std::path::Path::new(&format!("{}/yarn.lock", path)).exists() {
        "yarn".to_string()
    } else {
        "npm".to_string()
    }
}

pub fn detect_project_type(path: &str) -> &str {
    let framework_checks = [
        ("artisan", "laravel"),
        ("wp-config.php", "wordpress"),
        ("nuxt.config.ts", "nuxt"),
        ("nuxt.config.js", "nuxt"),
        ("nuxt.config.mjs", "nuxt"),
        ("next.config.js", "nextjs"),
        ("next.config.mjs", "nextjs"),
        ("next.config.ts", "nextjs"),
        ("vite.config.ts", "vite"),
        ("vite.config.js", "vite"),
        ("svelte.config.js", "sveltekit"),
        ("remix.config.js", "remix"),
        ("angular.json", "angular"),
        ("go.mod", "go"),
        ("manage.py", "django"),
    ];

    for (file, ptype) in &framework_checks {
        let full_path = format!("{}/{}", path, file);
        if std::path::Path::new(&full_path).exists() {
            return ptype;
        }
    }

    if std::path::Path::new(&format!("{}/package.json", path)).exists() {
        return "node";
    }

    "static"
}

pub fn detect_type(project: &Project) -> String {
    detect_project_type(&project.path).to_string()
}

pub fn project_port(project: &Project) -> u16 {
    let ptype = detect_project_type(&project.path);
    match ptype {
        "nuxt" => 3000,
        "nextjs" => 3000,
        "vite" => 5173,
        "sveltekit" => 5173,
        "remix" => 3000,
        "angular" => 4200,
        "node" => 3000,
        "go" => 8080,
        "django" => 8000,
        "laravel" | "wordpress" => 8080,
        _ => 8080,
    }
}

pub fn is_node_project(ptype: &str) -> bool {
    matches!(ptype, "nuxt" | "nextjs" | "vite" | "sveltekit" | "remix" | "angular" | "node")
}

pub fn setup_laravel_env(path: &str) -> Result<(), String> {
    let env_example = format!("{}/.env.example", path);
    let env_path = format!("{}/.env", path);
    if std::path::Path::new(&env_example).exists() && !std::path::Path::new(&env_path).exists() {
        std::fs::copy(&env_example, &env_path).map_err(|e| format!("Failed to copy .env: {}", e))?;
    }

    if std::path::Path::new(&env_path).exists() {
        let content = std::fs::read_to_string(&env_path).unwrap_or_default();
        let updated = content
            .replace("DB_HOST=127.0.0.1", "DB_HOST=mysql")
            .replace("DB_HOST=localhost", "DB_HOST=mysql");
        std::fs::write(&env_path, &updated).map_err(|e| format!("Failed to update .env: {}", e))?;
    }

    if std::path::Path::new(&format!("{}/composer.json", path)).exists() {
        Command::new("composer")
            .args(["install", "--no-interaction"])
            .current_dir(path)
            .output()
            .map_err(|e| format!("Composer install failed: {}", e))?;
    }

    Ok(())
}

// ── Business logic ───────────────────────────────────────────────────────────

pub fn do_start_project(
    app: &AppHandle,
    routing_table: &proxy::RoutingTable,
    project_id: &str,
) -> Result<String, String> {
    let mut projects = load_projects();
    let project = projects
        .iter_mut()
        .find(|p| p.id == project_id)
        .ok_or_else(|| format!("Project '{}' not found", project_id))?;

    let ptype = detect_type(project);
    let path = project.path.clone();
    let port = project_port(project);
    let proj_name = project.name.clone();
    let domain = project.domain.clone();
    let pkg_manager_name = if !project.package_manager.is_empty() {
        project.package_manager.clone()
    } else {
        detect_package_manager(&path)
    };
    let dev_script = project.dev_script.clone();
    let custom_dev_script = project.custom_dev_script.clone();
    let node_memory_mb = project.node_memory_mb;

    // Register proxy route
    let rewrite_host = is_node_project(&ptype);
    proxy::add_route(routing_table, &domain, port, rewrite_host);

    // Add hosts file entry
    if let Err(e) = proxy::add_hosts_entry(&domain) {
        let _ = app.emit(
            "app-log",
            serde_json::json!({
                "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                "level": "warn",
                "project": proj_name,
                "service": "dns",
                "message": format!("Could not add hosts entry for {}: {}", domain, e),
            }),
        );
    } else {
        let _ = app.emit(
            "app-log",
            serde_json::json!({
                "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                "level": "info",
                "project": proj_name,
                "service": "dns",
                "message": format!("Domain {} → 127.0.0.1:{} registered", domain, port),
            }),
        );
    }

    // Emit starting log
    let _ = app.emit(
        "app-log",
        serde_json::json!({
            "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
            "level": "info",
            "project": proj_name,
            "service": "core",
            "message": format!("Starting {} project on port {}...", ptype, port),
        }),
    );

    match ptype.as_str() {
        p if is_node_project(p) => {
            // Kill existing process on the port first
            Command::new("sh")
                .args(["-c", &format!("lsof -ti:{} | xargs kill -9 2>/dev/null", port)])
                .output()
                .ok();

            let pkg_manager = crate::services::bins::resolve(&pkg_manager_name);

            let _ = app.emit(
                "app-log",
                serde_json::json!({
                    "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                    "level": "info",
                    "project": proj_name,
                    "service": "core",
                    "message": format!("Using {} ({}) — running dev server...", pkg_manager_name, pkg_manager),
                }),
            );

            // Spawn dev server with piped output
            let app_clone = app.clone();
            let proj_name_clone = proj_name.clone();
            std::thread::spawn(move || {
                // Auto-install if node_modules is missing
                if !std::path::Path::new(&format!("{}/node_modules", path)).exists() {
                    let _ = app_clone.emit("app-log", serde_json::json!({
                        "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                        "level": "info",
                        "project": proj_name_clone,
                        "service": "core",
                        "message": format!("node_modules not found — running {} install...", pkg_manager_name),
                    }));

                    let shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/zsh".to_string());

                    if pkg_manager_name == "pnpm" {
                        let _ = Command::new(&shell)
                            .args(["-l", "-c", &format!(
                                "source \"$HOME/.zshrc\" 2>/dev/null; cd \"{}\" && {} approve-builds --all",
                                path, pkg_manager
                            )])
                            .stdout(Stdio::null())
                            .stderr(Stdio::null())
                            .output();
                    }

                    let install = Command::new(&shell)
                        .args(["-l", "-c", &format!(
                            "source \"$HOME/.zshrc\" 2>/dev/null; cd \"{}\" && {} install",
                            path, pkg_manager
                        )])
                        .stdout(Stdio::piped())
                        .stderr(Stdio::piped())
                        .spawn();

                    if let Ok(mut inst_proc) = install {
                        if let Some(stdout) = inst_proc.stdout.take() {
                            let reader = BufReader::new(stdout);
                            let app_out = app_clone.clone();
                            let name_out = proj_name_clone.clone();
                            std::thread::spawn(move || {
                                for line in reader.lines().map_while(Result::ok) {
                                    let _ = app_out.emit("app-log", serde_json::json!({
                                        "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                                        "level": "info",
                                        "project": name_out,
                                        "service": "install",
                                        "message": line,
                                    }));
                                }
                            });
                        }
                        if let Some(stderr) = inst_proc.stderr.take() {
                            let reader = BufReader::new(stderr);
                            let app_err = app_clone.clone();
                            let name_err = proj_name_clone.clone();
                            std::thread::spawn(move || {
                                for line in reader.lines().map_while(Result::ok) {
                                    let _ = app_err.emit("app-log", serde_json::json!({
                                        "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                                        "level": "warn",
                                        "project": name_err,
                                        "service": "install",
                                        "message": line,
                                    }));
                                }
                            });
                        }
                        let inst_status = inst_proc.wait();
                        match inst_status {
                            Ok(s) if s.success() => {
                                let _ = app_clone.emit("app-log", serde_json::json!({
                                    "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                                    "level": "info",
                                    "project": proj_name_clone,
                                    "service": "install",
                                    "message": format!("{} install completed", pkg_manager_name),
                                }));
                            }
                            Ok(s) => {
                                let _ = app_clone.emit("app-log", serde_json::json!({
                                    "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                                    "level": "error",
                                    "project": proj_name_clone,
                                    "service": "install",
                                    "message": format!("{} install failed with {}", pkg_manager_name, s),
                                }));
                                return;
                            }
                            Err(e) => {
                                let _ = app_clone.emit("app-log", serde_json::json!({
                                    "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                                    "level": "error",
                                    "project": proj_name_clone,
                                    "service": "install",
                                    "message": format!("{} install error: {}", pkg_manager_name, e),
                                }));
                                return;
                            }
                        }
                    } else if let Err(e) = install {
                        let _ = app_clone.emit("app-log", serde_json::json!({
                            "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                            "level": "error",
                            "project": proj_name_clone,
                            "service": "install",
                            "message": format!("Failed to run {} install: {}", pkg_manager_name, e),
                        }));
                        return;
                    }
                }

                let mem_label = if node_memory_mb > 0 {
                    format!(" (max {} MB)", node_memory_mb)
                } else {
                    String::new()
                };
                let dev_cmd_label = if !custom_dev_script.is_empty() {
                    format!("{}{}", custom_dev_script, mem_label)
                } else {
                    format!("{} run {}{}", pkg_manager_name, dev_script, mem_label)
                };
                let _ = app_clone.emit(
                    "app-log",
                    serde_json::json!({
                        "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                        "level": "info",
                        "project": proj_name_clone,
                        "service": "core",
                        "message": format!("Starting {} ...", dev_cmd_label),
                    }),
                );

                let shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/zsh".to_string());
                let node_opts = if node_memory_mb > 0 {
                    format!("NODE_OPTIONS=\"--max-old-space-size={}\" ", node_memory_mb)
                } else {
                    String::new()
                };
                let dev_cmd = if !custom_dev_script.is_empty() {
                    format!("{}{}", node_opts, custom_dev_script)
                } else if dev_script != "dev" {
                    format!(
                        "{}NODE_OPTIONS=\"$NODE_OPTIONS\" {} run {}",
                        node_opts, pkg_manager, dev_script
                    )
                } else {
                    format!("{}NODE_OPTIONS=\"$NODE_OPTIONS\" {} run dev", node_opts, pkg_manager)
                };
                let child = Command::new(&shell)
                    .args(["-l", "-c", &format!(
                        "source \"$HOME/.zshrc\" 2>/dev/null; cd \"{}\" && {}",
                        path, dev_cmd
                    )])
                    .stdout(Stdio::piped())
                    .stderr(Stdio::piped())
                    .spawn();

                if let Ok(mut process) = child {
                    if let Some(stdout) = process.stdout.take() {
                        let reader = BufReader::new(stdout);
                        let app_out = app_clone.clone();
                        let name_out = proj_name_clone.clone();
                        std::thread::spawn(move || {
                            for line in reader.lines().map_while(Result::ok) {
                                let level = if line.contains("error") || line.contains("Error") {
                                    "error"
                                } else if line.contains("warn") || line.contains("WARN") {
                                    "warn"
                                } else {
                                    "info"
                                };
                                let _ = app_out.emit("app-log", serde_json::json!({
                                    "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                                    "level": level,
                                    "project": name_out,
                                    "service": "dev",
                                    "message": line,
                                }));
                            }
                        });
                    }

                    if let Some(stderr) = process.stderr.take() {
                        let reader = BufReader::new(stderr);
                        let app_err = app_clone.clone();
                        let name_err = proj_name_clone.clone();
                        std::thread::spawn(move || {
                            for line in reader.lines().map_while(Result::ok) {
                                let _ = app_err.emit("app-log", serde_json::json!({
                                    "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                                    "level": "warn",
                                    "project": name_err,
                                    "service": "dev",
                                    "message": line,
                                }));
                            }
                        });
                    }

                    let status = process.wait();
                    match status {
                        Ok(s) => {
                            let _ = app_clone.emit("app-log", serde_json::json!({
                                "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                                "level": if s.success() { "info" } else { "error" },
                                "project": proj_name_clone,
                                "service": "core",
                                "message": format!("Dev server exited with {}", s),
                            }));
                        }
                        Err(e) => {
                            let _ = app_clone.emit("app-log", serde_json::json!({
                                "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                                "level": "error",
                                "project": proj_name_clone,
                                "service": "core",
                                "message": format!("Dev server error: {}", e),
                            }));
                        }
                    }
                } else if let Err(e) = child {
                    let _ = app_clone.emit("app-log", serde_json::json!({
                        "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                        "level": "error",
                        "project": proj_name_clone,
                        "service": "core",
                        "message": format!("Failed to start {}: {}. Make sure {} is installed.", pkg_manager_name, e, pkg_manager_name),
                    }));
                }
            });
        }
        "laravel" | "wordpress" => {
            let _ = app.emit(
                "app-log",
                serde_json::json!({
                    "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                    "level": "info",
                    "project": proj_name,
                    "service": "core",
                    "message": "Starting Podman containers (first build may take several minutes)...",
                }),
            );

            let compose_file = format!("{}/docker-compose.yml", path);
            let output = Command::new(crate::services::bins::resolve("podman"))
                .args(["compose", "-f", &compose_file, "up", "-d", "--build"])
                .env("PATH", crate::services::bins::augmented_path())
                .output();

            match output {
                Ok(o) if o.status.success() => {
                    let _ = app.emit(
                        "app-log",
                        serde_json::json!({
                            "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                            "level": "info",
                            "project": proj_name,
                            "service": "core",
                            "message": "Containers started",
                        }),
                    );

                    // Detect published host port
                    let proj_lower = proj_name.to_lowercase();
                    let ps = Command::new(crate::services::bins::resolve("podman"))
                        .args(["ps", "--format", "{{.Names}}|{{.Ports}}"])
                        .output();
                    if let Ok(ps_out) = ps {
                        const INFRA: [&str; 16] = [
                            "db", "mysql", "maria", "redis", "mongo", "postgres", "minio", "vite",
                            "mailhog", "mailpit", "phpmyadmin", "worker", "queue", "horizon",
                            "meilisearch", "elasticsearch",
                        ];
                        let stdout = String::from_utf8_lossy(&ps_out.stdout);
                        let mut candidates: Vec<(String, u16)> = Vec::new();
                        for line in stdout.lines() {
                            let lower = line.to_lowercase();
                            let is_app_container = lower.contains(&proj_lower)
                                && !INFRA.iter().any(|kw| lower.contains(kw));
                            if is_app_container && line.contains("->") {
                                if let Some(ports_part) = line.split('|').nth(1) {
                                    if let Some(mapping) = ports_part.split(',').next() {
                                        if let Some(host) = mapping.split("->").next() {
                                            if let Some(port_str) = host.rsplit(':').next() {
                                                if let Ok(p) = port_str.trim().parse::<u16>() {
                                                    let name =
                                                        line.split('|').next().unwrap_or("").to_string();
                                                    candidates.push((name, p));
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        let pick = candidates
                            .iter()
                            .find(|(n, _)| n.ends_with("-web") || n.ends_with("-nginx"))
                            .or_else(|| candidates.iter().find(|(n, _)| n.ends_with("-app")))
                            .or_else(|| candidates.first());
                        if let Some((name, p)) = pick {
                            let p = *p;
                            proxy::add_route(routing_table, &domain, p, false);
                            let _ = app.emit("app-log", serde_json::json!({
                                "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                                "level": "info",
                                "project": proj_name,
                                "service": "core",
                                "message": format!("Proxy route updated: {} → 127.0.0.1:{} ({})", domain, p, name),
                            }));
                        }
                    }
                }
                Ok(o) => {
                    let stderr = String::from_utf8_lossy(&o.stderr);
                    let stdout = String::from_utf8_lossy(&o.stdout);
                    let _ = app.emit(
                        "app-log",
                        serde_json::json!({
                            "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                            "level": "error",
                            "project": proj_name,
                            "service": "core",
                            "message": format!("podman compose failed: {}{}", stdout, stderr),
                        }),
                    );
                }
                Err(e) => {
                    let _ = app.emit(
                        "app-log",
                        serde_json::json!({
                            "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                            "level": "error",
                            "project": proj_name,
                            "service": "core",
                            "message": format!("Failed to run podman compose: {}", e),
                        }),
                    );
                }
            }
        }
        _ => {
            let _ = app.emit(
                "app-log",
                serde_json::json!({
                    "timestamp": chrono::Local::now().format("%H:%M:%S").to_string(),
                    "level": "info",
                    "project": proj_name,
                    "service": "core",
                    "message": "Static project — no dev server needed",
                }),
            );
        }
    }

    save_projects(&projects)?;
    Ok(format!("Project '{}' starting", project_id))
}

pub fn do_stop_project(
    routing_table: &proxy::RoutingTable,
    project_id: &str,
) -> Result<String, String> {
    let mut projects = load_projects();
    let project = projects
        .iter_mut()
        .find(|p| p.id == project_id)
        .ok_or_else(|| format!("Project '{}' not found", project_id))?;

    let ptype = detect_type(project);
    let domain = project.domain.clone();

    match ptype.as_str() {
        p if is_node_project(p) => {
            let port = project_port(project);
            Command::new("sh")
                .args(["-c", &format!("lsof -ti:{} | xargs kill -9 2>/dev/null", port)])
                .output()
                .ok();
        }
        "laravel" | "wordpress" => {
            Command::new(crate::services::bins::resolve("podman"))
                .args(["compose", "-f", &format!("{}/docker-compose.yml", project.path), "stop"])
                .env("PATH", crate::services::bins::augmented_path())
                .output()
                .ok();
        }
        _ => {}
    }

    proxy::remove_route(routing_table, &domain);
    let _ = proxy::remove_hosts_entry(&domain);

    project.status = ProjectStatus::Stopped;
    save_projects(&projects)?;

    Ok(format!("Project '{}' stopped", project_id))
}

// ── Health / URL ─────────────────────────────────────────────────────────────

#[derive(serde::Serialize)]
pub struct ProjectHealth {
    pub ready: bool,
    pub url: String,
    pub message: String,
}

pub fn project_url(project: &Project) -> String {
    let pport = proxy::proxy_port();
    if pport == 80 {
        format!("http://{}", project.domain)
    } else if pport > 0 {
        format!("http://{}:{}", project.domain, pport)
    } else {
        format!("http://localhost:{}", project_port(project))
    }
}
