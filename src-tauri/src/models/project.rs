use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Project {
    pub id: String,
    pub name: String,
    pub path: String,
    pub domain: String,
    pub status: ProjectStatus,
    pub stack: String,
    pub web_server: String,
    pub php_version: String,
    pub databases: Vec<String>,
    #[serde(default)]
    pub package_manager: String,
    #[serde(default = "default_dev_script")]
    pub dev_script: String,
    #[serde(default)]
    pub custom_dev_script: String,
    #[serde(default)]
    pub node_memory_mb: u32,
}

fn default_dev_script() -> String {
    "dev".to_string()
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum ProjectStatus {
    Running,
    Stopped,
}

impl std::fmt::Display for ProjectStatus {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            ProjectStatus::Running => write!(f, "running"),
            ProjectStatus::Stopped => write!(f, "stopped"),
        }
    }
}
