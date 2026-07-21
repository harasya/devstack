mod commands;
mod models;
mod notifications;
mod services;

use commands::podman::{start_all, stop_all, restart_all, get_status, ensure_podman_machine};
use commands::settings::{toggle_port_80, get_port_80_enabled, get_vscode_pat, set_vscode_pat, build_extension, publish_extension, SettingsState};
use commands::editors::{detect_editors, open_in_editor};
use commands::project::{add_project, remove_project, list_projects, scaffold_project, update_project, start_project, stop_project, restart_project, get_project_port, project_health, proxy_info};
use commands::port::{list_ports, set_port, check_conflicts};
use commands::install::{doctor, install, uninstall};
use commands::dns::{setup_dns, dns_status, remove_dns};
use commands::license::{validate_license, license_status};
use commands::mutagen::{mutagen_status, mutagen_install, mutagen_enable_sync, mutagen_disable_sync, mutagen_pause_sync, mutagen_resume_sync};
use commands::deploy::{vps_get_config, vps_save_config, vps_test_connection, vps_deploy_project, vps_list_deployments, vps_deploy_status};
use commands::logs::{start_log_streaming, stop_log_streaming};
use commands::share::{export_project_config, import_project_config, share_project_via_clipboard};
use commands::resources::get_resource_history;
use commands::phpext::{list_php_extensions, toggle_php_extension, apply_php_extensions};
use commands::database::{list_db_servers, list_db_tables, create_database, drop_database, run_query, export_database, import_database};
use commands::cert::{install_cert_ca, create_cert, enable_https, disable_https, cert_status};
use commands::ai_profiles::{list_profiles, add_profile, update_profile, delete_profile, launch_opencode, scan_configs, import_all_from_opencode, fetch_models};
use commands::opencode_editor::{read_opencode_data, save_opencode_data};
use commands::vault::{vault_status, vault_unlock, vault_lock, vault_list_entries, vault_get_entry, vault_save_entry, vault_delete_entry, vault_export, vault_import, vault_list_backups, vault_change_password, VaultState};
use services::logs::LogStreamState;
use services::proxy;
use notifications::send_notification;
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    Manager,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .manage(LogStreamState::default())
        .manage(proxy::new_routing_table())
        .manage(VaultState::new())
        .manage(SettingsState::new())
        .setup(|app| {
            // Start reverse proxy for custom domains
            let routing_table = app.state::<proxy::RoutingTable>().inner().clone();
            proxy::start_proxy(routing_table);

            // Build tray menu
            let open = MenuItem::with_id(app, "open", "Open Devstack", true, None::<&str>)?;
            let start = MenuItem::with_id(app, "start", "Start All Services", true, None::<&str>)?;
            let stop = MenuItem::with_id(app, "stop", "Stop All Services", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;

            let menu = Menu::with_items(app, &[&open, &start, &stop, &quit])?;

            // Build tray icon
            let _tray = TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .menu(&menu)
                .tooltip("Devstack")
                .on_menu_event(move |_app, event| {
                    match event.id().as_ref() {
                        "open" => {
                            if let Some(window) = _app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                        "start" => {
                            tauri::async_runtime::spawn(async move {
                                let _ = start_all().await;
                            });
                        }
                        "stop" => {
                            tauri::async_runtime::spawn(async move {
                                let _ = stop_all().await;
                            });
                        }
                        "quit" => {
                            _app.exit(0);
                        }
                        _ => {}
                    }
                })
                .build(app)?;

            // Establish sudo session (prompts once, caches for ~5 min)
            let _ = crate::services::sudo::validate_session();

            // Restore PF port-80 rules if previously enabled
            let settings = app.state::<SettingsState>();
            if settings.0.lock().unwrap().port_80_enabled {
                let _ = crate::services::sudo::sudo_run(
                    "echo 'rdr pass on lo0 inet proto tcp from any to any port 80 -> 127.0.0.1 port 8080' | sudo /sbin/pfctl -a devstack -f -"
                );
                let _ = crate::services::sudo::sudo_run("sudo /sbin/pfctl -e");
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            start_all,
            stop_all,
            restart_all,
            get_status,
            ensure_podman_machine,
            add_project,
            remove_project,
            list_projects,
            scaffold_project,
            update_project,
            start_project,
            stop_project,
            restart_project,
            get_project_port,
            project_health,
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
            send_notification,
            mutagen_status,
            mutagen_install,
            mutagen_enable_sync,
            mutagen_disable_sync,
            mutagen_pause_sync,
            mutagen_resume_sync,
            vps_get_config,
            vps_save_config,
            vps_test_connection,
            vps_deploy_project,
            vps_list_deployments,
            vps_deploy_status,
            start_log_streaming,
            stop_log_streaming,
            export_project_config,
            import_project_config,
            share_project_via_clipboard,
            get_resource_history,
            list_php_extensions,
            toggle_php_extension,
            apply_php_extensions,
            list_db_servers,
            list_db_tables,
            create_database,
            drop_database,
            run_query,
            export_database,
            import_database,
            install_cert_ca,
            create_cert,
            enable_https,
            disable_https,
            cert_status,
            proxy_info,
            list_profiles,
            add_profile,
            update_profile,
            delete_profile,
            launch_opencode,
            scan_configs,
            read_opencode_data,
            save_opencode_data,
            import_all_from_opencode,
            fetch_models,
            vault_status,
            vault_unlock,
            vault_lock,
            vault_list_entries,
            vault_get_entry,
            vault_save_entry,
            vault_delete_entry,
            vault_export,
            vault_import,
            vault_list_backups,
            vault_change_password,
            toggle_port_80,
            get_port_80_enabled,
            get_vscode_pat,
            set_vscode_pat,
            build_extension,
            publish_extension,
            detect_editors,
            open_in_editor,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
