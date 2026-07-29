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
pub async fn enable_https(project_id: String, domain: String) -> Result<String, String> {
    // 1. Generate certificate
    create_cert(domain.clone()).await?;

    // 2. Get web server config path
    let cert_dir = dirs::home_dir()
        .map(|h| h.join("Library/Application Support/devstack/certs"))
        .ok_or("Could not determine home directory")?;

    let cert_path = cert_dir.join(format!("{}.pem", domain));
    let key_path = cert_dir.join(format!("{}-key.pem", domain));

    // 3. Create SSL config snippet and mount to Apache/Nginx container
    let podman = crate::services::bins::resolve("podman");

    // Try Apache first, then Nginx
    let apache_check = std::process::Command::new(&podman)
        .args(["exec", "apache", "echo", "ok"])
        .output();

    if apache_check.map(|o| o.status.success()).unwrap_or(false) {
        // Apache: add SSL vhost
        let vhost_content = format!(
            "<VirtualHost *:443>\n\
             ServerName {}\n\
             SSLEngine on\n\
             SSLCertificateFile {}\n\
             SSLCertificateKeyFile {}\n\
             DocumentRoot /var/www/html/{}\n\
             </VirtualHost>\n",
            domain,
            cert_path.display(),
            key_path.display(),
            project_id
        );

        // Write vhost file inside Apache container
        let write_cmd = format!("echo '{}' > /etc/apache2/sites-enabled/{}.conf && apachectl -k graceful", 
            vhost_content.replace('\'', "'\\''"), project_id);
        
        std::process::Command::new(&podman)
            .args(["exec", "apache", "sh", "-c", &write_cmd])
            .output()
            .map_err(|e| format!("Failed to configure Apache HTTPS: {}", e))?;
    } else {
        // Nginx: add SSL server block
        let nginx_content = format!(
            "server {{\n\
             listen 443 ssl;\n\
             server_name {};\n\
             ssl_certificate {};\n\
             ssl_certificate_key {};\n\
             root /usr/share/nginx/html/{};\n\
             }}\n",
            domain,
            cert_path.display(),
            key_path.display(),
            project_id
        );

        let write_cmd = format!("echo '{}' > /etc/nginx/conf.d/{}.conf && nginx -s reload",
            nginx_content.replace('\'', "'\\''"), project_id);

        std::process::Command::new(&podman)
            .args(["exec", "nginx", "sh", "-c", &write_cmd])
            .output()
            .map_err(|e| format!("Failed to configure Nginx HTTPS: {}", e))?;
    }

    Ok(format!("HTTPS enabled for project {}", project_id))
}

#[tauri::command]
pub async fn disable_https(project_id: String) -> Result<String, String> {
    let podman = crate::services::bins::resolve("podman");

    // Remove Apache vhost
    let _ = std::process::Command::new(&podman)
        .args(["exec", "apache", "sh", "-c", &format!("rm -f /etc/apache2/sites-enabled/{}.conf && apachectl -k graceful", project_id)])
        .output();

    // Remove Nginx config
    let _ = std::process::Command::new(&podman)
        .args(["exec", "nginx", "sh", "-c", &format!("rm -f /etc/nginx/conf.d/{}.conf && nginx -s reload", project_id)])
        .output();

    Ok(format!("HTTPS disabled for project {}", project_id))
}

#[tauri::command]
pub async fn cert_status() -> Result<CertStatus, String> {
    let ca_installed = std::process::Command::new("mkcert")
        .arg("-check-install")
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false);

    // List existing certs
    let cert_dir = dirs::home_dir()
        .map(|h| h.join("Library/Application Support/devstack/certs"))
        .unwrap_or_default();

    let mut certs = Vec::new();
    if let Ok(entries) = std::fs::read_dir(&cert_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().map(|e| e == "pem").unwrap_or(false) {
                let domain = path.file_stem()
                    .map(|s| s.to_string_lossy().to_string())
                    .unwrap_or_default();
                if !domain.ends_with("-key") {
                    // Check expiry via openssl
                    let expiry = std::process::Command::new("openssl")
                        .args(["x509", "-enddate", "-noout", "-in", path.to_string_lossy().as_ref()])
                        .output()
                        .ok()
                        .and_then(|o| {
                            let s = String::from_utf8_lossy(&o.stdout);
                            s.split('=').nth(1).map(|d| d.trim().to_string())
                        })
                        .unwrap_or_else(|| "unknown".to_string());
                    certs.push(CertInfo { domain, expires: expiry });
                }
            }
        }
    }

    Ok(CertStatus { ca_installed, certs })
}
