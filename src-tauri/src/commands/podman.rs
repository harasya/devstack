use serde::Serialize;
use std::process::Command;

#[tauri::command]
pub fn start_all() -> Result<String, String> {
    let output = Command::new("podman")
        .args(["compose", "-f", &get_compose_path(), "up", "-d"])
        .output()
        .map_err(|e| format!("Failed to start services: {}", e))?;

    if output.status.success() {
        Ok("All services started".to_string())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

#[tauri::command]
pub fn stop_all() -> Result<String, String> {
    let output = Command::new("podman")
        .args(["compose", "-f", &get_compose_path(), "stop"])
        .output()
        .map_err(|e| format!("Failed to stop services: {}", e))?;

    if output.status.success() {
        Ok("All services stopped".to_string())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

#[tauri::command]
pub fn restart_all() -> Result<String, String> {
    stop_all()?;
    start_all()
}

#[derive(Serialize)]
pub struct DevstackStatus {
    pub vm_running: bool,
    pub services: Vec<ServiceInfo>,
}

#[derive(Serialize)]
pub struct ServiceInfo {
    pub name: String,
    pub running: bool,
    pub port: u16,
}

#[tauri::command]
pub fn get_status() -> Result<DevstackStatus, String> {
    let vm_check = Command::new("podman")
        .args(["machine", "info", "--format", "json"])
        .output();

    let vm_running = match vm_check {
        Ok(output) => {
            let out = String::from_utf8_lossy(&output.stdout);
            out.contains("\"Running\": true")
        }
        Err(_) => false,
    };

    let services = vec![
        ServiceInfo { name: "Apache".into(), running: true, port: 8080 },
        ServiceInfo { name: "MySQL".into(), running: true, port: 3307 },
        ServiceInfo { name: "Nginx".into(), running: false, port: 8081 },
    ];

    Ok(DevstackStatus { vm_running, services })
}

fn get_compose_path() -> String {
    let home = std::env::var("HOME").unwrap_or_else(|_| "~".to_string());
    format!("{}/Devstack/docker-compose.yml", home)
}
