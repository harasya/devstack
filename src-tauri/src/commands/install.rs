use serde::{Deserialize, Serialize};
use std::process::Command;

#[derive(Serialize, Deserialize)]
pub struct DoctorReport {
    pub os: String,
    pub arch: String,
    pub ram_total_gb: f64,
    pub ram_free_gb: f64,
    pub disk_free: String,
    pub podman_version: Option<String>,
    pub podman_machine: String,
    pub missing_deps: Vec<String>,
    pub port_conflicts: Vec<u16>,
    pub dnsmasq_installed: bool,
}

#[tauri::command]
pub async fn doctor() -> Result<DoctorReport, String> {
    tauri::async_runtime::spawn_blocking(doctor_blocking)
        .await
        .map_err(|e| format!("Task failed: {}", e))?
}

fn doctor_blocking() -> Result<DoctorReport, String> {
    // Run the bash doctor script
    let script_path = format!("{}/Devstack/scripts/doctor.sh",
        std::env::var("HOME").unwrap_or_else(|_| "~".to_string()));

    let output = Command::new("bash")
        .arg(&script_path)
        .output()
        .map_err(|e| format!("Doctor check failed: {}", e))?;

    let stdout = String::from_utf8_lossy(&output.stdout);
    serde_json::from_str(&stdout)
        .map_err(|e| format!("Failed to parse doctor output: {}", e))
}

#[tauri::command]
pub async fn install() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(install_blocking)
        .await
        .map_err(|e| format!("Task failed: {}", e))?
}

fn install_blocking() -> Result<String, String> {
    let home = std::env::var("HOME").unwrap_or_else(|_| "~".to_string());
    let script_path = format!("{}/Devstack/scripts/install.sh", home);
    let askpass = format!("{}/Devstack/scripts/askpass.sh", home);
    let libexec = format!("{}/Devstack/scripts/libexec", home);
    let path = std::env::var("PATH").unwrap_or_default();

    let output = Command::new("bash")
        .arg(&script_path)
        .env("SUDO_ASKPASS", &askpass)
        .env("PATH", format!("{}:/opt/homebrew/bin:/usr/local/bin:{}", libexec, path))
        .output()
        .map_err(|e| format!("Install failed: {}", e))?;

    if output.status.success() {
        Ok("Devstack installed successfully".to_string())
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr);
        let stdout = String::from_utf8_lossy(&output.stdout);
        Err(format!("{}{}", stdout, stderr))
    }
}

#[tauri::command]
pub async fn uninstall() -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(|| {
        // Stop all services
        Command::new(crate::services::bins::resolve("podman"))
            .args(["compose", "down"])
            .env("PATH", crate::services::bins::augmented_path())
            .output()
            .ok();

        // Remove podman machine (macOS)
        if cfg!(target_os = "macos") {
            Command::new(crate::services::bins::resolve("podman"))
                .args(["machine", "stop", "devstack"])
                .output()
                .ok();
            Command::new(crate::services::bins::resolve("podman"))
                .args(["machine", "rm", "-f", "devstack"])
                .output()
                .ok();
        }

        Ok("Devstack uninstalled".to_string())
    })
    .await
    .map_err(|e| format!("Task failed: {}", e))?
}
