use std::collections::HashMap;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::{Arc, Mutex};
use std::sync::atomic::{AtomicU16, Ordering};
use std::thread;

#[derive(Clone, Copy)]
pub struct RouteEntry {
    pub port: u16,
    /// Rewrite Host header to localhost:<port> (needed for Vite dev servers
    /// that block unrecognised hosts). Laravel/nginx apps need the original Host.
    pub rewrite_host: bool,
}

#[allow(dead_code)]
pub type RoutingTable = Arc<Mutex<HashMap<String, RouteEntry>>>;

static PROXY_PORT: AtomicU16 = AtomicU16::new(0);

pub fn new_routing_table() -> RoutingTable {
    Arc::new(Mutex::new(HashMap::new()))
}

pub fn proxy_port() -> u16 {
    PROXY_PORT.load(Ordering::SeqCst)
}

pub fn add_route(table: &RoutingTable, domain: &str, port: u16, rewrite_host: bool) {
    let mut map = table.lock().unwrap();
    map.insert(domain.to_string(), RouteEntry { port, rewrite_host });
}

pub fn remove_route(table: &RoutingTable, domain: &str) {
    let mut map = table.lock().unwrap();
    map.remove(domain);
}

#[allow(dead_code)]
pub fn route_count(table: &RoutingTable) -> usize {
    table.lock().unwrap().len()
}

pub fn start_proxy(table: RoutingTable) {
    let table = table.clone();
    thread::spawn(move || {
        let (listener, port) = match TcpListener::bind("127.0.0.1:80") {
            Ok(l) => (l, 80u16),
            Err(_) => {
                match TcpListener::bind("127.0.0.1:8080") {
                    Ok(l) => (l, 8080u16),
                    Err(e) => {
                        eprintln!("Devstack proxy: cannot bind to port 80 or 8080: {}", e);
                        return;
                    }
                }
            }
        };

        PROXY_PORT.store(port, Ordering::SeqCst);
        eprintln!("Devstack proxy listening on port {}", port);

        for stream in listener.incoming() {
            let table = table.clone();
            if let Ok(stream) = stream {
                thread::spawn(move || {
                    handle_connection(stream, table);
                });
            }
        }
    });
}

