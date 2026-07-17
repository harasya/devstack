use crate::models::project::Project;
use crate::services::project as svc;
use crate::services::proxy;
use tauri::State;

// ── CRUD ─────────────────────────────────────────────────────────────────────

#[tauri::command]
pub fn add_project(path: String, name: String) -> Result<Project, String> {
    let expanded_path = expand_tilde(&path);

    let project_type = svc::detect_project_type(&expanded_path).to_string();
    let pkg_mgr = svc::detect_package_manager(&expanded_path);

    if project_type == "laravel" {
        svc::setup_laravel_env(&expanded_path)?;
    }

    let project = Project {
        id: name.clone(),
        name: name.clone(),
        path: expanded_path,
        domain: format!("{}.test", name),
        status: crate::models::project::ProjectStatus::Stopped,
        stack: stack_for_type(&project_type),
        web_server: web_server_for_type(&project_type),
        php_version: php_version_for_type(&project_type),
        databases: databases_for_type(&project_type),
        package_manager: pkg_mgr,
        dev_script: "dev".to_string(),
        custom_dev_script: String::new(),
        node_memory_mb: 0,
    };

    let mut projects = svc::load_projects();
    projects.retain(|p| p.id != project.id);
    projects.push(project.clone());
    svc::save_projects(&projects)?;

    Ok(project)
}

#[tauri::command]
pub fn remove_project(id: String) -> Result<String, String> {
    let mut projects = svc::load_projects();
    let original_len = projects.len();
    projects.retain(|p| p.id != id);
    if projects.len() == original_len {
        return Err(format!("Project '{}' not found", id));
    }
    svc::save_projects(&projects)?;
    Ok(format!("Project {} removed", id))
}

#[tauri::command]
pub fn list_projects() -> Result<Vec<Project>, String> {
    Ok(svc::load_projects())
}

