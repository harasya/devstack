use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::process::Command;

fn profiles_path() -> PathBuf {
    let home = dirs::home_dir().unwrap_or_default();
    home.join(".ai-profiles").join("profiles.json")
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AiProfile {
    pub id: String,
    pub name: String,
    pub provider: String,
    pub api_key: String,
    pub model_id: String,
    pub model_name: String,
    pub base_url: Option<String>,
    pub project_path: Option<String>,
    pub notes: Option<String>,
    pub created_at: i64,
    pub last_used: Option<f64>,
    pub custom_provider_name: Option<String>,
    pub custom_env_var_name: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub models: Option<Vec<String>>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DetectedConfig {
    pub id: String,
    pub name: String,
    pub provider: Option<String>,
    pub provider_name: String,
    pub api_key: String,
    pub model_id: Option<String>,
    pub model_name: Option<String>,
    pub source: String,
    pub has_provider_info: bool,
    pub mcp_servers: Vec<String>,
    pub agents: Vec<String>,
}

fn read_profiles() -> Vec<AiProfile> {
    let path = profiles_path();
    if !path.exists() {
        if let Some(parent) = path.parent() {
            let _ = fs::create_dir_all(parent);
        }
        return vec![];
    }
    let content = match fs::read_to_string(&path) {
        Ok(c) => c,
        Err(_) => return vec![],
    };
    // Jika file kosong atau hanya "[]", kembalikan vec kosong
    if content.trim().is_empty() || content.trim() == "[]" {
        return vec![];
    }
    let mut profiles: Vec<AiProfile> = serde_json::from_str(&content).unwrap_or_default();
    // Backward compat: migrate old profiles that have model_id but no models
    let mut changed = false;
    for p in &mut profiles {
        if p.models.is_none() && !p.model_id.is_empty() {
            p.models = Some(vec![p.model_id.clone()]);
            changed = true;
        }
        if p.models.is_none() {
            p.models = Some(vec![]);
            changed = true;
        }
    }
    if changed {
        let _ = write_profiles(&profiles);
    }
    profiles
}

fn write_profiles(profiles: &[AiProfile]) -> Result<(), String> {
    let path = profiles_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Failed to create dir: {}", e))?;
    }
    let json = serde_json::to_string_pretty(profiles).map_err(|e| format!("Serialize error: {}", e))?;
    fs::write(&path, &json).map_err(|e| format!("Write error: {}", e))?;
    Ok(())
}

#[tauri::command]
pub fn list_profiles() -> Result<Vec<AiProfile>, String> {
    Ok(read_profiles())
}

#[tauri::command]
pub fn add_profile(profile: AiProfile) -> Result<Vec<AiProfile>, String> {
    let mut profiles = read_profiles();
    profiles.push(profile);
    write_profiles(&profiles)?;
    Ok(profiles)
}

#[tauri::command]
pub fn update_profile(profile: AiProfile) -> Result<Vec<AiProfile>, String> {
    let mut profiles = read_profiles();
    if let Some(idx) = profiles.iter().position(|p| p.id == profile.id) {
        profiles[idx] = profile;
    }
    write_profiles(&profiles)?;
    Ok(profiles)
}

#[tauri::command]
pub fn delete_profile(id: String) -> Result<Vec<AiProfile>, String> {
    let mut profiles = read_profiles();
    profiles.retain(|p| p.id != id);
    write_profiles(&profiles)?;
    Ok(profiles)
}

#[tauri::command]
pub async fn launch_opencode(profile: AiProfile) -> Result<String, String> {
    let env_var_name = match profile.provider.as_str() {
        "anthropic" => "ANTHROPIC_API_KEY",
        "openai" => "OPENAI_API_KEY",
        "google" => "GOOGLE_API_KEY",
        "deepseek" => "DEEPSEEK_API_KEY",
        "groq" => "GROQ_API_KEY",
        "together" => "TOGETHER_API_KEY",
        "custom" => &profile.custom_env_var_name.clone().unwrap_or_default(),
        _ => "",
    };

    let mut script = String::from("#!/bin/zsh\n\n");

    if let Some(ref path) = profile.project_path {
        if !path.is_empty() {
            script.push_str(&format!("cd \"{}\"\n", path));
        }
    }

    if !env_var_name.is_empty() {
        script.push_str(&format!("export {}='{}'\n", env_var_name, profile.api_key.replace('\'', "'\\''")));
    }

    let config_json = serde_json::json!({
        "model": profile.model_id,
        "provider": {
            profile.provider.as_str(): {
                "options": {
                    "apiKey": profile.api_key,
                }
            }
        }
    });
    let config_str = config_json.to_string();
    script.push_str(&format!("export OPENCODE_CONFIG_CONTENT='{}'\n", config_str.replace('\'', "'\\''")));
    script.push_str(&format!("echo -n \"\\033]0;{} — opencode\\007\"\n", profile.name));
    script.push_str("exec opencode \"$@\"\n");

    let tmp_dir = std::env::temp_dir();
    let script_name = format!("ai-{}.sh", &profile.id[..8.min(profile.id.len())]);
    let script_path = tmp_dir.join(&script_name);

    fs::write(&script_path, &script).map_err(|e| format!("Failed to write script: {}", e))?;

    let _ = Command::new("chmod")
        .args(["755", &script_path.to_string_lossy()])
        .output();

    let output = Command::new("open")
        .args(["-a", "Terminal", &script_path.to_string_lossy()])
        .output()
        .map_err(|e| format!("Failed to launch Terminal: {}", e))?;

    if output.status.success() {
        Ok(format!("Launched {}", profile.name))
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr).to_string();
        Err(format!("Launch failed: {}", stderr))
    }
}

