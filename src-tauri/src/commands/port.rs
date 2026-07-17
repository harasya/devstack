use serde::Serialize;

#[derive(Serialize)]
pub struct PortInfo {
    pub service: String,
    pub port: u16,
    pub status: String,
}

#[tauri::command]
pub fn list_ports() -> Result<Vec<PortInfo>, String> {
    Ok(vec![
        PortInfo { service: "Apache".into(), port: 8080, status: "free".into() },
        PortInfo { service: "Nginx".into(), port: 8081, status: "free".into() },
        PortInfo { service: "MySQL".into(), port: 3307, status: "free".into() },
        PortInfo { service: "MariaDB".into(), port: 3308, status: "free".into() },
        PortInfo { service: "MongoDB".into(), port: 27018, status: "free".into() },
        PortInfo { service: "Redis".into(), port: 6380, status: "free".into() },
        PortInfo { service: "phpMyAdmin".into(), port: 8082, status: "free".into() },
        PortInfo { service: "Mailpit UI".into(), port: 8025, status: "free".into() },
        PortInfo { service: "Mailpit SMTP".into(), port: 1025, status: "free".into() },
    ])
}

#[tauri::command]
pub fn set_port(service: String, port: u16) -> Result<String, String> {
    Ok(format!("Port for {} set to {}", service, port))
}

#[derive(Serialize)]
pub struct ConflictInfo {
    pub port: u16,
    pub used_by: String,
}

#[tauri::command]
pub async fn check_conflicts() -> Result<Vec<ConflictInfo>, String> {
    let mut conflicts = Vec::new();
    for port in [80, 443, 3306, 6379, 27017] {
        let output = std::process::Command::new("lsof")
            .args(["-i", &format!(":{}", port), "-F", "c"])
            .output();

        if let Ok(out) = output {
            let stdout = String::from_utf8_lossy(&out.stdout);
            if !stdout.is_empty() {
                let process = stdout
                    .lines()
                    .find(|l| l.starts_with('c'))
                    .unwrap_or("cunknown")
                    .trim_start_matches('c');
                conflicts.push(ConflictInfo {
                    port,
                    used_by: process.to_string(),
                });
            }
        }
    }
    Ok(conflicts)
}
