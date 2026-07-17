use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VpsConfig {
    pub host: String,
    pub port: u16,
    pub user: String,
    pub ssh_key_path: String,
    pub remote_dir: String,
    pub docker_compose: bool,
}

impl Default for VpsConfig {
    fn default() -> Self {
        Self {
            host: String::new(),
            port: 22,
            user: "root".into(),
            ssh_key_path: "~/.ssh/id_rsa".into(),
            remote_dir: "/opt/devstack".into(),
            docker_compose: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Deployment {
    pub id: String,
    pub project_name: String,
    pub status: DeployStatus,
    pub url: String,
    pub last_deployed: String,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DeployStatus {
    Idle,
    Deploying,
    Deployed,
    Failed,
}

impl std::fmt::Display for DeployStatus {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            DeployStatus::Idle => write!(f, "idle"),
            DeployStatus::Deploying => write!(f, "deploying"),
            DeployStatus::Deployed => write!(f, "deployed"),
            DeployStatus::Failed => write!(f, "failed"),
        }
    }
}
