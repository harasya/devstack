use serde::Serialize;
use std::process::Command;
use std::sync::OnceLock;

static EDITORS_CACHE: OnceLock<Vec<DetectedEditor>> = OnceLock::new();
static PATH_CACHE: OnceLock<String> = OnceLock::new();

#[derive(Debug, Clone, Serialize)]
pub struct DetectedEditor {
    pub id: String,
    pub name: String,
    pub binary: String,
    pub args: Vec<String>,
}

/// Resolve the user's login-shell PATH once (nvm/homebrew/etc live here).
fn login_shell_path() -> &'static str {
    PATH_CACHE.get_or_init(|| {
        let shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/zsh".to_string());
        let output = Command::new(&shell)
            .args(["-l", "-c", "source \"$HOME/.zshrc\" 2>/dev/null; echo $PATH"])
            .output();
        let mut path = match output {
            Ok(o) if o.status.success() => {
                String::from_utf8_lossy(&o.stdout).trim().to_string()
            }
            _ => String::new(),
        };
        // Always include Homebrew & common bins as fallback
        for extra in ["/opt/homebrew/bin", "/usr/local/bin"] {
            if !path.split(':').any(|d| d == extra) {
                if !path.is_empty() {
                    path.push(':');
                }
                path.push_str(extra);
            }
        }
        path
    })
}

#[cfg(unix)]
fn is_executable_file(path: &str) -> bool {
    use std::os::unix::fs::PermissionsExt;
    std::fs::metadata(path)
        .map(|m| m.is_file() && m.permissions().mode() & 0o111 != 0)
        .unwrap_or(false)
}

fn check_binary(name: &str) -> Option<String> {
    // Search login-shell PATH entries directly — no shell spawn per binary
    for dir in login_shell_path().split(':') {
        if dir.is_empty() {
            continue;
        }
        let p = format!("{}/{}", dir, name);
        if is_executable_file(&p) {
            return Some(p);
        }
    }

    // Fallback: .app bundles
    let app_name = editor_app_name(name);
    let app_path = format!("/Applications/{}.app", app_name);
    if std::path::Path::new(&app_path).exists() {
        return Some(format!("open -a {}", app_name));
    }

    None
}

fn editor_app_name(binary: &str) -> &str {
    match binary {
        "code" | "code-insiders" => "Visual Studio Code",
        "cursor" => "Cursor",
        "windsurf" => "Windsurf",
        "idea" => "IntelliJ IDEA",
        "webstorm" => "WebStorm",
        "phpstorm" => "PhpStorm",
        "rubymine" => "RubyMine",
        "pycharm" => "PyCharm",
        "goland" => "GoLand",
        "studio" => "Android Studio",
        "subl" => "Sublime Text",
        "zed" => "Zed",
        "nvim" => "Neovim",
        _ => binary,
    }
}

fn editor_args(name: &str) -> Vec<String> {
    match name {
        "code" | "code-insiders" | "cursor" | "windsurf" | "zed" => vec!["--new-window".to_string()],
        "subl" => vec!["-n".to_string()],
        "idea" | "webstorm" | "phpstorm" | "rubymine" | "pycharm" | "goland" => vec!["--temp-project".to_string()],
        _ => vec![],
    }
}

fn detect_editors_uncached() -> Vec<DetectedEditor> {
    let candidates = [
        ("code", "VS Code"),
        ("code-insiders", "VS Code Insiders"),
        ("cursor", "Cursor"),
        ("windsurf", "Windsurf"),
        ("zed", "Zed"),
        ("idea", "IntelliJ IDEA"),
        ("webstorm", "WebStorm"),
        ("phpstorm", "PhpStorm"),
        ("rubymine", "RubyMine"),
        ("pycharm", "PyCharm"),
        ("goland", "GoLand"),
        ("subl", "Sublime Text"),
        ("nvim", "Neovim"),
        ("vim", "Vim"),
    ];

    let mut editors = Vec::new();
    for (binary, name) in &candidates {
        if let Some(path) = check_binary(binary) {
            let use_open = path.starts_with("open ");
            editors.push(DetectedEditor {
                id: binary.to_string(),
                name: name.to_string(),
                binary: if use_open { path[5..].trim().to_string() } else { path },
                args: if use_open { vec![] } else { editor_args(binary) },
            });
        }
    }

    editors
}

fn detect_editors_cached() -> Vec<DetectedEditor> {
    EDITORS_CACHE
        .get_or_init(|| {
            let start = std::time::Instant::now();
            let editors = detect_editors_uncached();
            println!(
                "[editors] Detected {} editors in {:?}",
                editors.len(),
                start.elapsed()
            );
            editors
        })
        .clone()
}

#[tauri::command]
pub async fn detect_editors() -> Vec<DetectedEditor> {
    tauri::async_runtime::spawn_blocking(detect_editors_cached)
        .await
        .unwrap_or_default()
}

#[tauri::command]
pub async fn open_in_editor(editor_id: String, path: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || open_in_editor_blocking(editor_id, path))
        .await
        .map_err(|e| format!("Task failed: {}", e))?
}

fn open_in_editor_blocking(editor_id: String, path: String) -> Result<String, String> {
    let editors = detect_editors_cached();
    let editor = editors.iter().find(|e| e.id == editor_id)
        .ok_or_else(|| format!("Editor '{}' not found", editor_id))?;

    let expanded_path = if path.starts_with('~') {
        let home = dirs::home_dir().ok_or("Could not determine home directory")?;
        home.join(path.strip_prefix("~/").unwrap_or(&path)).to_string_lossy().to_string()
    } else {
        path.clone()
    };

    // Check if binary is an app name (for `open -a`)
    if editor.binary.contains(' ') || editor.binary.ends_with(".app") {
        // Use `open -a <AppName> <path>`
        let shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/zsh".to_string());
        let app_name = if editor.binary.ends_with(".app") {
            editor.binary.trim_end_matches(".app").to_string()
        } else {
            editor.binary.clone()
        };
        let output = Command::new(&shell)
            .args(["-l", "-c", &format!(
                "open -a \"{}\" \"{}\"", app_name, expanded_path
            )])
            .output()
            .map_err(|e| format!("Failed to open editor: {}", e))?;

        if output.status.success() {
            Ok(format!("Opened {} in {}", path, editor.name))
        } else {
            Err(format!("Failed to open editor: {}", String::from_utf8_lossy(&output.stderr)))
        }
    } else {
        // Direct binary call
        let mut cmd = Command::new(&editor.binary);
        for arg in &editor.args {
            cmd.arg(arg);
        }
        cmd.arg(&expanded_path);
        let output = cmd.output().map_err(|e| format!("Failed to open editor: {}", e))?;

        if output.status.success() {
            Ok(format!("Opened {} in {}", path, editor.name))
        } else {
            Err(format!("Failed to open editor: {}", String::from_utf8_lossy(&output.stderr)))
        }
    }
}
