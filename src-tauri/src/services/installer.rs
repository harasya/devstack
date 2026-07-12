#![allow(dead_code)]

use std::process::Command;

pub fn install_homebrew() -> Result<(), String> {
    let output = Command::new("sh")
        .args([
            "-c",
            "NONINTERACTIVE=1 /bin/bash -c \"$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\"",
        ])
        .output()
        .map_err(|e| format!("Failed to install Homebrew: {}", e))?;

    if output.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

pub fn install_podman() -> Result<(), String> {
    let output = Command::new("brew")
        .args(["install", "podman", "podman-compose"])
        .output()
        .map_err(|e| format!("Failed to install Podman: {}", e))?;

    if output.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

pub fn install_dnsmasq() -> Result<(), String> {
    let output = Command::new("brew")
        .args(["install", "dnsmasq"])
        .output()
        .map_err(|e| format!("Failed to install dnsmasq: {}", e))?;

    if output.status.success() {
        // Configure .test domain resolution
        Command::new("sh")
            .args(["-c", "echo 'address=/.test/127.0.0.1' | sudo tee /usr/local/etc/dnsmasq.d/test.conf"])
            .output()
            .ok();
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}
