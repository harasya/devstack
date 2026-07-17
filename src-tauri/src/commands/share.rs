use crate::models::project::Project;
use std::fs;
use std::path::PathBuf;

fn projects_file() -> Result<PathBuf, String> {
    let home = dirs::home_dir().ok_or("Could not determine home directory")?;
    let dir = home.join("Library/Application Support/devstack");
    std::fs::create_dir_all(&dir).map_err(|e| format!("Failed to create app dir: {}", e))?;
    Ok(dir.join("projects.json"))
}

fn load_projects() -> Vec<Project> {
    let path = match projects_file() {
        Ok(p) => p,
        Err(_) => return vec![],
    };
    match std::fs::read_to_string(&path) {
        Ok(content) => serde_json::from_str(&content).unwrap_or_default(),
        Err(_) => vec![],
    }
}

fn save_projects(projects: &[Project]) -> Result<(), String> {
    let path = projects_file()?;
    let json = serde_json::to_string_pretty(projects)
        .map_err(|e| format!("Failed to serialize projects: {}", e))?;
    std::fs::write(&path, json)
        .map_err(|e| format!("Failed to save projects: {}", e))?;
    Ok(())
}

#[tauri::command]
pub fn export_project_config(project_id: String) -> Result<String, String> {
    let projects = load_projects();
    let project = projects
        .iter()
        .find(|p| p.id == project_id)
        .ok_or_else(|| format!("Project '{}' not found", project_id))?;

    let json = serde_json::to_string_pretty(project)
        .map_err(|e| format!("Serialization failed: {}", e))?;

    let export_path = format!("/tmp/devstack-export-{}.json", project.name);
    fs::write(&export_path, &json)
        .map_err(|e| format!("Failed to write export file: {}", e))?;

    Ok(export_path)
}

#[tauri::command]
pub fn import_project_config(file_path: String) -> Result<Project, String> {
    let content = fs::read_to_string(&file_path)
        .map_err(|e| format!("Failed to read file: {}", e))?;

    let project: Project = serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse project config: {}", e))?;

    // Save to projects store
    let mut projects = load_projects();
    projects.retain(|p| p.id != project.id);
    projects.push(project.clone());
    save_projects(&projects)?;

    Ok(project)
}

#[tauri::command]
pub fn share_project_via_clipboard(project_id: String) -> Result<String, String> {
    let projects = load_projects();
    let project = projects
        .iter()
        .find(|p| p.id == project_id)
        .ok_or_else(|| format!("Project '{}' not found", project_id))?;

    let json = serde_json::to_string_pretty(project)
        .map_err(|e| format!("Serialization failed: {}", e))?;

    #[cfg(target_os = "macos")]
    {
        let mut child = std::process::Command::new("pbcopy")
            .stdin(std::process::Stdio::piped())
            .spawn()
            .map_err(|e| format!("pbcopy spawn failed: {}", e))?;
        if let Some(mut stdin) = child.stdin.take() {
            use std::io::Write;
            stdin.write_all(json.as_bytes())
                .map_err(|e| format!("pbcopy write failed: {}", e))?;
        }
        child.wait().map_err(|e| format!("pbcopy wait failed: {}", e))?;
    }

    #[cfg(target_os = "linux")]
    {
        let mut child = std::process::Command::new("xclip")
            .args(["-selection", "clipboard"])
            .stdin(std::process::Stdio::piped())
            .spawn()
            .map_err(|e| format!("xclip spawn failed: {}", e))?;
        if let Some(mut stdin) = child.stdin.take() {
            use std::io::Write;
            stdin.write_all(json.as_bytes())
                .map_err(|e| format!("xclip write failed: {}", e))?;
        }
        child.wait().map_err(|e| format!("xclip wait failed: {}", e))?;
    }

    #[cfg(target_os = "windows")]
    {
        use std::io::Write;
        let mut child = std::process::Command::new("powershell")
            .args(["-Command", "-"])
            .stdin(std::process::Stdio::piped())
            .spawn()
            .map_err(|e| format!("powershell spawn failed: {}", e))?;
        if let Some(mut stdin) = child.stdin.take() {
            let _ = stdin.write_all(
                format!("Set-Clipboard -Value '{}'", json.replace('\'', "''")).as_bytes(),
            );
        }
        child.wait().map_err(|e| format!("powershell wait failed: {}", e))?;
    }

    Ok("Copied to clipboard".into())
}
