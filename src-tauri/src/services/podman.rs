#![allow(dead_code)]

use std::process::Command;

pub fn ensure_machine_running() -> Result<(), String> {
    let info = Command::new(crate::services::bins::resolve("podman"))
        .args(["machine", "info", "--format", "json"])
        .output();

    match info {
        Ok(output) => {
            let stdout = String::from_utf8_lossy(&output.stdout);
            if stdout.contains("\"Running\": true") {
                return Ok(());
            }

            // Machine exists but not running
            if stdout.contains("devstack") {
                Command::new(crate::services::bins::resolve("podman"))
                    .args(["machine", "start", "devstack"])
                    .output()
                    .map_err(|e| format!("Failed to start VM: {}", e))?;
            }
            Ok(())
        }
        Err(_) => {
            // Machine not initialized
            let ram_gb = get_recommended_ram();
            let cpus = get_recommended_cpus();

            Command::new(crate::services::bins::resolve("podman"))
                .args([
                    "machine", "init",
                    "--cpus", &cpus.to_string(),
                    "--memory", &format!("{}", ram_gb * 1024),
                    "--disk-size", "50",
                    "devstack",
                ])
                .output()
                .map_err(|e| format!("Failed to init VM: {}", e))?;

            Command::new(crate::services::bins::resolve("podman"))
                .args(["machine", "start", "devstack"])
                .output()
                .map_err(|e| format!("Failed to start VM: {}", e))?;

            Ok(())
        }
    }
}

fn get_recommended_ram() -> u32 {
    #[cfg(target_os = "macos")]
    {
        let output = Command::new("sysctl")
            .args(["-n", "hw.memsize"])
            .output()
            .ok();
        if let Some(out) = output {
            let total = String::from_utf8_lossy(&out.stdout)
                .trim()
                .parse::<f64>()
                .unwrap_or(16_000_000_000.0);
            return (total / 4.0 / 1024.0 / 1024.0 / 1024.0) as u32;
        }
    }
    4
}

fn get_recommended_cpus() -> u32 {
    #[cfg(target_os = "macos")]
    {
        let output = Command::new("sysctl")
            .args(["-n", "hw.ncpu"])
            .output()
            .ok();
        if let Some(out) = output {
            let cpus = String::from_utf8_lossy(&out.stdout)
                .trim()
                .parse::<u32>()
                .unwrap_or(8);
            return (cpus / 2).max(2);
        }
    }
    4
}
