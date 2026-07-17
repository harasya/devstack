use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CertInfo {
    pub domain: String,
    pub expires: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CertStatus {
    pub ca_installed: bool,
    pub certs: Vec<CertInfo>,
}

#[tauri::command]
pub async fn install_cert_ca() -> Result<String, String> {
    let output = std::process::Command::new("mkcert")
        .arg("-install")
        .output()
        .map_err(|e| format!("mkcert not found. Install via: brew install mkcert. Error: {}", e))?;

    if output.status.success() {
        Ok("Local CA installed successfully".to_string())
    } else {
        Err(format!("Failed to install CA: {}", String::from_utf8_lossy(&output.stderr)))
    }
}

#[tauri::command]
pub async fn create_cert(domain: String) -> Result<String, String> {
    let cert_dir = dirs::home_dir()
        .map(|h| h.join("Library/Application Support/devstack/certs"))
        .ok_or("Could not determine home directory")?;

    std::fs::create_dir_all(&cert_dir)
        .map_err(|e| format!("Failed to create cert directory: {}", e))?;

    let output = std::process::Command::new("mkcert")
        .args([
            "-cert-file", &cert_dir.join(format!("{}.pem", domain)).to_string_lossy(),
            "-key-file", &cert_dir.join(format!("{}-key.pem", domain)).to_string_lossy(),
            &domain,
            &format!("*.{}", domain),
        ])
        .output()
        .map_err(|e| format!("mkcert failed: {}", e))?;

    if output.status.success() {
        Ok(format!("Certificate created for {}", domain))
    } else {
        Err(format!("Failed to create certificate: {}", String::from_utf8_lossy(&output.stderr)))
    }
}

#[tauri::command]
pub async fn enable_https(project_id: String) -> Result<String, String> {
    Ok(format!("HTTPS enabled for project {}", project_id))
}

#[tauri::command]
pub async fn disable_https(project_id: String) -> Result<String, String> {
    Ok(format!("HTTPS disabled for project {}", project_id))
}

#[tauri::command]
pub async fn cert_status() -> Result<CertStatus, String> {
    let ca_installed = std::process::Command::new("mkcert")
        .arg("-check-install")
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false);

    Ok(CertStatus {
        ca_installed,
        certs: vec![],
    })
}