fn handle_connection(mut client: TcpStream, table: RoutingTable) {
    let mut buf = vec![0u8; 8192];
    let n = match client.read(&mut buf) {
        Ok(n) if n > 0 => n,
        _ => return,
    };

    let request = String::from_utf8_lossy(&buf[..n]);

    let host = request
        .lines()
        .find(|l| l.to_lowercase().starts_with("host:"))
        .and_then(|l| l.split(':').nth(1))
        .map(|h| h.trim().to_string())
        .unwrap_or_default();

    let domain = host.split(':').next().unwrap_or(&host).to_string();

    let entry = {
        let map = table.lock().unwrap();
        match map.get(&domain) {
            Some(&e) => e,
            None => {
                let pport = proxy_port();
                let mut domains: Vec<&String> = map.keys().collect();
                domains.sort();
                let list = if domains.is_empty() {
                    "<li class=\"empty\">No projects running — start one in Devstack</li>".to_string()
                } else {
                    domains
                        .iter()
                        .map(|d| {
                            let href = if pport == 80 {
                                format!("http://{}", d)
                            } else {
                                format!("http://{}:{}", d, pport)
                            };
                            format!("<li><a href=\"{}\">{}</a></li>", href, d)
                        })
                        .collect::<Vec<_>>()
                        .join("\n")
                };
                let body = format!(
                    "<!doctype html><html><head><meta charset=\"utf-8\"><title>Devstack</title>\
                     <style>body{{font-family:-apple-system,sans-serif;background:#0f1115;color:#e5e7eb;display:flex;\
                     align-items:center;justify-content:center;min-height:100vh;margin:0}}\
                     .card{{background:#1a1d24;border:1px solid #2a2e39;border-radius:12px;padding:2rem 2.5rem;max-width:420px}}\
                     h1{{font-size:1rem;margin:0 0 .5rem}}p{{color:#9ca3af;font-size:.85rem;margin:0 0 1rem}}\
                     ul{{list-style:none;margin:0;padding:0}}li{{margin:.35rem 0}}a{{color:#60a5fa;text-decoration:none}}\
                     a:hover{{text-decoration:underline}}.empty{{color:#6b7280;font-size:.85rem}}</style></head>\
                     <body><div class=\"card\"><h1>Devstack</h1>\
                     <p>No project registered for <strong>{}</strong>. Running projects:</p>\
                     <ul>{}</ul></div></body></html>",
                    domain, list
                );
                let resp = format!(
                    "HTTP/1.1 404 Not Found\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                    body.len(),
                    body
                );
                let _ = client.write_all(resp.as_bytes());
                return;
            }
        }
    };
    let port = entry.port;

    let mut upstream = match TcpStream::connect(format!("localhost:{}", port)) {
        Ok(s) => s,
        Err(_) => {
            let body = format!(
                "Devstack: project '{}' is not responding on port {}\n",
                domain, port
            );
            let resp = format!(
                "HTTP/1.1 502 Bad Gateway\r\nContent-Type: text/plain\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                body.len(),
                body
            );
            let _ = client.write_all(resp.as_bytes());
            return;
        }
    };

    // Forward request to upstream. For Vite dev servers, rewrite Host header
    // to localhost:<port> (Vite blocks unrecognised hosts). For everything else
    // (Laravel/nginx, etc.) pass the original Host through untouched.
    let request_str = String::from_utf8_lossy(&buf[..n]);
    let rewritten = if entry.rewrite_host {
        if let Some(idx) = request_str.find("\nHost:") {
            let val_start = idx + 6; // \n + "Host:"
            if let Some(line_end) = request_str[val_start..].find("\r\n") {
                format!("{} localhost:{}{}", &request_str[..val_start], port, &request_str[val_start + line_end..])
            } else {
                request_str.to_string()
            }
        } else {
            request_str.to_string()
        }
    } else {
        request_str.to_string()
    };
    if upstream.write_all(rewritten.as_bytes()).is_err() {
        return;
    }

    // Bidirectional copy
    let mut client_read = match client.try_clone() {
        Ok(c) => c,
        Err(_) => return,
    };
    let mut upstream_read = match upstream.try_clone() {
        Ok(u) => u,
        Err(_) => return,
    };
    let mut client_write = client;
    let mut upstream_write = upstream;

    let t1 = thread::spawn(move || {
        let mut buf = [0u8; 8192];
        loop {
            match client_read.read(&mut buf) {
                Ok(0) | Err(_) => break,
                Ok(n) => {
                    if upstream_write.write_all(&buf[..n]).is_err() {
                        break;
                    }
                }
            }
        }
    });

    let t2 = thread::spawn(move || {
        let mut buf = [0u8; 8192];
        loop {
            match upstream_read.read(&mut buf) {
                Ok(0) | Err(_) => break,
                Ok(n) => {
                    if client_write.write_all(&buf[..n]).is_err() {
                        break;
                    }
                }
            }
        }
    });

    let _ = t1.join();
    let _ = t2.join();
}

// --- /etc/hosts management via osascript (macOS) ---

const HOSTS_MARKER: &str = "# devstack";

pub fn add_hosts_entry(domain: &str) -> Result<(), String> {
    let marker_line = format!("127.0.0.1 {} {}", domain, HOSTS_MARKER);
    let script = format!(
        r#"do shell script "grep -qF '{}' /etc/hosts || echo '{}' >> /etc/hosts" with administrator privileges"#,
        marker_line, marker_line
    );

    let output = std::process::Command::new("osascript")
        .args(["-e", &script])
        .output()
        .map_err(|e| format!("Failed to run osascript: {}", e))?;

    if output.status.success() {
        Ok(())
    } else {
        let stderr = String::from_utf8_lossy(&output.stderr);
        if stderr.contains("User canceled") || stderr.contains("-128") {
            Err("User cancelled admin password prompt".to_string())
        } else {
            Err(format!("Failed to add hosts entry: {}", stderr))
        }
    }
}

pub fn remove_hosts_entry(domain: &str) -> Result<(), String> {
    let script = format!(
        r#"do shell script "sed -i '' '/{}.*{}/d' /etc/hosts" with administrator privileges"#,
        domain, HOSTS_MARKER
    );

    let output = std::process::Command::new("osascript")
        .args(["-e", &script])
        .output()
        .map_err(|e| format!("Failed to run osascript: {}", e))?;

    if output.status.success() {
        Ok(())
    } else {
        Err(format!(
            "Failed to remove hosts entry: {}",
            String::from_utf8_lossy(&output.stderr)
        ))
    }
}

#[allow(dead_code)]
pub fn flush_dns_cache() {
    let _ = std::process::Command::new("sudo")
        .args(["dscacheutil", "-flushcache"])
        .output();
    let _ = std::process::Command::new("sudo")
        .args(["killall", "-HUP", "mDNSResponder"])
        .output();
}
