#![allow(dead_code)]

use std::process::Command;

pub fn is_dnsmasq_running() -> bool {
    let output = Command::new("brew")
        .args(["services", "list"])
        .output()
        .ok();
    match output {
        Some(out) => {
            let stdout = String::from_utf8_lossy(&out.stdout);
            stdout.contains("dnsmasq") && stdout.contains("started")
        }
        None => false,
    }
}

pub fn restart_dnsmasq() -> Result<(), String> {
    Command::new("brew")
        .args(["services", "restart", "dnsmasq"])
        .output()
        .map_err(|e| format!("Failed to restart dnsmasq: {}", e))?;
    Ok(())
}

pub fn test_resolution(domain: &str) -> bool {
    let output = Command::new("ping")
        .args(["-c", "1", "-t", "1", domain])
        .output()
        .ok();
    match output {
        Some(out) => out.status.success(),
        None => false,
    }
}
