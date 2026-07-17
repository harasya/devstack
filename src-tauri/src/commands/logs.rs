use crate::services::logs::{start_stream, stop_stream, LogStreamState};
use tauri::{AppHandle, State};

#[tauri::command]
pub fn start_log_streaming(app: AppHandle, state: State<LogStreamState>) -> Result<String, String> {
    let running = state.running.clone();
    if running.load(std::sync::atomic::Ordering::SeqCst) {
        return Ok("Log streaming already running".into());
    }
    start_stream(app, running);
    Ok("Log streaming started".into())
}

#[tauri::command]
pub fn stop_log_streaming(state: State<LogStreamState>) -> Result<String, String> {
    let running = state.running.clone();
    if !running.load(std::sync::atomic::Ordering::SeqCst) {
        return Ok("Log streaming not running".into());
    }
    stop_stream(&running);
    Ok("Log streaming stopped".into())
}
