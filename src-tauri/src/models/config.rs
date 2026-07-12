#![allow(dead_code)]

use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DevstackConfig {
    pub projects_dir: PathBuf,
    pub data_dir: PathBuf,
    pub default_domain: String,
    pub auto_start: bool,
    pub proxy: String,
    pub php_versions: Vec<String>,
    pub php_default: String,
    pub ports: PortConfig,
    pub dns_mode: String,
    pub vm_cpus: u32,
    pub vm_ram_gb: u32,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct PortConfig {
    pub apache: u16,
    pub nginx: u16,
    pub mysql: u16,
    pub mariadb: u16,
    pub mongodb: u16,
    pub redis: u16,
    pub phpmyadmin: u16,
    pub mailpit_ui: u16,
    pub mailpit_smtp: u16,
}

impl Default for DevstackConfig {
    fn default() -> Self {
        Self {
            projects_dir: PathBuf::from("~/Devstack/projects"),
            data_dir: PathBuf::from("~/Devstack/data"),
            default_domain: ".test".to_string(),
            auto_start: false,
            proxy: "traefik".to_string(),
            php_versions: vec!["8.3".to_string(), "8.2".to_string()],
            php_default: "8.3".to_string(),
            ports: PortConfig::default(),
            dns_mode: "dnsmasq".to_string(),
            vm_cpus: 4,
            vm_ram_gb: 4,
        }
    }
}

impl Default for PortConfig {
    fn default() -> Self {
        Self {
            apache: 8080,
            nginx: 8081,
            mysql: 3307,
            mariadb: 3308,
            mongodb: 27018,
            redis: 6380,
            phpmyadmin: 8082,
            mailpit_ui: 8025,
            mailpit_smtp: 1025,
        }
    }
}
