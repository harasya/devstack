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
}

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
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
