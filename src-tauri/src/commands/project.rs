use crate::models::project::{Project, ProjectStatus};
use std::process::Command;

#[tauri::command]
pub fn add_project(path: String, name: String) -> Result<Project, String> {
    // Detect project type
    let project_type = detect_project_type(&path);

    // Create database if needed
    if project_type == "laravel" {
        setup_laravel_env(&path)?;
    }

    Ok(Project {
        id: name.clone(),
        name: name.clone(),
        path,
        domain: format!("{}.test", name),
        status: ProjectStatus::Running,
        stack: "Apache : PHP 8.3 : MySQL".to_string(),
        web_server: "Apache".to_string(),
        php_version: "8.3".to_string(),
        databases: vec!["MySQL".to_string()],
    })
}

#[tauri::command]
pub fn remove_project(id: String) -> Result<String, String> {
    Ok(format!("Project {} removed", id))
}

#[tauri::command]
pub fn list_projects() -> Result<Vec<Project>, String> {
    Ok(vec![
        Project {
            id: "1".to_string(),
            name: "my-laravel-app".to_string(),
            path: "~/Devstack/projects/laravel-app".to_string(),
            domain: "my-laravel-app.test".to_string(),
            status: ProjectStatus::Running,
            stack: "Apache : PHP 8.2 : MySQL : Redis".to_string(),
            web_server: "Apache".to_string(),
            php_version: "8.2".to_string(),
            databases: vec!["MySQL".to_string(), "Redis".to_string()],
        },
    ])
}

fn detect_project_type(path: &str) -> &str {
    // Check for known files
    let checks = [
        ("artisan", "laravel"),
        ("wp-config.php", "wordpress"),
        ("package.json", "node"),
        ("go.mod", "go"),
        ("manage.py", "django"),
    ];

    for (file, ptype) in &checks {
        let full_path = format!("{}/{}", path, file);
        if std::path::Path::new(&full_path).exists() {
            return ptype;
        }
    }
    "static"
}

fn setup_laravel_env(path: &str) -> Result<(), String> {
    // Copy .env.example to .env
    let env_example = format!("{}/.env.example", path);
    let env_path = format!("{}/.env", path);
    if std::path::Path::new(&env_example).exists() && !std::path::Path::new(&env_path).exists() {
        std::fs::copy(&env_example, &env_path)
            .map_err(|e| format!("Failed to copy .env: {}", e))?;
    }

    // Set DB_HOST to internal container hostname
    if std::path::Path::new(&env_path).exists() {
        let content = std::fs::read_to_string(&env_path)
            .unwrap_or_default();
        let updated = content
            .replace("DB_HOST=127.0.0.1", "DB_HOST=mysql")
            .replace("DB_HOST=localhost", "DB_HOST=mysql")
            .replace("DB_PORT=3306", "DB_PORT=3306");
        std::fs::write(&env_path, &updated)
            .map_err(|e| format!("Failed to update .env: {}", e))?;
    }

    // Run composer install
    if std::path::Path::new(&format!("{}/composer.json", path)).exists() {
        Command::new("composer")
            .args(["install", "--no-interaction"])
            .current_dir(path)
            .output()
            .map_err(|e| format!("Composer install failed: {}", e))?;
    }

    Ok(())
}
