use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

// ── Paths ────────────────────────────────────────────────────────────────────

fn opencode_config_path() -> PathBuf {
    let home = dirs::home_dir().unwrap_or_default();
    home.join(".config").join("opencode").join("opencode.jsonc")
}

fn opencode_auth_path() -> PathBuf {
    let home = dirs::home_dir().unwrap_or_default();
    home.join(".local").join("share").join("opencode").join("auth.json")
}

// ── Types ────────────────────────────────────────────────────────────────────

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct OpenCodeSettings {
    pub default_agent: Option<String>,
    pub lsp: Option<bool>,
    pub formatter: Option<bool>,
    pub compaction: Option<CompactionSettings>,
    pub tool_output: Option<ToolOutputSettings>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CompactionSettings {
    pub auto: Option<bool>,
    pub prune: Option<bool>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ToolOutputSettings {
    pub max_lines: Option<u32>,
    pub max_bytes: Option<u32>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ProviderConfig {
    pub name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub npm: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub options: Option<ProviderOptions>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub models: Option<std::collections::HashMap<String, ModelConfig>>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ProviderOptions {
    #[serde(rename = "baseURL", skip_serializing_if = "Option::is_none")]
    pub base_url: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ModelConfig {
    pub name: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct McpConfigEntry {
    #[serde(rename = "type")]
    pub type_field: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub command: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub url: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub enabled: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub env: Option<std::collections::HashMap<String, String>>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct OpenCodeConfig {
    #[serde(rename = "$schema", skip_serializing_if = "Option::is_none")]
    pub schema: Option<String>,
    #[serde(flatten)]
    pub settings: OpenCodeSettings,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub provider: Option<std::collections::HashMap<String, ProviderConfig>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mcp: Option<std::collections::HashMap<String, McpConfigEntry>>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AuthEntry {
    #[serde(rename = "type")]
    pub type_field: String,
    pub key: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct OpenCodeData {
    pub config: OpenCodeConfig,
    pub auth: std::collections::HashMap<String, AuthEntry>,
}

// ── Command: read ────────────────────────────────────────────────────────────

#[tauri::command]
pub fn read_opencode_data() -> Result<OpenCodeData, String> {
    let config_path = opencode_config_path();
    let auth_path = opencode_auth_path();

    let config: OpenCodeConfig = if config_path.exists() {
        let content =
            fs::read_to_string(&config_path).map_err(|e| format!("Gagal baca {}: {}", config_path.display(), e))?;
        serde_json::from_str(&content)
            .map_err(|e| format!("Gagal parse {}: {}", config_path.display(), e))?
    } else {
        OpenCodeConfig {
            schema: None,
            settings: OpenCodeSettings {
                default_agent: None,
                lsp: None,
                formatter: None,
                compaction: None,
                tool_output: None,
            },
            provider: None,
            mcp: None,
        }
    };

    let auth: std::collections::HashMap<String, AuthEntry> = if auth_path.exists() {
        let content =
            fs::read_to_string(&auth_path).map_err(|e| format!("Gagal baca {}: {}", auth_path.display(), e))?;
        serde_json::from_str(&content)
            .map_err(|e| format!("Gagal parse {}: {}", auth_path.display(), e))?
    } else {
        std::collections::HashMap::new()
    };

    Ok(OpenCodeData { config, auth })
}

// ── Command: save ────────────────────────────────────────────────────────────

#[tauri::command]
pub fn save_opencode_data(data: OpenCodeData) -> Result<String, String> {
    let config_path = opencode_config_path();
    let auth_path = opencode_auth_path();

    if let Some(parent) = config_path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Gagal buat dir: {}", e))?;
    }
    if let Some(parent) = auth_path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Gagal buat dir: {}", e))?;
    }

    let config_json =
        serde_json::to_string_pretty(&data.config).map_err(|e| format!("Gagal serialize config: {}", e))?;
    fs::write(&config_path, &config_json).map_err(|e| format!("Gagal tulis {}: {}", config_path.display(), e))?;

    let auth_json =
        serde_json::to_string_pretty(&data.auth).map_err(|e| format!("Gagal serialize auth: {}", e))?;
    fs::write(&auth_path, &auth_json).map_err(|e| format!("Gagal tulis {}: {}", auth_path.display(), e))?;

    Ok("Konfigurasi tersimpan".to_string())
}

// import_all_from_opencode is defined in commands/ai_profiles.rs
