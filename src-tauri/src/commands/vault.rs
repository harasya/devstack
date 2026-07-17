use crate::models::vault::{VaultEntry, VaultExport, VaultStatus};
use aes_gcm::aead::{Aead, KeyInit, OsRng};
use aes_gcm::{Aes256Gcm, Nonce};
use argon2::Argon2;
use chrono::Utc;
use rand::RngCore;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::State;

const BACKUP_DIR: &str = "backups";
const MAX_BACKUPS: usize = 20;

#[derive(Serialize, Deserialize)]
struct VaultFile {
    ciphertext: String,
    salt: String,
    nonce: String,
}

pub struct VaultState {
    pub unlocked_entries: Mutex<Option<Vec<VaultEntry>>>,
    pub salt: Mutex<Option<String>>,
    pub password: Mutex<Option<String>>,
}

impl VaultState {
    pub fn new() -> Self {
        VaultState {
            unlocked_entries: Mutex::new(None),
            salt: Mutex::new(None),
            password: Mutex::new(None),
        }
    }
}

fn vault_dir() -> PathBuf {
    let home = dirs::home_dir().unwrap_or_default();
    home.join(".devstack").join("vault")
}

fn vault_file_path() -> PathBuf {
    vault_dir().join("vault.enc")
}

fn backup_dir() -> PathBuf {
    vault_dir().join(BACKUP_DIR)
}

fn generate_salt() -> [u8; 32] {
    let mut salt = [0u8; 32];
    OsRng.fill_bytes(&mut salt);
    salt
}

fn derive_key(password: &str, salt: &[u8]) -> Result<[u8; 32], String> {
    let mut key = [0u8; 32];
    Argon2::default()
        .hash_password_into(password.as_bytes(), salt, &mut key)
        .map_err(|e| format!("Key derivation failed: {}", e))?;
    Ok(key)
}

fn encrypt(plaintext: &[u8], password: &str, salt: &[u8]) -> Result<(Vec<u8>, [u8; 12]), String> {
    let key = derive_key(password, salt)?;
    let cipher = Aes256Gcm::new_from_slice(&key).map_err(|e| format!("Cipher init: {}", e))?;
    let mut nonce = [0u8; 12];
    OsRng.fill_bytes(&mut nonce);
    let ciphertext = cipher
        .encrypt(Nonce::from_slice(&nonce), plaintext)
        .map_err(|e| format!("Encryption failed: {}", e))?;
    Ok((ciphertext, nonce))
}

fn decrypt(ciphertext: &[u8], password: &str, salt: &[u8], nonce_bytes: &[u8]) -> Result<Vec<u8>, String> {
    let key = derive_key(password, salt)?;
    let cipher = Aes256Gcm::new_from_slice(&key).map_err(|e| format!("Cipher init: {}", e))?;
    cipher
        .decrypt(Nonce::from_slice(nonce_bytes), ciphertext)
        .map_err(|_| "Wrong password or corrupted data".to_string())
}

fn save_entries_to_disk(entries: &[VaultEntry], password: &str, salt: &[u8]) -> Result<(), String> {
    let json = serde_json::to_string(entries).map_err(|e| format!("Serialize: {}", e))?;
    let (ciphertext, nonce) = encrypt(json.as_bytes(), password, salt)?;

    let vault_file = VaultFile {
        ciphertext: hex::encode(&ciphertext),
        salt: hex::encode(salt),
        nonce: hex::encode(nonce),
    };

    let dir = vault_dir();
    fs::create_dir_all(&dir).map_err(|e| format!("Create vault dir: {}", e))?;

    let content = serde_json::to_string_pretty(&vault_file).map_err(|e| format!("Serialize vault file: {}", e))?;
    fs::write(vault_file_path(), &content).map_err(|e| format!("Write vault file: {}", e))?;

    Ok(())
}

