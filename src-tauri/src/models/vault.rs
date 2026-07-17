use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct VaultEntry {
    pub id: String,
    pub title: String,
    pub category: String,
    pub username: Option<String>,
    pub value: String,
    pub notes: Option<String>,
    pub tags: Vec<String>,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct VaultExport {
    pub version: i32,
    pub entries: Vec<VaultEntry>,
    pub exported_at: i64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct VaultStatus {
    pub locked: bool,
    pub entry_count: usize,
    pub last_backup: Option<String>,
}
