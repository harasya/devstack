use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;

#[derive(Serialize, Deserialize, Clone)]
pub struct PortInfo {
    pub service: String,
    pub port: u16,
    pub status: String,
}

fn ports_file() -> PathBuf {
    let home = std::env::var("HOME").unwrap_or_else(|_| "/tmp".to_string());
    let dir = PathBuf::from(home).join(".devstack");
    let _ = fs::create_dir_all(&dir);
    dir.join("ports.json")
}

fn load_ports() -> HashMap<String, u16> {
    let path = ports_file();
    fs::read_to_string(&path)
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_else(default_ports)
}

fn default_ports() -> HashMap<String, u16> {
    let mut m = HashMap::new();
    m.insert("Apache".into(), 8080);
    m.insert("Nginx".into(), 8081);
    m.insert("MySQL".into(), 3307);
    m.insert("MariaDB".into(), 3308);
    m.insert("MongoDB".into(), 27018);
    m.insert("Redis".into(), 6380);
    m.insert("phpMyAdmin".into(), 8082);
    m.insert("Mailpit UI".into(), 8025);
    m.insert("Mailpit SMTP".into(), 1025);
    m
}

fn save_ports(ports: &HashMap<String, u16>) {
    if let Ok(json) = serde_json::to_string_pretty(ports) {
        let _ = fs::write(ports_file(), json);
    }
}

fn check_port_free(port: u16) -> bool {
    std::process::Command::new("lsof")
        .args(["-i", &format!(":{}", port)])
        .output()
        .map(|o| !o.status.success())
        .unwrap_or(true)
}

#[tauri::command]
pub fn list_ports() -> Result<Vec<PortInfo>, String> {
    let ports = load_ports();
    let mut list: Vec<PortInfo> = ports
        .into_iter()
        .map(|(service, port)| PortInfo {
            status: if check_port_free(port) { "free".into() } else { "conflict".into() },
            service,
            port,
        })
        .collect();
    list.sort_by(|a, b| a.service.cmp(&b.service));
    Ok(list)
}

#[tauri::command]
pub fn set_port(service: String, port: u16) -> Result<String, String> {
    let mut ports = load_ports();
    ports.insert(service.clone(), port);
    save_ports(&ports);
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