#[tauri::command]
pub fn scan_configs() -> Result<Vec<DetectedConfig>, String> {
    let home = dirs::home_dir().unwrap_or_default();
    let mut configs = Vec::new();

    let config_paths = vec![
        home.join(".config").join("opencode").join("opencode.json"),
        home.join(".config").join("opencode").join("opencode.jsonc"),
        home.join("opencode.json"),
        home.join("opencode.jsonc"),
        home.join(".opencode").join("opencode.json"),
    ];

    for path in &config_paths {
        if path.exists() {
            if let Some(config) = parse_config_file(path) {
                configs.push(config);
            }
        }
    }

    let scan_dirs = vec![
        home.join("Projects"),
        home.join("External Data").join("Projects"),
        home.join("Developer"),
    ];

    for dir in &scan_dirs {
        if dir.exists() {
            let _ = scan_dir_recursive(dir, &mut configs, 0, 6);
        }
    }

    let env_keys = [
        ("ANTHROPIC_API_KEY", "anthropic"),
        ("OPENAI_API_KEY", "openai"),
        ("GOOGLE_API_KEY", "google"),
        ("DEEPSEEK_API_KEY", "deepseek"),
        ("GROQ_API_KEY", "groq"),
        ("TOGETHER_API_KEY", "together"),
    ];

    for (var_name, provider) in &env_keys {
        if let Ok(val) = std::env::var(var_name) {
            if !val.is_empty() {
                let id = format!("env-{}-{}", provider, &val[..8.min(val.len())]);
                configs.push(DetectedConfig {
                    id,
                    name: format!("{} (env)", provider),
                    provider: Some(provider.to_string()),
                    provider_name: provider.to_string(),
                    api_key: val,
                    model_id: None,
                    model_name: None,
                    source: format!("Environment: {}", var_name),
                    has_provider_info: true,
                    mcp_servers: vec![],
                    agents: vec![],
                });
            }
        }
    }

    Ok(configs)
}

fn scan_dir_recursive(dir: &PathBuf, configs: &mut Vec<DetectedConfig>, depth: usize, max_depth: usize) -> Result<(), String> {
    if depth > max_depth {
        return Ok(());
    }
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_dir() {
                if !path.file_name().is_none_or(|n| n.to_string_lossy().starts_with('.')) {
                    let _ = scan_dir_recursive(&path, configs, depth + 1, max_depth);
                }
            } else if path.file_name().is_some_and(|n| n == "opencode.json" || n == "opencode.jsonc") {
                if let Some(config) = parse_config_file(&path) {
                    configs.push(config);
                }
            }
        }
    }
    Ok(())
}

