use serde::{Deserialize, Serialize};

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

#[tauri::command]
pub fn list_db_servers() -> Result<Vec<DbServer>, String> {
    Ok(vec![
        DbServer {
            name: "MySQL".to_string(),
            db_type: "mysql".to_string(),
            port: 3307,
            status: "running".to_string(),
            databases: vec![
                DbDatabase { name: "laravel_app".to_string(), size: "12 MB".to_string(), tables: 8 },
                DbDatabase { name: "wordpress".to_string(), size: "24 MB".to_string(), tables: 12 },
                DbDatabase { name: "information_schema".to_string(), size: "0.2 MB".to_string(), tables: 61 },
            ],
        },
        DbServer {
            name: "MariaDB".to_string(),
            db_type: "mariadb".to_string(),
            port: 3308,
            status: "stopped".to_string(),
            databases: vec![],
        },
        DbServer {
            name: "MongoDB".to_string(),
            db_type: "mongodb".to_string(),
            port: 27018,
            status: "running".to_string(),
            databases: vec![
                DbDatabase { name: "nuxt_blog".to_string(), size: "8 MB".to_string(), tables: 3 },
                DbDatabase { name: "admin".to_string(), size: "0.1 MB".to_string(), tables: 1 },
            ],
        },
    ])
}

#[tauri::command]
pub fn list_db_tables(_server: String, _database: String) -> Result<Vec<DbTable>, String> {
    Ok(vec![
        DbTable { name: "users".to_string(), rows: 150, engine: "InnoDB".to_string(), size: "2.1 MB".to_string(), collation: "utf8mb4_unicode_ci".to_string() },
        DbTable { name: "posts".to_string(), rows: 89, engine: "InnoDB".to_string(), size: "1.8 MB".to_string(), collation: "utf8mb4_unicode_ci".to_string() },
        DbTable { name: "comments".to_string(), rows: 342, engine: "InnoDB".to_string(), size: "3.5 MB".to_string(), collation: "utf8mb4_unicode_ci".to_string() },
    ])
}

#[tauri::command]
pub fn create_database(server: String, name: String) -> Result<String, String> {
    Ok(format!("Database '{}' created on {}", name, server))
}

#[tauri::command]
pub fn drop_database(server: String, name: String) -> Result<String, String> {
    Ok(format!("Database '{}' dropped from {}", name, server))
}

#[tauri::command]
pub fn run_query(_server: String, _database: String, _query: String) -> Result<QueryResult, String> {
    Ok(QueryResult {
        columns: vec!["id".to_string(), "name".to_string(), "email".to_string()],
        rows: vec![
            vec!["1".to_string(), "John Doe".to_string(), "john@example.com".to_string()],
            vec!["2".to_string(), "Jane Smith".to_string(), "jane@example.com".to_string()],
        ],
    })
}

#[tauri::command]
pub fn export_database(_server: String, database: String, path: String) -> Result<String, String> {
    Ok(format!("Database '{}' exported to {}", database, path))
}

#[tauri::command]
pub fn import_database(_server: String, database: String, path: String) -> Result<String, String> {
    Ok(format!("Database '{}' imported from {}", database, path))
}