fn load_entries_from_disk(password: &str) -> Result<Vec<VaultEntry>, String> {
    let path = vault_file_path();
    if !path.exists() {
        return Ok(vec![]);
    }

    let content = fs::read_to_string(&path).map_err(|e| format!("Read vault: {}", e))?;
    let vault_file: VaultFile = serde_json::from_str(&content).map_err(|e| format!("Parse vault: {}", e))?;

    let ciphertext = hex::decode(&vault_file.ciphertext).map_err(|e| format!("Hex decode ciphertext: {}", e))?;
    let salt = hex::decode(&vault_file.salt).map_err(|e| format!("Hex decode salt: {}", e))?;
    let nonce = hex::decode(&vault_file.nonce).map_err(|e| format!("Hex decode nonce: {}", e))?;

    let plaintext = decrypt(&ciphertext, password, &salt, &nonce)?;
    let entries: Vec<VaultEntry> = serde_json::from_slice(&plaintext)
        .map_err(|e| format!("Deserialize entries: {}", e))?;

    Ok(entries)
}

fn create_backup(entries: &[VaultEntry]) -> Result<String, String> {
    let dir = backup_dir();
    fs::create_dir_all(&dir).map_err(|e| format!("Create backup dir: {}", e))?;

    let now = Utc::now();
    let filename = format!("vault-backup-{}.json", now.format("%Y%m%d-%H%M%S"));
    let path = dir.join(&filename);

    let export = VaultExport {
        version: 1,
        entries: entries.to_vec(),
        exported_at: now.timestamp(),
    };

    let json = serde_json::to_string_pretty(&export).map_err(|e| format!("Serialize backup: {}", e))?;
    fs::write(&path, &json).map_err(|e| format!("Write backup: {}", e))?;

    Ok(filename)
}

fn cleanup_old_backups() -> Result<(), String> {
    let dir = backup_dir();
    if !dir.exists() {
        return Ok(());
    }

    let mut backups: Vec<_> = fs::read_dir(&dir)
        .map_err(|e| format!("Read backup dir: {}", e))?
        .filter_map(|e| e.ok())
        .filter(|e| e.path().extension().is_some_and(|ext| ext == "json"))
        .collect();

    backups.sort_by_key(|e| e.path().metadata().ok().and_then(|m| m.created().ok()));

    while backups.len() > MAX_BACKUPS {
        if let Some(oldest) = backups.first() {
            let _ = fs::remove_file(oldest.path());
            backups.remove(0);
        }
    }

    Ok(())
}

fn ensure_unlocked(state: &State<'_, VaultState>) -> Result<(), String> {
    let unlocked = state.unlocked_entries.lock().map_err(|e| format!("Lock error: {}", e))?;
    if unlocked.is_none() {
        return Err("Vault is locked".to_string());
    }
    Ok(())
}

#[tauri::command]
pub async fn vault_status(state: State<'_, VaultState>) -> Result<VaultStatus, String> {
    let unlocked = state.unlocked_entries.lock().map_err(|e| format!("Lock error: {}", e))?;
    let locked = unlocked.is_none();
    let entry_count = unlocked.as_ref().map(|e| e.len()).unwrap_or(0);

    let backups = backup_dir();
    let last_backup = if backups.exists() {
        fs::read_dir(&backups)
            .ok()
            .and_then(|entries| {
                entries
                    .filter_map(|e| e.ok())
                    .filter(|e| e.path().extension().is_some_and(|ext| ext == "json"))
                    .map(|e| {
                        e.path()
                            .file_stem()
                            .and_then(|n| n.to_str())
                            .unwrap_or("")
                            .to_string()
                    })
                    .max()
            })
    } else {
        None
    };

    Ok(VaultStatus {
        locked,
        entry_count,
        last_backup,
    })
}

#[tauri::command]
pub async fn vault_unlock(password: String, state: State<'_, VaultState>) -> Result<VaultStatus, String> {
    let entries = load_entries_from_disk(&password)?;

    let salt = if vault_file_path().exists() {
        let content = fs::read_to_string(vault_file_path()).map_err(|e| format!("Read vault: {}", e))?;
        let vault_file: VaultFile = serde_json::from_str(&content).map_err(|e| format!("Parse vault: {}", e))?;
        vault_file.salt
    } else {
        let new_salt = generate_salt();
        save_entries_to_disk(&entries, &password, &new_salt)?;
        hex::encode(new_salt)
    };

    {
        let mut unlocked = state.unlocked_entries.lock().map_err(|e| format!("Lock error: {}", e))?;
        *unlocked = Some(entries.clone());
    }
    {
        let mut s = state.salt.lock().map_err(|e| format!("Lock error: {}", e))?;
        *s = Some(salt.clone());
    }
    {
        let mut p = state.password.lock().map_err(|e| format!("Lock error: {}", e))?;
        *p = Some(password);
    }

    Ok(VaultStatus {
        locked: false,
        entry_count: entries.len(),
        last_backup: None,
    })
}

