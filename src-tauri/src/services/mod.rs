pub mod podman;
pub mod compose;
pub mod dnsmasq;
pub mod installer;
pub mod logs;
pub mod project;
pub mod proxy;
pub mod sudo;

pub mod bins {
    /// Resolve a binary to an absolute path. GUI apps get a minimal PATH from
    /// launchd (no /opt/homebrew/bin), so Command::new("podman") may fail with
    /// os error 2 depending on how the app was launched.
    pub fn resolve(name: &str) -> String {
        // 1. Well-known locations (Homebrew ARM/Intel, MacPorts, system)
        for dir in ["/opt/homebrew/bin", "/usr/local/bin", "/opt/local/bin", "/usr/bin", "/bin"] {
            let p = format!("{}/{}", dir, name);
            if std::path::Path::new(&p).exists() {
                return p;
            }
        }
        // 2. Login-shell PATH (nvm, etc.) — one shell call
        let shell = std::env::var("SHELL").unwrap_or_else(|_| "/bin/zsh".to_string());
        if let Ok(out) = std::process::Command::new(&shell)
            .args(["-l", "-c", &format!("source \"$HOME/.zshrc\" 2>/dev/null; which {}", name)])
            .output()
        {
            if out.status.success() {
                let p = String::from_utf8_lossy(&out.stdout).trim().to_string();
                if !p.is_empty() && std::path::Path::new(&p).exists() {
                    return p;
                }
            }
        }
        // 3. Fallback: bare name (rely on ambient PATH)
        name.to_string()
    }

    /// PATH for child processes. GUI apps get a minimal PATH from launchd, so
    /// binaries that delegate (podman compose → docker-compose → docker-credential-*)
    /// can't find their helpers without this.
    pub fn augmented_path() -> String {
        let ambient = std::env::var("PATH").unwrap_or_default();
        format!("/opt/homebrew/bin:/usr/local/bin:/opt/local/bin:{}", ambient)
    }
}
