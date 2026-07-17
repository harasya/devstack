use crate::models::deploy::{DeployStatus, Deployment, VpsConfig};
use std::path::PathBuf;
use std::process::Command;

fn vps_config_file() -> Result<PathBuf, String> {
    let home = dirs::home_dir().ok_or("Could not determine home directory")?;
    let dir = home.join("Library/Application Support/devstack");
    std::fs::create_dir_all(&dir).map_err(|e| format!("Failed to create app dir: {}", e))?;
    Ok(dir.join("vps_config.json"))
}

fn load_vps_config() -> VpsConfig {
    let path = match vps_config_file() {
        Ok(p) => p,
        Err(_) => return VpsConfig::default(),
    };
    match std::fs::read_to_string(&path) {
        Ok(content) => serde_json::from_str(&content).unwrap_or_default(),
        Err(_) => VpsConfig::default(),
    }
}

fn save_vps_config(config: &VpsConfig) -> Result<(), String> {
    let path = vps_config_file()?;
    let json = serde_json::to_string_pretty(config)
        .map_err(|e| format!("Failed to serialize VPS config: {}", e))?;
    std::fs::write(&path, json)
        .map_err(|e| format!("Failed to save VPS config: {}", e))?;
    Ok(())
}

#[tauri::command]
pub async fn vps_get_config() -> Result<VpsConfig, String> {
    Ok(load_vps_config())
}

#[tauri::command]
pub async fn vps_save_config(config: VpsConfig) -> Result<String, String> {
    save_vps_config(&config)?;
    Ok("VPS configuration saved".into())
}

#[tauri::command]
pub async fn vps_test_connection() -> Result<String, String> {
    let config = load_vps_config();

    if config.host.is_empty() {
        return Err("VPS not configured. Save a VPS config first.".into());
    }

    let output = Command::new("ssh")
        .args([
            "-o", "StrictHostKeyChecking=no",
            "-o", "ConnectTimeout=10",
            "-i", &config.ssh_key_path,
            "-p", &config.port.to_string(),
            &format!("{}@{}", config.user, config.host),
            "uname -a",
        ])
        .output()
        .map_err(|e| format!("SSH failed: {}", e))?;

    if output.status.success() {
        let info = String::from_utf8_lossy(&output.stdout);
        Ok(format!("Connected: {}", info.trim()))
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr);
        Err(format!("Connection failed: {}", stderr.trim()))
    }
}

#[tauri::command]
pub async fn vps_deploy_project(_project_id: String, project_name: String, project_path: String) -> Result<String, String> {
    let config = load_vps_config();

    if config.host.is_empty() {
        return Err("VPS not configured".into());
    }

    let remote_project = format!("{}/{}", config.remote_dir, project_name);
    let ssh_base = format!("{}@{}", config.user, config.host);
    let ssh_opts = [
        "-o", "StrictHostKeyChecking=no",
        "-i", &config.ssh_key_path,
        "-p", &config.port.to_string(),
    ];

    let mkdir = Command::new("ssh")
        .args(ssh_opts)
        .args([&ssh_base, &format!("mkdir -p {}", remote_project)])
        .output()
        .map_err(|e| format!("SSH mkdir failed: {}", e))?;

    if !mkdir.status.success() {
        let stderr = String::from_utf8_lossy(&mkdir.stderr);
        return Err(format!("Failed to create remote dir: {}", stderr.trim()));
    }

    let rsync = Command::new("rsync")
        .args([
            "-avz",
            "--exclude", ".git",
            "--exclude", "node_modules",
            "--exclude", "vendor",
            "--exclude", ".env",
            "-e", &format!("ssh -p {} -i {} -o StrictHostKeyChecking=no", config.port, config.ssh_key_path),
            &format!("{}/", project_path),
            &format!("{}:{}", ssh_base, remote_project),
        ])
        .output()
        .map_err(|e| format!("Rsync failed: {}", e))?;

    if !rsync.status.success() {
        let stderr = String::from_utf8_lossy(&rsync.stderr);
        return Err(format!("Rsync failed: {}", stderr.trim()));
    }

    if config.docker_compose {
        let docker = Command::new("ssh")
            .args(ssh_opts)
            .args([&ssh_base, &format!("cd {} && docker-compose up -d --build", remote_project)])
            .output()
            .map_err(|e| format!("Docker deploy failed: {}", e))?;

        if !docker.status.success() {
            let stderr = String::from_utf8_lossy(&docker.stderr);
            return Err(format!("Docker build failed: {}", stderr.trim()));
        }
    }

    Ok(format!("Deployed {} to {}@{}", project_name, config.user, config.host))
}

#[tauri::command]
pub async fn vps_list_deployments() -> Result<Vec<Deployment>, String> {
    let config = load_vps_config();

    if config.host.is_empty() {
        return Ok(vec![]);
    }

    let ssh_base = format!("{}@{}", config.user, config.host);
    let ssh_opts = [
        "-o", "StrictHostKeyChecking=no",
        "-i", &config.ssh_key_path,
        "-p", &config.port.to_string(),
    ];

    let output = Command::new("ssh")
        .args(ssh_opts)
        .args([&ssh_base, &format!("ls -1 {}", config.remote_dir)])
        .output()
        .map_err(|e| format!("SSH ls failed: {}", e))?;

    if !output.status.success() {
        return Ok(vec![]);
    }

    let raw = String::from_utf8_lossy(&output.stdout);
    let deployments: Vec<Deployment> = raw
        .lines()
        .filter(|l| !l.is_empty())
        .map(|name| Deployment {
            id: name.to_string(),
            project_name: name.to_string(),
            status: DeployStatus::Deployed,
            url: format!("https://{}/{}", config.host, name),
            last_deployed: "unknown".into(),
            error: None,
        })
        .collect();

    Ok(deployments)
}

#[tauri::command]
pub async fn vps_deploy_status(project_id: String) -> Result<String, String> {
    let config = load_vps_config();
    let ssh_base = format!("{}@{}", config.user, config.host);
    let ssh_opts = [
        "-o", "StrictHostKeyChecking=no",
        "-i", &config.ssh_key_path,
        "-p", &config.port.to_string(),
    ];

    let output = Command::new("ssh")
        .args(ssh_opts)
        .args([&ssh_base, &format!(
            "cd {}/{} && docker-compose ps --services --filter status=running 2>/dev/null || echo 'not found'",
            config.remote_dir, project_id
        )])
        .output()
        .map_err(|e| format!("SSH failed: {}", e))?;

    let info = String::from_utf8_lossy(&output.stdout);
    Ok(info.trim().to_string())
}
