use std::path::PathBuf;
use std::sync::Mutex;
use serde::{Deserialize, Serialize};
use tauri::State;

#[derive(Debug, Serialize, Deserialize, Clone)]
#[derive(Default)]
pub struct AppSettings {
    pub port_80_enabled: bool,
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
pub async fn toggle_port_80(state: State<'_, SettingsState>, enable: bool) -> Result<String, String> {
    let script = if enable {
        r#"do shell script "
            echo 'rdr pass on lo0 inet proto tcp from any to any port 80 -> 127.0.0.1 port 8080' | /sbin/pfctl -a devstack -f - 2>/dev/null
            /sbin/pfctl -e 2>/dev/null
        " with administrator privileges"#
            .to_string()
    } else {
        r#"do shell script "
            /sbin/pfctl -a devstack -F all 2>/dev/null
        " with administrator privileges"#
            .to_string()
    };

    let output = std::process::Command::new("osascript")
        .args(["-e", &script])
        .output()
        .map_err(|e| format!("Failed to run osascript: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        if stderr.contains("User canceled") || stderr.contains("-128") {
            return Err("Cancelled".to_string());
        }
        return Err(format!("Failed to configure port forwarding: {}", stderr));
    }

    let mut settings = state.0.lock().unwrap();
    settings.port_80_enabled = enable;
    save_settings(&settings);

    if enable {
        Ok("Port 80 forwarding enabled → 8080".to_string())
    } else {
        Ok("Port 80 forwarding disabled. Use port 8080 directly.".to_string())
    }
}
