#![allow(dead_code)]

use std::process::Command;

pub fn generate_compose_file(config_path: &str, output_path: &str) -> Result<(), String> {
    let script_path = format!("{}/Devstack/scripts/compose.sh",
        std::env::var("HOME").unwrap_or_else(|_| "~".to_string()));

    let output = Command::new("bash")
        .args([&script_path, output_path, config_path])
        .output()
        .map_err(|e| format!("Failed to generate compose file: {}", e))?;

    if output.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}
