use serde::{Deserialize, Serialize};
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

#[derive(Serialize, Deserialize)]
pub struct DevstackStatus {
    pub vm_running: bool,
    pub vm_ram_used: f64,
    pub vm_ram_total: f64,
    pub services: Vec<ServiceInfo>,
}

#[derive(Serialize, Deserialize)]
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

    let (vm_running, vm_ram_used, vm_ram_total) = match vm_check {
        Ok(output) => {
            let out = String::from_utf8_lossy(&output.stdout);
            let running = out.contains("\"Running\": true");
            let used = out.find("\"MemoryUsed\": ")
                .and_then(|i| out[i+14..].split(|c: char| !c.is_digit(10)).next())
                .and_then(|s| s.parse::<f64>().ok())
                .map(|b| b / 1024.0 / 1024.0 / 1024.0)
                .unwrap_or(0.0);
            let total = out.find("\"Memory\": ")
                .and_then(|i| out[i+9..].split(|c: char| !c.is_digit(10)).next())
                .and_then(|s| s.parse::<f64>().ok())
                .map(|b| b / 1024.0 / 1024.0 / 1024.0)
                .unwrap_or(4.0);
            (running, used, total)
        }
        Err(_) => (false, 0.0, 4.0),
    };

    // Try to get running containers from podman
    let container_check = Command::new("podman")
        .args(["ps", "--format", "json"])
        .output();

    let mut services = vec![
        ServiceInfo { name: "Apache".into(), running: false, port: 8080 },
        ServiceInfo { name: "Nginx".into(), running: false, port: 8081 },
        ServiceInfo { name: "MySQL".into(), running: false, port: 3307 },
        ServiceInfo { name: "phpMyAdmin".into(), running: false, port: 8082 },
        ServiceInfo { name: "Redis".into(), running: false, port: 6380 },
    ];

    if let Ok(output) = container_check {
        let stdout = String::from_utf8_lossy(&output.stdout);
        for service in &mut services {
            if stdout.contains(&service.name.to_lowercase()) {
                service.running = true;
            }
        }
    }

    Ok(DevstackStatus { vm_running, vm_ram_used, vm_ram_total, services })
}

fn get_compose_path() -> String {
    let home = std::env::var("HOME").unwrap_or_else(|_| "~".to_string());
    format!("{}/Devstack/docker-compose.yml", home)
}
