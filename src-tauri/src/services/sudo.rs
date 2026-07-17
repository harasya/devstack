use std::process::Command;

/// Paths relative to the user's home Devstack checkout.
fn askpass_path() -> String {
    let home = std::env::var("HOME").unwrap_or_else(|_| "/Users/harasya".to_string());
    format!("{}/Devstack/scripts/askpass.sh", home)
}

fn libexec_path() -> String {
    let home = std::env::var("HOME").unwrap_or_else(|_| "/Users/harasya".to_string());
    format!("{}/Devstack/scripts/libexec", home)
}

/// Run a command via `sudo -A` (askpass) so macOS shows a GUI password prompt
/// only once (then caches credentials for ~5 minutes via the sudo session).
///
/// The command string is passed to `/bin/sh -c "..."` via the libexec/sudo wrapper.
/// Example: `sudo_run("echo 'hello' | sudo tee /etc/hosts")`
pub fn sudo_run(shell_command: &str) -> Result<String, String> {
    let askpass = askpass_path();
    let libexec = libexec_path();
    let path = std::env::var("PATH").unwrap_or_default();

    let output = Command::new("sh")
        .args(["-c", shell_command])
        .env("SUDO_ASKPASS", &askpass)
        .env("PATH", format!("{}:{}", libexec, path))
        .output()
        .map_err(|e| format!("Failed to run sudo command: {}", e))?;

    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).to_string();

    if output.status.success() {
        Ok(stdout)
    } else {
        if stderr.contains("cancel") || stderr.contains("-128") {
            return Err("Cancelled".to_string());
        }
        Err(format!("{}{}", stdout, stderr))
    }
}

/// Validate sudo session — shows the password dialog once if cache is expired,
/// or refreshes silently if still valid. Call this once at app startup
/// so subsequent `sudo_run` calls don't prompt again.
pub fn validate_session() -> Result<String, String> {
    sudo_run("sudo -v")
}
