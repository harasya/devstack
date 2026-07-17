use serde::Serialize;

#[derive(Serialize)]
pub struct MutagenStatus {
    pub installed: bool,
    pub version: String,
    pub sessions: Vec<MutagenSession>,
}

#[derive(Serialize)]
pub struct MutagenSession {
    pub label: String,
    pub status: String,
    pub alpha: String,
    pub beta: String,
}

fn check_mutagen() -> (bool, String) {
    std::process::Command::new(crate::services::bins::resolve("mutagen"))
        .arg("version")
        .output()
        .map(|o| {
            let v = String::from_utf8_lossy(&o.stdout).trim().to_string();
            (!v.is_empty(), if v.is_empty() { "0.0.0".into() } else { v })
        })
        .unwrap_or((false, "0.0.0".into()))
}

#[tauri::command]
pub async fn mutagen_status() -> Result<MutagenStatus, String> {
    let (installed, version) = check_mutagen();

    let sessions = if installed {
        let output = std::process::Command::new(crate::services::bins::resolve("mutagen"))
            .args(["sync", "list", "--label-filter", "devstack"])
            .output()
            .map_err(|e| format!("Failed to list sessions: {}", e))?;
        let raw = String::from_utf8_lossy(&output.stdout);
        raw.lines()
            .filter(|l| l.contains("Name:"))
            .map(|l| {
                let label = l.replace("Name:", "").trim().to_string();
                MutagenSession {
                    label: label.clone(),
                    status: "active".into(),
                    alpha: "".into(),
                    beta: "".into(),
                }
            })
            .collect()
    } else {
        vec![]
    };

    Ok(MutagenStatus { installed, version, sessions })
}

#[tauri::command]
pub async fn mutagen_install() -> Result<String, String> {
    // Try brew install mutagen
    let output = std::process::Command::new(crate::services::bins::resolve("brew"))
        .args(["install", "mutagen"])
        .output()
        .map_err(|e| format!("Failed to install mutagen: {}", e))?;

    if output.status.success() {
        Ok("Mutagen installed successfully".into())
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr);
        Err(format!("Mutagen install failed: {}", stderr))
    }
}

#[tauri::command]
pub async fn mutagen_enable_sync(project_id: String, project_path: String) -> Result<String, String> {
    let vm_path = format!("/home/podman/projects/{}", project_id);

    let output = std::process::Command::new(crate::services::bins::resolve("mutagen"))
        .args([
            "sync", "create",
            "--name", &format!("devstack-{}", project_id),
            "--label", "devstack=true",
            &project_path,
            &format!("podman://{}{}", "devstack-vm", vm_path),
        ])
        .output()
        .map_err(|e| format!("Failed to create sync session: {}", e))?;

    if output.status.success() {
        Ok(format!("Mutagen sync enabled for {}", project_id))
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr);
        Err(format!("Mutagen sync failed: {}", stderr))
    }
}

#[tauri::command]
pub async fn mutagen_disable_sync(project_id: String) -> Result<String, String> {
    let session_name = format!("devstack-{}", project_id);

    let output = std::process::Command::new(crate::services::bins::resolve("mutagen"))
        .args(["sync", "terminate", &session_name])
        .output()
        .map_err(|e| format!("Failed to terminate sync: {}", e))?;

    if output.status.success() {
        Ok(format!("Mutagen sync disabled for {}", project_id))
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr);
        Err(format!("Mutagen sync termination failed: {}", stderr))
    }
}

#[tauri::command]
pub async fn mutagen_pause_sync(project_id: String) -> Result<String, String> {
    let session_name = format!("devstack-{}", project_id);
    std::process::Command::new(crate::services::bins::resolve("mutagen"))
        .args(["sync", "pause", &session_name])
        .output()
        .map_err(|e| format!("Failed to pause sync: {}", e))?;
    Ok(format!("Mutagen sync paused for {}", project_id))
}

#[tauri::command]
pub async fn mutagen_resume_sync(project_id: String) -> Result<String, String> {
    let session_name = format!("devstack-{}", project_id);
    std::process::Command::new(crate::services::bins::resolve("mutagen"))
        .args(["sync", "resume", &session_name])
        .output()
        .map_err(|e| format!("Failed to resume sync: {}", e))?;
    Ok(format!("Mutagen sync resumed for {}", project_id))
}
