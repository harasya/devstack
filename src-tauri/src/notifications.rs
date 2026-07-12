#![allow(dead_code)]

use std::process::Command;

#[derive(Clone, serde::Serialize)]
pub struct Notification {
    pub title: String,
    pub body: String,
    pub level: String,
}

impl Notification {
    pub fn info(title: &str, body: &str) -> Self {
        Self {
            title: title.to_string(),
            body: body.to_string(),
            level: "info".to_string(),
        }
    }

    pub fn error(title: &str, body: &str) -> Self {
        Self {
            title: title.to_string(),
            body: body.to_string(),
            level: "error".to_string(),
        }
    }

    pub fn send(&self) {
        #[cfg(target_os = "macos")]
        {
            Command::new("osascript")
                .args([
                    "-e",
                    &format!(
                        r#"display notification "{}" with title "{}" subtitle "Devstack""#,
                        self.body.replace('"', "'"),
                        self.title.replace('"', "'")
                    ),
                ])
                .output()
                .ok();
        }

        #[cfg(target_os = "linux")]
        {
            Command::new("notify-send")
                .args([&self.title, &self.body])
                .output()
                .ok();
        }

        #[cfg(target_os = "windows")]
        {
            // Windows notifications via PowerShell
            Command::new("powershell")
                .args([
                    "-Command",
                    &format!(
                        r#"New-BurntToastNotification -Text "'{}', '{}'"#,
                        self.title, self.body
                    ),
                ])
                .output()
                .ok();
        }
    }
}

#[tauri::command]
pub fn send_notification(title: String, body: String, level: String) {
    let notif = Notification { title, body, level };
    notif.send();
}