// ── OpenCode import ──────────────────────────────────────────────────────────
// Reads OpenCode config + auth and imports each provider as an AiProfile.

#[tauri::command]
pub fn import_all_from_opencode() -> Result<Vec<AiProfile>, String> {
    let opencode_config_path = || -> PathBuf {
        let home = dirs::home_dir().unwrap_or_default();
        home.join(".config").join("opencode").join("opencode.jsonc")
    };
    let opencode_auth_path = || -> PathBuf {
        let home = dirs::home_dir().unwrap_or_default();
        home.join(".local").join("share").join("opencode").join("auth.json")
    };

    let config_path = opencode_config_path();
    let auth_path = opencode_auth_path();
    let mut profiles = read_profiles();
    let mut added = 0;

    let config_content = if config_path.exists() {
        fs::read_to_string(&config_path).map_err(|e| format!("Gagal baca config: {}", e))?
    } else {
        return Ok(profiles);
    };

    let config_json: serde_json::Value =
        serde_json::from_str(&config_content).map_err(|e| format!("Gagal parse config: {}", e))?;

    let auth_content = if auth_path.exists() {
        fs::read_to_string(&auth_path).ok()
    } else {
        None
    };

    let auth_json: Option<serde_json::Value> = auth_content.and_then(|c| serde_json::from_str(&c).ok());

    if let Some(providers) = config_json.get("provider").and_then(|v| v.as_object()) {
        for (provider_key, provider_config) in providers {
            let name = provider_config
                .get("name")
                .and_then(|v| v.as_str())
                .unwrap_or(provider_key);

            let all_models: Vec<String> = provider_config
                .get("models")
                .and_then(|v| v.as_object())
                .map(|m| m.keys().cloned().collect())
                .unwrap_or_default();

            let model_id = all_models
                .first()
                .map(|k| format!("{}/{}", provider_key, k))
                .unwrap_or_default();

            let model_name = if all_models.is_empty() {
                name.to_string()
            } else {
                all_models.join(", ")
            };

            let models_field = if all_models.is_empty() {
                None
            } else {
                Some(all_models.iter().map(|m| format!("{}/{}", provider_key, m)).collect())
            };

            let api_key = auth_json
                .as_ref()
                .and_then(|a| a.get(provider_key))
                .and_then(|entry| entry.get("key"))
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string();

            let exists = profiles.iter().any(|p| p.provider == *provider_key);

            if !exists {
                let now = std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .unwrap_or_default()
                    .as_millis() as i64;

                profiles.push(AiProfile {
                    id: format!("import-{}-{}", provider_key, now),
                    name: name.to_string(),
                    provider: provider_key.clone(),
                    api_key: api_key.clone(),
                    model_id: model_id.clone(),
                    model_name: model_name.clone(),
                    base_url: None,
                    project_path: None,
                    notes: None,
                    created_at: now,
                    last_used: None,
                    custom_provider_name: None,
                    custom_env_var_name: None,
                    models: models_field.clone(),
                });
                added += 1;
            }
        }
    }

    if added > 0 {
        write_profiles(&profiles)?;
    }

    Ok(profiles)
}

// ── Model Info ─────────────────────────────────────────────────────────────
// Fetches available models from `opencode models --verbose` command.

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ModelInfo {
    pub id: String,
    pub provider_id: String,
    pub name: String,
    pub family: String,
    pub status: String,
    pub cost_input: f64,
    pub cost_output: f64,
    pub context: Option<u64>,
    pub input_limit: Option<u64>,
    pub output_limit: Option<u64>,
}

