use serde::Serialize;

#[derive(Serialize)]
pub struct ResourcePoint {
    pub timestamp: String,
    pub cpu_percent: f64,
    pub ram_gb: f64,
    pub disk_gb: f64,
}

#[tauri::command]
pub fn get_resource_history(minutes: u32) -> Result<Vec<ResourcePoint>, String> {
    // In production, read from a real metrics store
    // For now, generate mock data points
    let now = chrono::Local::now();
    let mut points = Vec::new();

    for i in (0..minutes).rev() {
        let ts = now - chrono::Duration::minutes(i as i64);
        // Simulate realistic-ish values
        let base_cpu = 30.0 + (i as f64 * 1.3).sin() * 15.0;
        let base_ram = 1.8 + (i as f64 * 0.7).sin() * 0.6;
        let base_disk = 12.0 + (i as f64 * 0.1).sin() * 2.0;

        points.push(ResourcePoint {
            timestamp: ts.format("%H:%M").to_string(),
            cpu_percent: (base_cpu * 10.0).round() / 10.0,
            ram_gb: (base_ram * 10.0).round() / 10.0,
            disk_gb: (base_disk * 10.0).round() / 10.0,
        });
    }

    Ok(points)
}
