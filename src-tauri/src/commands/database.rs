use serde::{Deserialize, Serialize};
use std::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DbServer {
    pub name: String,
    #[serde(rename = "type")]
    pub db_type: String,
    pub port: u16,
    pub status: String,
    pub databases: Vec<DbDatabase>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DbDatabase {
    pub name: String,
    pub size: String,
    pub tables: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DbTable {
    pub name: String,
    pub rows: u64,
    pub engine: String,
    pub size: String,
    pub collation: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QueryResult {
    pub columns: Vec<String>,
    pub rows: Vec<Vec<String>>,
}

/// Run a podman command and return stdout as string
fn podman_output(args: &[&str]) -> Result<String, String> {
    let podman = crate::services::bins::resolve("podman");
    let output = Command::new(&podman)
        .args(args)
        .output()
        .map_err(|e| format!("Podman command failed: {}", e))?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!("Podman error: {}", stderr));
    }
    Ok(String::from_utf8_lossy(&output.stdout).to_string())
}

/// Find container name by filtering podman ps output
fn find_container(service_name: &str) -> Option<String> {
    let output = podman_output(&[
        "ps", "--format", "{{.Names}}", "--filter", &format!("name={}", service_name),
    ])
    .ok()?;
    let name = output.lines().next()?.trim().to_string();
    if name.is_empty() { None } else { Some(name) }
}

/// Execute a command inside a container, return stdout
fn exec_in_container(container: &str, args: &[&str]) -> Result<String, String> {
    let mut full_args: Vec<&str> = vec!["exec", container];
    full_args.extend_from_slice(args);
    podman_output(&full_args)
}

/// Check if a container is running
fn container_running(name: &str) -> bool {
    find_container(name).is_some()
}

/// Load default port mapping
fn db_port(service: &str) -> u16 {
    let home = std::env::var("HOME").unwrap_or_else(|_| "/tmp".to_string());
    let path = std::path::PathBuf::from(home)
        .join(".devstack")
        .join("ports.json");
    if let Ok(raw) = std::fs::read_to_string(&path) {
        if let Ok(ports) = serde_json::from_str::<std::collections::HashMap<String, u16>>(&raw) {
            return ports.get(service).copied().unwrap_or(0);
        }
    }
    match service {
        "MySQL" => 3307,
        "MariaDB" => 3308,
        "MongoDB" => 27018,
        _ => 0,
    }
}

#[tauri::command]
pub fn list_db_servers() -> Result<Vec<DbServer>, String> {
    let mut servers: Vec<DbServer> = Vec::new();

    // MySQL
    let mysql_name = "mysql";
    let mysql_running = container_running(mysql_name);
    let mysql_databases = if mysql_running {
        list_mysql_databases(mysql_name).unwrap_or_default()
    } else {
        vec![]
    };
    servers.push(DbServer {
        name: "MySQL".to_string(),
        db_type: "mysql".to_string(),
        port: db_port("MySQL"),
        status: if mysql_running { "running".to_string() } else { "stopped".to_string() },
        databases: mysql_databases,
    });

    // MariaDB
    let mariadb_name = "mariadb";
    let mariadb_running = container_running(mariadb_name);
    let mariadb_databases = if mariadb_running {
        list_mysql_databases(mariadb_name).unwrap_or_default()
    } else {
        vec![]
    };
    servers.push(DbServer {
        name: "MariaDB".to_string(),
        db_type: "mariadb".to_string(),
        port: db_port("MariaDB"),
        status: if mariadb_running { "running".to_string() } else { "stopped".to_string() },
        databases: mariadb_databases,
    });

    // MongoDB
    let mongo_name = "mongodb";
    let mongo_running = container_running(mongo_name);
    let mongo_databases = if mongo_running {
        list_mongo_databases(mongo_name).unwrap_or_default()
    } else {
        vec![]
    };
    servers.push(DbServer {
        name: "MongoDB".to_string(),
        db_type: "mongodb".to_string(),
        port: db_port("MongoDB"),
        status: if mongo_running { "running".to_string() } else { "stopped".to_string() },
        databases: mongo_databases,
    });

    Ok(servers)
}

fn list_mysql_databases(container: &str) -> Result<Vec<DbDatabase>, String> {
    let output = exec_in_container(container, &[
        "mysql", "-u", "root", "-N", "-e",
        "SELECT schema_name, COALESCE(ROUND(SUM(data_length + index_length) / 1024 / 1024, 1), 0), COUNT(*) \
         FROM information_schema.schemata \
         LEFT JOIN information_schema.tables ON schemata.schema_name = tables.table_schema \
         WHERE schema_name NOT IN ('information_schema', 'performance_schema', 'mysql', 'sys') \
         GROUP BY schema_name;"
    ])?;

    let mut databases = Vec::new();
    for line in output.lines() {
        let parts: Vec<&str> = line.split('\t').collect();
        if parts.len() >= 3 {
            let name = parts[0].trim().to_string();
            if name.is_empty() { continue; }
            let size_mb: f64 = parts[1].trim().parse().unwrap_or(0.0);
            let tables: u32 = parts[2].trim().parse().unwrap_or(0);
            databases.push(DbDatabase {
                name,
                size: if size_mb < 1.0 {
                    format!("{:.1} MB", size_mb * 1024.0)
                } else {
                    format!("{:.0} MB", size_mb)
                },
                tables,
            });
        }
    }
    Ok(databases)
}

fn list_mongo_databases(container: &str) -> Result<Vec<DbDatabase>, String> {
    let output = exec_in_container(container, &[
        "mongosh", "--quiet", "--eval",
        "db.adminCommand('listDatabases').databases.forEach(d => print(d.name + '\\t' + (d.sizeOnDisk / 1024 / 1024).toFixed(1)));"
    ])?;

    let mut databases = Vec::new();
    for line in output.lines() {
        let parts: Vec<&str> = line.split('\t').collect();
        if !parts.is_empty() {
            let name = parts[0].trim().to_string();
            if name.is_empty() { continue; }
            let size_str = parts.get(1).map(|s| s.trim()).unwrap_or("0");
            let size_mb: f64 = size_str.parse().unwrap_or(0.0);
            databases.push(DbDatabase {
                name,
                size: if size_mb < 1.0 {
                    format!("{:.1} KB", size_mb * 1024.0)
                } else {
                    format!("{:.0} MB", size_mb)
                },
                tables: 0, // MongoDB uses collections, not tables
            });
        }
    }
    Ok(databases)
}

#[tauri::command]
pub fn list_db_tables(server: String, database: String) -> Result<Vec<DbTable>, String> {
    let container = match server.to_lowercase().as_str() {
        "mysql" => "mysql",
        "mariadb" => "mariadb",
        "mongodb" => {
            // MongoDB: list collections
            let output = exec_in_container("mongodb", &[
                "mongosh", "--quiet", "--eval",
                &format!("db.getSiblingDB('{}').getCollectionNames().forEach(c => print(c + '\\n'));", database)
            ])?;
            return Ok(output.lines()
                .filter(|l| !l.trim().is_empty())
                .map(|name| DbTable {
                    name: name.trim().to_string(),
                    rows: 0,
                    engine: "WiredTiger".to_string(),
                    size: "—".to_string(),
                    collation: "—".to_string(),
                })
                .collect());
        }
        _ => return Err(format!("Unknown server: {}", server)),
    };

    let output = exec_in_container(container, &[
        "mysql", "-u", "root", "-N", "-e",
        &format!(
            "SELECT table_name, table_rows, engine, \
             ROUND((data_length + index_length) / 1024 / 1024, 1), table_collation \
             FROM information_schema.tables \
             WHERE table_schema = '{}' ORDER BY table_name;",
            database
        )
    ])?;

    let mut tables = Vec::new();
    for line in output.lines() {
        let parts: Vec<&str> = line.split('\t').collect();
        if parts.len() >= 5 {
            let name = parts[0].trim().to_string();
            if name.is_empty() { continue; }
            tables.push(DbTable {
                name,
                rows: parts[1].trim().parse().unwrap_or(0),
                engine: parts[2].trim().to_string(),
                size: format!("{} MB", parts[3].trim()),
                collation: parts[4].trim().to_string(),
            });
        }
    }
    Ok(tables)
}

#[tauri::command]
pub fn create_database(server: String, name: String) -> Result<String, String> {
    let container = match server.to_lowercase().as_str() {
        "mysql" => "mysql",
        "mariadb" => "mariadb",
        _ => return Err(format!("Unsupported server: {}", server)),
    };

    exec_in_container(container, &[
        "mysql", "-u", "root", "-e", &format!("CREATE DATABASE `{}`;", name)
    ])?;

    Ok(format!("Database '{}' created on {}", name, server))
}

#[tauri::command]
pub fn drop_database(server: String, name: String) -> Result<String, String> {
    let container = match server.to_lowercase().as_str() {
        "mysql" => "mysql",
        "mariadb" => "mariadb",
        _ => return Err(format!("Unsupported server: {}", server)),
    };

    exec_in_container(container, &[
        "mysql", "-u", "root", "-e", &format!("DROP DATABASE `{}`;", name)
    ])?;

    Ok(format!("Database '{}' dropped from {}", name, server))
}

#[tauri::command]
pub fn run_query(server: String, database: String, query: String) -> Result<QueryResult, String> {
    let container = match server.to_lowercase().as_str() {
        "mysql" => "mysql",
        "mariadb" => "mariadb",
        "mongodb" => "mongodb",
        _ => return Err(format!("Unsupported server: {}", server)),
    };

    if server.to_lowercase() == "mongodb" {
        // MongoDB: treat query as eval
        let escaped = query.replace('\'', "'\\''");
        let output = exec_in_container(container, &[
            "mongosh", "--quiet", "--eval",
            &format!("JSON.stringify(db.getSiblingDB('{}').eval('{}'));", database, escaped)
        ])?;
        return Ok(QueryResult {
            columns: vec!["result".to_string()],
            rows: vec![vec![output.trim().to_string()]],
        });
    }

    let output = exec_in_container(container, &[
        "mysql", "-u", "root", "-N", "-e", &format!("USE `{}`; {}", database, query)
    ])?;

    let mut lines = output.lines();
    let header_line = match lines.next() {
        Some(h) => h,
        None => return Ok(QueryResult { columns: vec![], rows: vec![] }),
    };

    let columns: Vec<String> = header_line
        .split('\t')
        .map(|c| c.trim().to_string())
        .collect();

    let rows: Vec<Vec<String>> = lines
        .map(|line| line.split('\t').map(|c| c.trim().to_string()).collect())
        .collect();

    Ok(QueryResult { columns, rows })
}

#[tauri::command]
pub fn export_database(server: String, database: String, path: String) -> Result<String, String> {
    let container = match server.to_lowercase().as_str() {
        "mysql" => "mysql",
        "mariadb" => "mariadb",
        _ => return Err(format!("Unsupported server: {}", server)),
    };

    exec_in_container(container, &[
        "mysqldump", "-u", "root", &database
    ])?;

    // mysqldump outputs to stdout, but we also need to save to file.
    // Use podman exec with redirection handled by the container filesystem.
    exec_in_container(container, &[
        "sh", "-c", &format!("mysqldump -u root {} > /tmp/{}.sql", database, database)
    ])?;

    // Copy from container to host
    let podman = crate::services::bins::resolve("podman");
    std::process::Command::new(&podman)
        .args(["cp", &format!("{}:/tmp/{}.sql", container, database), &path])
        .output()
        .map_err(|e| format!("Failed to copy dump: {}", e))?;

    Ok(format!("Database '{}' exported to {}", database, path))
}

#[tauri::command]
pub fn import_database(server: String, database: String, path: String) -> Result<String, String> {
    let container = match server.to_lowercase().as_str() {
        "mysql" => "mysql",
        "mariadb" => "mariadb",
        _ => return Err(format!("Unsupported server: {}", server)),
    };

    // Copy file into container
    let podman = crate::services::bins::resolve("podman");
    std::process::Command::new(&podman)
        .args(["cp", &path, &format!("{}:/tmp/import.sql", container)])
        .output()
        .map_err(|e| format!("Failed to copy file: {}", e))?;

    exec_in_container(container, &[
        "sh", "-c", &format!("mysql -u root {} < /tmp/import.sql", database)
    ])?;

    Ok(format!("Database '{}' imported from {}", database, path))
}
