mod commands;
mod models;
mod services;

use commands::podman::{start_all, stop_all, restart_all, get_status};
use commands::project::{add_project, remove_project, list_projects};
use commands::port::{list_ports, set_port, check_conflicts};
use commands::install::{doctor, install, uninstall};
use commands::dns::{setup_dns, dns_status, remove_dns};
use commands::license::{validate_license, license_status};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![
            start_all,
            stop_all,
            restart_all,
            get_status,
            add_project,
            remove_project,
            list_projects,
            list_ports,
            set_port,
            check_conflicts,
            doctor,
            install,
            uninstall,
            setup_dns,
            dns_status,
            remove_dns,
            validate_license,
            license_status,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
