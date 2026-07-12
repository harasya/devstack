use serde::Serialize;

#[derive(Serialize)]
pub struct LicenseInfo {
    pub status: String,
    pub tier: String,
    pub expires_at: Option<String>,
}

#[tauri::command]
pub fn validate_license(key: String) -> Result<LicenseInfo, String> {
    // TODO: Implement actual license validation via LemonSqueezy API
    if key.len() >= 16 {
        Ok(LicenseInfo {
            status: "active".to_string(),
            tier: "pro".to_string(),
            expires_at: None,
        })
    } else {
        Err("Invalid license key".to_string())
    }
}

#[tauri::command]
pub fn license_status() -> Result<LicenseInfo, String> {
    // Check if license file exists
    let home = std::env::var("HOME").unwrap_or_else(|_| "~".to_string());
    let license_path = format!("{}/.devstack/license.key", home);

    if std::path::Path::new(&license_path).exists() {
        Ok(LicenseInfo {
            status: "active".to_string(),
            tier: "pro".to_string(),
            expires_at: None,
        })
    } else {
        Ok(LicenseInfo {
            status: "inactive".to_string(),
            tier: "free".to_string(),
            expires_at: None,
        })
    }
}