#[tauri::command]
pub async fn vault_lock(state: State<'_, VaultState>) -> Result<(), String> {
    {
        let mut unlocked = state.unlocked_entries.lock().map_err(|e| format!("Lock error: {}", e))?;
        *unlocked = None;
    }
    {
        let mut s = state.salt.lock().map_err(|e| format!("Lock error: {}", e))?;
        *s = None;
    }
    {
        let mut p = state.password.lock().map_err(|e| format!("Lock error: {}", e))?;
        *p = None;
    }
    Ok(())
}

#[tauri::command]
pub async fn vault_list_entries(state: State<'_, VaultState>) -> Result<Vec<VaultEntry>, String> {
    ensure_unlocked(&state)?;
    let unlocked = state.unlocked_entries.lock().map_err(|e| format!("Lock error: {}", e))?;
    Ok(unlocked.as_ref().cloned().unwrap_or_default())
}

#[tauri::command]
pub async fn vault_get_entry(id: String, state: State<'_, VaultState>) -> Result<VaultEntry, String> {
    ensure_unlocked(&state)?;
    let unlocked = state.unlocked_entries.lock().map_err(|e| format!("Lock error: {}", e))?;
    unlocked
        .as_ref()
        .and_then(|entries| entries.iter().find(|e| e.id == id).cloned())
        .ok_or_else(|| "Entry not found".to_string())
}

#[tauri::command]
pub async fn vault_save_entry(entry: VaultEntry, state: State<'_, VaultState>) -> Result<VaultEntry, String> {
    let (password, salt_hex) = {
        let p = state.password.lock().map_err(|e| format!("Lock error: {}", e))?;
        let s = state.salt.lock().map_err(|e| format!("Lock error: {}", e))?;
        (p.clone().ok_or_else(|| "Vault is locked".to_string())?, s.clone().ok_or_else(|| "Vault is locked".to_string())?)
    };

    let mut unlocked = state.unlocked_entries.lock().map_err(|e| format!("Lock error: {}", e))?;
    let entries = unlocked.as_mut().ok_or_else(|| "Vault is locked".to_string())?;

    let existing_idx = entries.iter().position(|e| e.id == entry.id);
    let saved = if let Some(idx) = existing_idx {
        entries[idx] = entry.clone();
        entries[idx].clone()
    } else {
        entries.push(entry.clone());
        entry.clone()
    };

    let salt_bytes = hex::decode(&salt_hex).map_err(|e| format!("Hex decode salt: {}", e))?;
    let salt_arr: [u8; 32] = salt_bytes[..].try_into().map_err(|_| "Invalid salt length".to_string())?;
    save_entries_to_disk(entries, &password, &salt_arr)?;
    let _ = create_backup(entries);
    let _ = cleanup_old_backups();

    Ok(saved)
}

#[tauri::command]
pub async fn vault_delete_entry(id: String, state: State<'_, VaultState>) -> Result<(), String> {
    let (password, salt_hex) = {
        let p = state.password.lock().map_err(|e| format!("Lock error: {}", e))?;
        let s = state.salt.lock().map_err(|e| format!("Lock error: {}", e))?;
        (p.clone().ok_or_else(|| "Vault is locked".to_string())?, s.clone().ok_or_else(|| "Vault is locked".to_string())?)
    };

    let mut unlocked = state.unlocked_entries.lock().map_err(|e| format!("Lock error: {}", e))?;
    let entries = unlocked.as_mut().ok_or_else(|| "Vault is locked".to_string())?;

    entries.retain(|e| e.id != id);

    let salt_bytes = hex::decode(&salt_hex).map_err(|e| format!("Hex decode salt: {}", e))?;
    let salt_arr: [u8; 32] = salt_bytes[..].try_into().map_err(|_| "Invalid salt length".to_string())?;
    save_entries_to_disk(entries, &password, &salt_arr)?;
    let _ = create_backup(entries);
    let _ = cleanup_old_backups();

    Ok(())
}

