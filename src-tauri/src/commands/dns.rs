use std::process::Command;

#[tauri::command]
pub fn setup_dns() -> Result<String, String> {
    if cfg!(target_os = "macos") {
        // Configure dnsmasq for .test domains
        let _config_cmd = Command::new("sh")
            .args(["-c", "echo 'address=/.test/127.0.0.1' | sudo tee /usr/local/etc/dnsmasq.d/test.conf"])
            .output()
            .map_err(|e| format!("DNS config failed: {}", e))?;

        let _resolver_cmd = Command::new("sh")
            .args(["-c", "echo 'nameserver 127.0.0.1' | sudo tee /etc/resolver/test"])
            .output()
            .map_err(|e| format!("Resolver config failed: {}", e))?;

        Command::new("brew")
            .args(["services", "restart", "dnsmasq"])
            .output()
            .ok();

        Ok("DNS configured for .test domains".to_string())
    } else {
        Err("DNS setup is only supported on macOS".to_string())
    }
}

#[tauri::command]
pub fn dns_status() -> Result<String, String> {
    let dnsmasq_check = Command::new("brew")
        .args(["services", "list"])
        .output()
        .ok();

    if let Some(output) = dnsmasq_check {
        let stdout = String::from_utf8_lossy(&output.stdout);
        if stdout.contains("dnsmasq") && stdout.contains("started") {
            return Ok("dnsmasq is running".to_string());
        }
    }
    Ok("dnsmasq is not configured".to_string())
}

#[tauri::command]
pub fn remove_dns() -> Result<String, String> {
    if cfg!(target_os = "macos") {
        Command::new("sh")
            .args(["-c", "sudo rm -f /usr/local/etc/dnsmasq.d/test.conf"])
            .output()
            .ok();
        Command::new("sh")
            .args(["-c", "sudo rm -f /etc/resolver/test"])
            .output()
            .ok();
        Command::new("brew")
            .args(["services", "restart", "dnsmasq"])
            .output()
            .ok();
        Ok("DNS configuration removed".to_string())
    } else {
        Err("DNS removal only supported on macOS".to_string())
    }
}