#[tauri::command]
pub fn fetch_models() -> Result<Vec<ModelInfo>, String> {
    // Cari binary opencode di beberapa lokasi umum
    let candidates = [
        "/opt/homebrew/bin/opencode",
        "/usr/local/bin/opencode",
        "/usr/bin/opencode",
    ];

    let opencode_path = candidates
        .iter()
        .find(|p| std::path::Path::new(p).exists())
        .ok_or_else(|| "opencode binary not found".to_string())?;

    let output = Command::new(opencode_path)
        .args(["models", "--verbose"])
        .output()
        .map_err(|e| format!("Failed to run opencode models: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("opencode models failed: {}", stderr));
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut models: Vec<ModelInfo> = Vec::new();

    for line in stdout.lines() {
        let line = line.trim();
        if line.is_empty() {
            continue;
        }
        // opencode models --verbose outputs JSON-per-line
        if let Ok(val) = serde_json::from_str::<serde_json::Value>(line) {
            let id = val.get("id").and_then(|v| v.as_str()).unwrap_or("").to_string();
            let provider_id = val.get("providerID").and_then(|v| v.as_str()).unwrap_or("").to_string();
            let name = val.get("name").and_then(|v| v.as_str()).unwrap_or("").to_string();
            let family = val.get("family").and_then(|v| v.as_str()).unwrap_or("").to_string();
            let status = val.get("status").and_then(|v| v.as_str()).unwrap_or("").to_string();

            let cost_input = val
                .get("cost")
                .and_then(|c| c.get("input"))
                .and_then(|v| v.as_f64())
                .unwrap_or(0.0);
            let cost_output = val
                .get("cost")
                .and_then(|c| c.get("output"))
                .and_then(|v| v.as_f64())
                .unwrap_or(0.0);

            let context = val.get("limit").and_then(|l| l.get("context")).and_then(|v| v.as_u64());
            let input_limit = val.get("limit").and_then(|l| l.get("input")).and_then(|v| v.as_u64());
            let output_limit = val.get("limit").and_then(|l| l.get("output")).and_then(|v| v.as_u64());

            models.push(ModelInfo {
                id,
                provider_id,
                name,
                family,
                status,
                cost_input,
                cost_output,
                context,
                input_limit,
                output_limit,
            });
        }
    }

    Ok(models)
}

fn parse_config_file(path: &PathBuf) -> Option<DetectedConfig> {
    let content = fs::read_to_string(path).ok()?;
    let json: serde_json::Value = serde_json::from_str(&content).ok()?;

    let model_id = json.get("model").and_then(|v| v.as_str()).map(|s| s.to_string());
    let mcp_servers: Vec<String> = json.get("mcp")
        .and_then(|v| v.as_object())
        .map(|obj| obj.keys().cloned().collect())
        .unwrap_or_default();
    let agents: Vec<String> = json.get("agent")
        .and_then(|v| v.as_object())
        .map(|obj| obj.keys().cloned().collect())
        .unwrap_or_default();

    if let Some(providers) = json.get("provider").and_then(|v| v.as_object()) {
        for (provider_name, provider_config) in providers {
            if let Some(options) = provider_config.get("options").and_then(|v| v.as_object()) {
                if let Some(api_key) = options.get("apiKey").and_then(|v| v.as_str()) {
                    if !api_key.is_empty() {
                        let id = format!("config-{}-{}", provider_name, &api_key[..8.min(api_key.len())]);
                        let name = path.file_stem().and_then(|n| n.to_str()).unwrap_or("config").to_string();
                        let model_name = model_id.as_ref().and_then(|m| m.split('/').next_back()).map(|s| s.to_string());

                        return Some(DetectedConfig {
                            id,
                            name,
                            provider: Some(provider_name.clone()),
                            provider_name: provider_name.clone(),
                            api_key: api_key.to_string(),
                            model_id: model_id.clone(),
                            model_name,
                            source: format!("File: {}", path.display()),
                            has_provider_info: true,
                            mcp_servers: mcp_servers.clone(),
                            agents: agents.clone(),
                        });
                    }
                }
            }
        }
    }

    if !mcp_servers.is_empty() || !agents.is_empty() {
        let id = format!("config-info-{}", path.file_stem().and_then(|n| n.to_str()).unwrap_or("unknown"));
        return Some(DetectedConfig {
            id,
            name: path.file_stem().and_then(|n| n.to_str()).unwrap_or("config").to_string(),
            provider: None,
            provider_name: "unknown".to_string(),
            api_key: String::new(),
            model_id: model_id.clone(),
            model_name: model_id.as_ref().and_then(|m| m.split('/').next_back()).map(|s| s.to_string()),
            source: format!("File: {}", path.display()),
            has_provider_info: false,
            mcp_servers,
            agents,
        });
    }

    None
}
