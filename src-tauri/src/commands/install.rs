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
pub fn doctor() -> Result<DoctorReport, String> {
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
pub fn install() -> Result<String, String> {
    let script_path = format!("{}/Devstack/scripts/install.sh",
        std::env::var("HOME").unwrap_or_else(|_| "~".to_string()));

    let output = Command::new("bash")
        .arg(&script_path)
        .output()
        .map_err(|e| format!("Install failed: {}", e))?;

    if output.status.success() {
        Ok("Devstack installed successfully".to_string())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

#[tauri::command]
pub fn uninstall() -> Result<String, String> {
    // Stop all services
    Command::new("podman")
        .args(["compose", "down"])
        .output()
        .ok();

    // Remove podman machine (macOS)
    if cfg!(target_os = "macos") {
        Command::new("podman")
            .args(["machine", "stop", "devstack"])
            .output()
            .ok();
        Command::new("podman")
            .args(["machine", "rm", "-f", "devstack"])
            .output()
            .ok();
    }

    Ok("Devstack uninstalled".to_string())
}