#[tauri::command]
pub async fn vault_export(state: State<'_, VaultState>) -> Result<String, String> {
    ensure_unlocked(&state)?;
    let unlocked = state.unlocked_entries.lock().map_err(|e| format!("Lock error: {}", e))?;
    let entries = unlocked.as_ref().ok_or_else(|| "Vault is locked".to_string())?;

    let export = VaultExport {
        version: 1,
        entries: entries.clone(),
        exported_at: Utc::now().timestamp(),
    };

    let home = dirs::home_dir().unwrap_or_default();
    let export_path = home.join("Desktop").join(format!(
        "devstack-vault-export-{}.json",
        Utc::now().format("%Y%m%d-%H%M%S")
    ));

    let json = serde_json::to_string_pretty(&export).map_err(|e| format!("Serialize export: {}", e))?;
    fs::write(&export_path, &json).map_err(|e| format!("Write export: {}", e))?;

    Ok(export_path.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn vault_import(path: String, merge: bool, state: State<'_, VaultState>) -> Result<VaultStatus, String> {
    let (password, salt_hex) = {
        let p = state.password.lock().map_err(|e| format!("Lock error: {}", e))?;
        let s = state.salt.lock().map_err(|e| format!("Lock error: {}", e))?;
        (p.clone().ok_or_else(|| "Vault is locked".to_string())?, s.clone().ok_or_else(|| "Vault is locked".to_string())?)
    };

    let content = fs::read_to_string(&path).map_err(|e| format!("Read import file: {}", e))?;
    let import: VaultExport = serde_json::from_str(&content).map_err(|e| format!("Parse import file: {}", e))?;

    let mut unlocked = state.unlocked_entries.lock().map_err(|e| format!("Lock error: {}", e))?;
    let entries = unlocked.as_mut().ok_or_else(|| "Vault is locked".to_string())?;

    if merge {
        for entry in import.entries {
            if !entries.iter().any(|e| e.id == entry.id) {
                entries.push(entry);
            }
        }
    } else {
        *entries = import.entries;
    }

    let salt_bytes = hex::decode(&salt_hex).map_err(|e| format!("Hex decode salt: {}", e))?;
    let salt_arr: [u8; 32] = salt_bytes[..].try_into().map_err(|_| "Invalid salt length".to_string())?;
    save_entries_to_disk(entries, &password, &salt_arr)?;
    let _ = create_backup(entries);

    Ok(VaultStatus {
        locked: false,
        entry_count: entries.len(),
        last_backup: None,
    })
}

#[tauri::command]
pub async fn vault_list_backups() -> Result<Vec<String>, String> {
    let dir = backup_dir();
    if !dir.exists() {
        return Ok(vec![]);
    }

    let mut backups: Vec<String> = fs::read_dir(&dir)
        .map_err(|e| format!("Read backup dir: {}", e))?
        .filter_map(|e| e.ok())
        .filter(|e| e.path().extension().is_some_and(|ext| ext == "json"))
        .filter_map(|e| e.path().file_stem().and_then(|n| n.to_str()).map(|s| s.to_string()))
        .collect();

    backups.sort_by(|a, b| b.cmp(a));
    Ok(backups)
}

#[tauri::command]
pub async fn vault_change_password(new_password: String, state: State<'_, VaultState>) -> Result<(), String> {
    let mut unlocked = state.unlocked_entries.lock().map_err(|e| format!("Lock error: {}", e))?;
    let entries = unlocked.as_mut().ok_or_else(|| "Vault is locked".to_string())?;

    let new_salt = generate_salt();
    save_entries_to_disk(entries, &new_password, &new_salt)?;

    {
        let mut s = state.salt.lock().map_err(|e| format!("Lock error: {}", e))?;
        *s = Some(hex::encode(new_salt));
    }
    {
        let mut p = state.password.lock().map_err(|e| format!("Lock error: {}", e))?;
        *p = Some(new_password);
    }

    Ok(())
}
