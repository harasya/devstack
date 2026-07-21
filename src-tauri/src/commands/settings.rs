use std::path::PathBuf;
use std::sync::Mutex;
use serde::{Deserialize, Serialize};
use tauri::State;

/// Resolve a node-related bin (npm/npx/node) from the user's nvm install.
/// GUI apps don't inherit the shell PATH, so `Command::new("npm")` fails with
/// "No such file or directory". We locate it under ~/.nvm/versions/node/<ver>/bin.
fn resolve_bin(name: &str) -> String {
    let home = dirs::home_dir().unwrap_or_else(|| PathBuf::from("/Users/harasya"));
    let nvm_root = home.join(".nvm").join("versions").join("node");
    if let Ok(entries) = std::fs::read_dir(&nvm_root) {
        // pick the highest version directory
        let mut versions: Vec<String> = entries
            .filter_map(|e| e.ok())
            .filter(|e| e.path().is_dir())
            .filter_map(|e| e.file_name().into_string().ok())
            .collect();
        versions.sort();
        if let Some(latest) = versions.last() {
            let bin = nvm_root.join(latest).join("bin").join(name);
            if bin.exists() {
                return bin.to_string_lossy().to_string();
            }
        }
    }
    // fall back to bare name (rely on whatever PATH the launcher has)
    name.to_string()
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[derive(Default)]
pub struct AppSettings {
    pub port_80_enabled: bool,
    #[serde(default)]
    pub vscode_pat: String,
}

fn settings_file() -> PathBuf {
    let home = dirs::home_dir().unwrap_or_else(|| PathBuf::from("/Users/harasya"));
    home.join(".devstack").join("settings.json")
}

fn load_settings() -> AppSettings {
    let path = settings_file();
    std::fs::read_to_string(&path)
        .ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

fn save_settings(settings: &AppSettings) {
    if let Ok(json) = serde_json::to_string_pretty(settings) {
        let path = settings_file();
        if let Some(dir) = path.parent() {
            let _ = std::fs::create_dir_all(dir);
        }
        let _ = std::fs::write(&path, json);
    }
}

pub struct SettingsState(pub Mutex<AppSettings>);

impl SettingsState {
    pub fn new() -> Self {
        Self(Mutex::new(load_settings()))
    }
}

#[tauri::command]
pub fn get_port_80_enabled(state: State<SettingsState>) -> bool {
    state.0.lock().unwrap().port_80_enabled
}

#[tauri::command]
pub fn get_vscode_pat(state: State<SettingsState>) -> String {
    state.0.lock().unwrap().vscode_pat.clone()
}

#[tauri::command]
pub fn set_vscode_pat(state: State<SettingsState>, pat: String) -> Result<String, String> {
    let mut settings = state.0.lock().unwrap();
    settings.vscode_pat = pat;
    save_settings(&settings);
    Ok("PAT saved".to_string())
}

#[tauri::command]
pub async fn build_extension() -> Result<String, String> {
    let home = dirs::home_dir().unwrap_or_default();
    let ext_dir = home.join("Devstack").join("vscode-extension");

    if !ext_dir.exists() {
        return Err("vscode-extension/ not found".to_string());
    }

    // Run npm install first
    let install = std::process::Command::new(resolve_bin("npm"))
        .args(["install"])
        .current_dir(&ext_dir)
        .output()
        .map_err(|e| format!("npm install failed: {}", e))?;

    if !install.status.success() {
        let stderr = String::from_utf8_lossy(&install.stderr);
        return Err(format!("npm install error: {}", stderr));
    }

    // Run tsc compile
    let compile = std::process::Command::new(resolve_bin("npx"))
        .args(["tsc", "-p", "./"])
        .current_dir(&ext_dir)
        .output()
        .map_err(|e| format!("tsc compile failed: {}", e))?;

    if !compile.status.success() {
        let stderr = String::from_utf8_lossy(&compile.stderr);
        return Err(format!("Compile error: {}", stderr));
    }

    // Package VSIX
    let vsix = std::process::Command::new(resolve_bin("npx"))
        .args(["--yes", "@vscode/vsce", "package", "--allow-missing-repository", "-o", "ai-profiles-devstack.vsix"])
        .current_dir(&ext_dir)
        .output()
        .map_err(|e| format!("vsce package failed: {}", e))?;

    if !vsix.status.success() {
        let stderr = String::from_utf8_lossy(&vsix.stderr);
        return Err(format!("Package error: {}", stderr));
    }

    let output = String::from_utf8_lossy(&vsix.stdout).to_string();
    Ok(format!("✅ Build sukses!\n\n{}", output))
}

#[tauri::command]
pub async fn publish_extension(state: State<'_, SettingsState>) -> Result<String, String> {
    let home = dirs::home_dir().unwrap_or_default();
    let ext_dir = home.join("Devstack").join("vscode-extension");

    let pat = state.0.lock().unwrap().vscode_pat.clone();
    if pat.is_empty() {
        return Err("Open VSX token belum diatur. Settings → VS Code Extension → isi token.".to_string());
    }

    // Auto bump patch version di package.json sebelum publish
    let pkg_path = ext_dir.join("package.json");
    let pkg_content = std::fs::read_to_string(&pkg_path)
        .map_err(|e| format!("Gagal baca package.json: {}", e))?;
    let mut pkg_json: serde_json::Value = serde_json::from_str(&pkg_content)
        .map_err(|e| format!("Gagal parse package.json: {}", e))?;

    if let Some(ver) = pkg_json.get("version").and_then(|v| v.as_str()) {
        let parts: Vec<&str> = ver.split('.').collect();
        if parts.len() == 3 {
            let major: u32 = parts[0].parse().unwrap_or(1);
            let minor: u32 = parts[1].parse().unwrap_or(0);
            let patch: u32 = parts[2].parse().unwrap_or(0);
            let new_ver = format!("{}.{}.{}", major, minor, patch + 1);
            pkg_json["version"] = serde_json::Value::String(new_ver.clone());
            let updated = serde_json::to_string_pretty(&pkg_json)
                .map_err(|e| format!("Serialize error: {}", e))?;
            std::fs::write(&pkg_path, &updated)
                .map_err(|e| format!("Gagal write package.json: {}", e))?;
        }
    }

    // Build first
    let install = std::process::Command::new(resolve_bin("npm"))
        .args(["install"])
        .current_dir(&ext_dir)
        .output()
        .map_err(|e| format!("npm install failed: {}", e))?;

    if !install.status.success() {
        return Err("npm install gagal".to_string());
    }

    let compile = std::process::Command::new(resolve_bin("npx"))
        .args(["tsc", "-p", "./"])
        .current_dir(&ext_dir)
        .output()
        .map_err(|e| format!("tsc compile failed: {}", e))?;

    if !compile.status.success() {
        return Err("Compile gagal".to_string());
    }

    // Build VSIX
    let vsix_result = std::process::Command::new(resolve_bin("npx"))
        .args(["--yes", "@vscode/vsce", "package", "--allow-missing-repository", "-o", "ai-profiles-devstack.vsix"])
        .current_dir(&ext_dir)
        .output()
        .map_err(|e| format!("vsce package failed: {}", e))?;

    if !vsix_result.status.success() {
        let stderr = String::from_utf8_lossy(&vsix_result.stderr);
        return Err(format!("Package error: {}", stderr));
    }

    // Dapetin version baru untuk output
    let new_version = pkg_json.get("version").and_then(|v| v.as_str()).unwrap_or("?");

    // Publish ke Open VSX
    let publish = std::process::Command::new(resolve_bin("npx"))
        .args(["--yes", "ovsx", "publish", "ai-profiles-devstack.vsix", "-p", &pat])
        .current_dir(&ext_dir)
        .output()
        .map_err(|e| format!("ovsx publish failed: {}", e))?;

    if !publish.status.success() {
        let stderr = String::from_utf8_lossy(&publish.stderr);
        return Err(format!("Publish error: {}", stderr));
    }

    let output = String::from_utf8_lossy(&publish.stdout).to_string();
    Ok(format!("🚀 Published v{} ke Open VSX!\n\n{}", new_version, output))
}

#[tauri::command]
pub async fn toggle_port_80(state: State<'_, SettingsState>, enable: bool) -> Result<String, String> {
    let result = if enable {
        crate::services::sudo::sudo_run(
            "echo 'rdr pass on lo0 inet proto tcp from any to any port 80 -> 127.0.0.1 port 8080' | sudo /sbin/pfctl -a devstack -f -"
        )?;
        let _ = crate::services::sudo::sudo_run("sudo /sbin/pfctl -e");
        Ok(())
    } else {
        crate::services::sudo::sudo_run("sudo /sbin/pfctl -a devstack -F all").map(|_| ())
    };
    match result {
        Ok(_) => {
            let mut settings = state.0.lock().unwrap();
            settings.port_80_enabled = enable;
            save_settings(&settings);
            if enable {
                Ok("Port 80 forwarding enabled → 8080".to_string())
            } else {
                Ok("Port 80 forwarding disabled. Use port 8080 directly.".to_string())
            }
        }
        Err(e) => Err(e),
    }
}
