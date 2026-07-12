mod commands;
mod models;
mod notifications;
mod services;

use commands::podman::{start_all, stop_all, restart_all, get_status};
use commands::project::{add_project, remove_project, list_projects};
use commands::port::{list_ports, set_port, check_conflicts};
use commands::install::{doctor, install, uninstall};
use commands::dns::{setup_dns, dns_status, remove_dns};
use commands::license::{validate_license, license_status};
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
        .setup(|app| {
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
                            let _ = start_all();
                        }
                        "stop" => {
                            let _ = stop_all();
                        }
                        "quit" => {
                            _app.exit(0);
                        }
                        _ => {}
                    }
                })
                .build(app)?;

            Ok(())
        })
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
            send_notification,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
