use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

pub struct LogStreamState {
    pub running: Arc<AtomicBool>,
}

impl Default for LogStreamState {
    fn default() -> Self {
        Self {
            running: Arc::new(AtomicBool::new(false)),
        }
    }
}

pub fn start_stream(_app: tauri::AppHandle, state: Arc<AtomicBool>) {
    state.store(true, Ordering::SeqCst);
}

pub fn stop_stream(state: &Arc<AtomicBool>) {
    state.store(false, Ordering::SeqCst);
}