#[tauri::command]
pub fn scaffold_project(template: String, name: String, path: String) -> Result<Project, String> {
    let expanded_path = expand_tilde(&path);
    let project_dir = format!("{}/{}", expanded_path, name);
    std::fs::create_dir_all(&project_dir)
        .map_err(|e| format!("Failed to create project directory: {}", e))?;

    match template.as_str() {
        "laravel" => {
            std::fs::write(format!("{}/artisan", project_dir), "#!/usr/bin/env php\n<?php\n// Laravel Artisan\n")
                .map_err(|e| format!("Failed to create artisan: {}", e))?;
            std::fs::write(format!("{}/composer.json", project_dir), r#"{"name":"laravel/laravel","type":"project"}"#)
                .map_err(|e| format!("Failed to create composer.json: {}", e))?;
            std::fs::create_dir_all(format!("{}/routes", project_dir)).ok();
            std::fs::create_dir_all(format!("{}/app", project_dir)).ok();
            std::fs::create_dir_all(format!("{}/public", project_dir)).ok();
            std::fs::write(format!("{}/public/index.php", project_dir), "<?php\n// Laravel entry point\n")
                .map_err(|e| format!("Failed to create index.php: {}", e))?;
        }
        "wordpress" => {
            std::fs::write(format!("{}/wp-config.php", project_dir), "<?php\n// WordPress config\n")
                .map_err(|e| format!("Failed to create wp-config.php: {}", e))?;
            std::fs::write(format!("{}/index.php", project_dir), "<?php\n// WordPress entry point\n")
                .map_err(|e| format!("Failed to create index.php: {}", e))?;
            std::fs::create_dir_all(format!("{}/wp-content/themes", project_dir)).ok();
            std::fs::create_dir_all(format!("{}/wp-content/plugins", project_dir)).ok();
        }
        "nextjs" => {
            std::fs::write(format!("{}/package.json", project_dir), r#"{"name":"nextjs-app","version":"0.1.0","scripts":{"dev":"next dev","build":"next build","start":"next start"}}"#)
                .map_err(|e| format!("Failed to create package.json: {}", e))?;
            std::fs::create_dir_all(format!("{}/app", project_dir)).ok();
            std::fs::write(format!("{}/app/page.tsx", project_dir), "export default function Home() { return <h1>Hello</h1>; }\n")
                .map_err(|e| format!("Failed to create page.tsx: {}", e))?;
        }
        _ => return Err(format!("Unknown template: {}", template)),
    }

    let pkg_mgr = svc::detect_package_manager(&project_dir);
    let ptype = template.clone();

    let project = Project {
        id: name.clone(),
        name: name.clone(),
        path: project_dir,
        domain: format!("{}.test", name),
        status: crate::models::project::ProjectStatus::Stopped,
        stack: stack_for_type(&ptype),
        web_server: web_server_for_type(&ptype),
        php_version: php_version_for_type(&ptype),
        databases: databases_for_type(&ptype),
        package_manager: pkg_mgr,
        dev_script: "dev".to_string(),
        custom_dev_script: String::new(),
        node_memory_mb: 0,
    };

    let mut projects = svc::load_projects();
    projects.retain(|p| p.id != project.id);
    projects.push(project.clone());
    svc::save_projects(&projects)?;

    Ok(project)
}

#[tauri::command]
pub fn update_project(
    id: String,
    package_manager: Option<String>,
    dev_script: Option<String>,
    custom_dev_script: Option<String>,
    node_memory_mb: Option<u32>,
) -> Result<Project, String> {
    let mut projects = svc::load_projects();
    let project = projects
        .iter_mut()
        .find(|p| p.id == id)
        .ok_or_else(|| format!("Project '{}' not found", id))?;

    if let Some(pm) = package_manager {
        if pm != "npm" && pm != "pnpm" && pm != "yarn" && !pm.is_empty() {
            return Err(format!("Invalid package manager: {}. Use npm, pnpm, or yarn.", pm));
        }
        project.package_manager = pm;
    }
    if let Some(ds) = dev_script {
        project.dev_script = ds;
    }
    if let Some(cds) = custom_dev_script {
        project.custom_dev_script = cds;
    }
    if let Some(mem) = node_memory_mb {
        project.node_memory_mb = mem;
    }

    let result = project.clone();
    svc::save_projects(&projects)?;
    Ok(result)
}

// ── Start / Stop / Restart ───────────────────────────────────────────────────

#[tauri::command]
pub async fn start_project(
    app: tauri::AppHandle,
    routing_table: State<'_, proxy::RoutingTable>,
    project_id: String,
) -> Result<String, String> {
    let table = routing_table.inner().clone();
    tauri::async_runtime::spawn_blocking(move || svc::do_start_project(&app, &table, &project_id))
        .await
        .map_err(|e| format!("Task failed: {}", e))?
}

#[tauri::command]
pub async fn stop_project(
    routing_table: State<'_, proxy::RoutingTable>,
    project_id: String,
) -> Result<String, String> {
    let table = routing_table.inner().clone();
    tauri::async_runtime::spawn_blocking(move || svc::do_stop_project(&table, &project_id))
        .await
        .map_err(|e| format!("Task failed: {}", e))?
}

#[tauri::command]
pub async fn restart_project(
    app: tauri::AppHandle,
    routing_table: State<'_, proxy::RoutingTable>,
    project_id: String,
) -> Result<String, String> {
    let table = routing_table.inner().clone();
    tauri::async_runtime::spawn_blocking(move || {
        svc::do_stop_project(&table, &project_id)?;
        std::thread::sleep(std::time::Duration::from_secs(1));
        svc::do_start_project(&app, &table, &project_id)
    })
    .await
    .map_err(|e| format!("Task failed: {}", e))?
}

#[tauri::command]
pub fn get_project_port(
    routing_table: State<'_, proxy::RoutingTable>,
    project_id: String,
) -> Result<u16, String> {
    let projects = svc::load_projects();
    let project = projects
        .iter()
        .find(|p| p.id == project_id)
        .ok_or_else(|| format!("Project '{}' not found", project_id))?;
    let routed = routing_table
        .lock()
        .map_err(|e| format!("Lock error: {}", e))?
        .get(&project.domain)
        .map(|e| e.port);
    Ok(routed.unwrap_or_else(|| svc::project_port(project)))
}

// ── Health ───────────────────────────────────────────────────────────────────

#[tauri::command]
pub async fn project_health(
    routing_table: State<'_, proxy::RoutingTable>,
    project_id: String,
) -> Result<svc::ProjectHealth, String> {
    let table = routing_table.inner().clone();
    tauri::async_runtime::spawn_blocking(move || {
        let projects = svc::load_projects();
        let project = projects
            .iter()
            .find(|p| p.id == project_id)
            .ok_or_else(|| format!("Project '{}' not found", project_id))?;

        let port = {
            let map = table.lock().map_err(|e| format!("Lock error: {}", e))?;
            map.get(&project.domain).map(|e| e.port)
        }
        .unwrap_or_else(|| svc::project_port(project));

        let ready = std::net::TcpStream::connect_timeout(
            &format!("localhost:{}", port)
                .parse()
                .map_err(|e| format!("Invalid address: {}", e))?,
            std::time::Duration::from_millis(500),
        )
        .is_ok();

        Ok(svc::ProjectHealth {
            ready,
            url: svc::project_url(project),
            message: if ready {
                format!("Ready on port {}", port)
            } else {
                "Starting...".to_string()
            },
        })
    })
    .await
    .map_err(|e| format!("Task failed: {}", e))?
}

// ── Proxy info ───────────────────────────────────────────────────────────────

#[tauri::command]
pub fn proxy_info() -> serde_json::Value {
    let port = proxy::proxy_port();
    serde_json::json!({
        "port": port,
        "running": port > 0,
    })
}

// ── Shared helpers ───────────────────────────────────────────────────────────

fn expand_tilde(path: &str) -> String {
    if path.starts_with('~') {
        let home = dirs::home_dir().expect("Could not determine home directory");
        home.join(path.strip_prefix("~/").unwrap_or(path))
            .to_string_lossy()
            .to_string()
    } else {
        path.to_string()
    }
}

fn stack_for_type(ptype: &str) -> String {
    match ptype {
        "laravel" | "wordpress" => "Apache : PHP 8.3 : MySQL".to_string(),
        "nuxt" => "Nuxt 3 : Node.js".to_string(),
        "nextjs" => "Next.js : Node.js".to_string(),
        "vite" => "Vite : Node.js".to_string(),
        "sveltekit" => "SvelteKit : Node.js".to_string(),
        "remix" => "Remix : Node.js".to_string(),
        "angular" => "Angular : Node.js".to_string(),
        "node" => "Node.js".to_string(),
        "go" => "Go".to_string(),
        "django" => "Python : Django".to_string(),
        _ => "Static".to_string(),
    }
}

fn web_server_for_type(ptype: &str) -> String {
    match ptype {
        "laravel" | "wordpress" => "Apache".to_string(),
        "nuxt" => "Nuxt".to_string(),
        "nextjs" => "Next.js".to_string(),
        "vite" => "Vite".to_string(),
        "sveltekit" => "SvelteKit".to_string(),
        "remix" => "Remix".to_string(),
        "angular" => "Angular".to_string(),
        "node" => "Node.js".to_string(),
        "go" => "Go".to_string(),
        "django" => "Django".to_string(),
        _ => "Static".to_string(),
    }
}

fn php_version_for_type(ptype: &str) -> String {
    match ptype {
        "laravel" | "wordpress" => "8.3".to_string(),
        _ => String::new(),
    }
}

fn databases_for_type(ptype: &str) -> Vec<String> {
    match ptype {
        "laravel" | "wordpress" => vec!["MySQL".to_string()],
        _ => vec![],
    }
}
