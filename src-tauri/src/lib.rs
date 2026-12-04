use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

const DB_DUMP_FILE: &str = "mtco.sqlite.v5.b64";

fn app_data_file(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("app data dir: {e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("create app data dir: {e}"))?;
    Ok(dir.join(DB_DUMP_FILE))
}

/// Absolute path to the local DB dump (survives app updates / reinstalls).
#[tauri::command]
fn get_data_dir(app: AppHandle) -> Result<String, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("app data dir: {e}"))?;
    Ok(dir.to_string_lossy().into_owned())
}

/// Load the sql.js base64 dump from the user AppData directory, if present.
#[tauri::command]
fn load_db_dump(app: AppHandle) -> Result<Option<String>, String> {
    let path = app_data_file(&app)?;
    if !path.exists() {
        return Ok(None);
    }
    let data = fs::read_to_string(&path).map_err(|e| format!("read db dump: {e}"))?;
    if data.trim().is_empty() {
        return Ok(None);
    }
    Ok(Some(data))
}

/// Persist the sql.js base64 dump under the user AppData directory.
#[tauri::command]
fn save_db_dump(app: AppHandle, data: String) -> Result<(), String> {
    let path = app_data_file(&app)?;
    let tmp = path.with_extension("b64.tmp");
    fs::write(&tmp, data.as_bytes()).map_err(|e| format!("write db dump temp: {e}"))?;
    fs::rename(&tmp, &path).map_err(|e| format!("replace db dump: {e}"))?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_data_dir,
            load_db_dump,
            save_db_dump
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
