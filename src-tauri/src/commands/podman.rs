use serde::{Deserialize, Serialize};
use std::process::Command;

use crate::services::compose::generate_compose_file;

fn ensure_compose_file() -> Result<(), String> {
    let home = std::env::var("HOME").unwrap_or_else(|_| "~".to_string());
    // Create directories referenced by the generated compose file
    for dir in ["projects", "data/mysql", "data/redis", "data/mongodb"] {
        let p = format!("{}/Devstack/{}", home, dir);
        std::fs::create_dir_all(&p)
            .map_err(|e| format!("Failed to create {}: {}", p, e))?;
    }
    let path = get_compose_path();
    if !std::path::Path::new(&path).exists() {
        generate_compose_file("", &path)?;
    }
    Ok(())
}

#[tauri::command]
pub async fn start_all() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(|| {
        ensure_compose_file()?;
        let output = Command::new(crate::services::bins::resolve("podman"))
            .args(["compose", "-f", &get_compose_path(), "up", "-d"])
            .env("PATH", crate::services::bins::augmented_path())
            .output()
            .map_err(|e| format!("Failed to start services: {}", e))?;

        if output.status.success() {
            Ok("All services started".to_string())
        } else {
            Err(String::from_utf8_lossy(&output.stderr).to_string())
        }
    })
    .await
    .map_err(|e| format!("Task failed: {}", e))?
}

#[tauri::command]
pub async fn stop_all() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(|| {
        ensure_compose_file()?;
        let output = Command::new(crate::services::bins::resolve("podman"))
            .args(["compose", "-f", &get_compose_path(), "stop"])
            .env("PATH", crate::services::bins::augmented_path())
            .output()
            .map_err(|e| format!("Failed to stop services: {}", e))?;

        if output.status.success() {
            Ok("All services stopped".to_string())
        } else {
            Err(String::from_utf8_lossy(&output.stderr).to_string())
        }
    })
    .await
    .map_err(|e| format!("Task failed: {}", e))?
}

#[tauri::command]
pub async fn restart_all() -> Result<String, String> {
    stop_all().await?;
    start_all().await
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
pub async fn ensure_podman_machine() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(|| {
        // Check current state
        let info = Command::new(crate::services::bins::resolve("podman"))
            .args(["machine", "info", "--format", "json"])
            .output()
            .map_err(|e| format!("Failed to run podman: {}", e))?;
        let info_out = String::from_utf8_lossy(&info.stdout);

        if info_out.contains("\"MachineState\": \"Running\"") {
            return Ok("Podman machine already running".to_string());
        }

        let has_machine = info_out.contains("\"NumberOfMachines\": 1")
            || info_out.contains("\"NumberOfMachines\": 2")
            || info_out.contains("\"NumberOfMachines\": 3")
            || Command::new(crate::services::bins::resolve("podman"))
                .args(["machine", "list", "--format", "{{.Name}}"])
                .output()
                .map(|o| !String::from_utf8_lossy(&o.stdout).trim().is_empty())
                .unwrap_or(false);

        if !has_machine {
            // Init a new machine with sensible defaults
            let init = Command::new(crate::services::bins::resolve("podman"))
                .args([
                    "machine", "init",
                    "--cpus", "4",
                    "--memory", "4096",
                    "--disk-size", "50",
                    "--rootful=false",
                    "--user-mode-networking",
                ])
                .output()
                .map_err(|e| format!("Failed to init podman machine: {}", e))?;
            if !init.status.success() {
                return Err(format!(
                    "podman machine init failed: {}",
                    String::from_utf8_lossy(&init.stderr)
                ));
            }
        }

        // Start the machine
        let start = Command::new(crate::services::bins::resolve("podman"))
            .args(["machine", "start"])
            .output()
            .map_err(|e| format!("Failed to start podman machine: {}", e))?;
        if start.status.success() || String::from_utf8_lossy(&start.stderr).contains("already running") {
            // Allow rootless containers to bind ports >= 80 (e.g. app containers
            // that publish port 80). Persistent via /etc/sysctl.d in the VM.
            let _ = Command::new(crate::services::bins::resolve("podman"))
                .args([
                    "machine", "ssh",
                    "echo 'net.ipv4.ip_unprivileged_port_start=80' | sudo tee /etc/sysctl.d/90-unprivileged-ports.conf >/dev/null && sudo sysctl -q --system",
                ])
                .output();
            Ok("Podman machine started".to_string())
        } else {
            Err(format!(
                "podman machine start failed: {}",
                String::from_utf8_lossy(&start.stderr)
            ))
        }
    })
    .await
    .map_err(|e| format!("Task failed: {}", e))?
}

#[tauri::command]
pub async fn get_status() -> Result<DevstackStatus, String> {
    tauri::async_runtime::spawn_blocking(get_status_blocking)
        .await
        .map_err(|e| format!("Task failed: {}", e))?
}

fn get_status_blocking() -> Result<DevstackStatus, String> {
    let vm_check = Command::new(crate::services::bins::resolve("podman"))
        .args(["machine", "info", "--format", "json"])
        .output();

    let (vm_running, vm_ram_used, vm_ram_total) = match vm_check {
        Ok(output) => {
            let out = String::from_utf8_lossy(&output.stdout);
            let running = out.contains("\"MachineState\": \"Running\"") || out.contains("\"Running\": true");
            let used = out.find("\"MemoryUsed\": ")
                .and_then(|i| out[i+14..].split(|c: char| !c.is_ascii_digit()).next())
                .and_then(|s| s.parse::<f64>().ok())
                .map(|b| b / 1024.0 / 1024.0 / 1024.0)
                .unwrap_or(0.0);
            let total = out.find("\"Memory\": ")
                .and_then(|i| out[i+9..].split(|c: char| !c.is_ascii_digit()).next())
                .and_then(|s| s.parse::<f64>().ok())
                .map(|b| b / 1024.0 / 1024.0 / 1024.0)
                .unwrap_or(4.0);
            (running, used, total)
        }
        Err(_) => (false, 0.0, 4.0),
    };

    // Try to get running containers from podman
    let container_check = Command::new(crate::services::bins::resolve("podman"))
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
