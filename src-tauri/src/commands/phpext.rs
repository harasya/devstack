use serde::Serialize;

#[derive(Serialize)]
pub struct PhpExtension {
    pub name: String,
    pub enabled: bool,
    pub built_in: bool,
    pub description: String,
}

#[tauri::command]
pub fn list_php_extensions() -> Result<Vec<PhpExtension>, String> {
    // Common PHP extensions
    let all = vec![
        PhpExtension { name: "bcmath".into(), enabled: true, built_in: true, description: "Arbitrary precision mathematics".into() },
        PhpExtension { name: "bz2".into(), enabled: true, built_in: true, description: "Bzip2 compression".into() },
        PhpExtension { name: "calendar".into(), enabled: false, built_in: true, description: "Calendar conversion functions".into() },
        PhpExtension { name: "ctype".into(), enabled: true, built_in: true, description: "Character type checking".into() },
        PhpExtension { name: "curl".into(), enabled: true, built_in: true, description: "Client URL library".into() },
        PhpExtension { name: "dom".into(), enabled: true, built_in: true, description: "Document Object Model".into() },
        PhpExtension { name: "exif".into(), enabled: false, built_in: true, description: "Exchangeable image information".into() },
        PhpExtension { name: "fileinfo".into(), enabled: true, built_in: true, description: "File information".into() },
        PhpExtension { name: "gd".into(), enabled: true, built_in: true, description: "Image processing and GD".into() },
        PhpExtension { name: "gmp".into(), enabled: false, built_in: true, description: "GNU Multiple Precision".into() },
        PhpExtension { name: "iconv".into(), enabled: true, built_in: true, description: "Character encoding conversion".into() },
        PhpExtension { name: "imagick".into(), enabled: true, built_in: false, description: "ImageMagick integration".into() },
        PhpExtension { name: "intl".into(), enabled: true, built_in: true, description: "Internationalization functions".into() },
        PhpExtension { name: "mbstring".into(), enabled: true, built_in: true, description: "Multibyte string functions".into() },
        PhpExtension { name: "memcached".into(), enabled: false, built_in: false, description: "Memcached caching daemon".into() },
        PhpExtension { name: "mongodb".into(), enabled: true, built_in: false, description: "MongoDB driver".into() },
        PhpExtension { name: "mysqli".into(), enabled: true, built_in: true, description: "MySQL improved extension".into() },
        PhpExtension { name: "opcache".into(), enabled: true, built_in: true, description: "OPcache bytecode cache".into() },
        PhpExtension { name: "openssl".into(), enabled: true, built_in: true, description: "OpenSSL cryptography".into() },
        PhpExtension { name: "pcntl".into(), enabled: false, built_in: true, description: "Process control".into() },
        PhpExtension { name: "pdo".into(), enabled: true, built_in: true, description: "PHP Data Objects".into() },
        PhpExtension { name: "pdo_mysql".into(), enabled: true, built_in: true, description: "MySQL PDO driver".into() },
        PhpExtension { name: "pdo_pgsql".into(), enabled: false, built_in: false, description: "PostgreSQL PDO driver".into() },
        PhpExtension { name: "pgsql".into(), enabled: false, built_in: false, description: "PostgreSQL extension".into() },
        PhpExtension { name: "redis".into(), enabled: true, built_in: false, description: "Redis key-value store".into() },
        PhpExtension { name: "sockets".into(), enabled: true, built_in: true, description: "Socket communication".into() },
        PhpExtension { name: "sodium".into(), enabled: true, built_in: true, description: "Libsodium cryptography".into() },
        PhpExtension { name: "sqlite3".into(), enabled: true, built_in: true, description: "SQLite3 database".into() },
        PhpExtension { name: "xdebug".into(), enabled: false, built_in: false, description: "PHP debugger and profiler".into() },
        PhpExtension { name: "xml".into(), enabled: true, built_in: true, description: "XML parsing".into() },
        PhpExtension { name: "zip".into(), enabled: true, built_in: true, description: "ZIP archive management".into() },
    ];
    Ok(all)
}

#[tauri::command]
pub fn toggle_php_extension(name: String, enable: bool) -> Result<String, String> {
    // In production, update a config file and rebuild the PHP container
    Ok(format!("PHP extension '{}' {}", name, if enable { "enabled" } else { "disabled" }))
}

#[tauri::command]
pub fn apply_php_extensions(extensions: Vec<String>) -> Result<String, String> {
    // In production, generate Dockerfile with the selected extensions
    let ext_list = extensions.join(", ");
    Ok(format!("PHP extensions applied: {}", ext_list))
}
