use base64::{engine::general_purpose, Engine as _};
use std::time::{SystemTime, UNIX_EPOCH};

#[tauri::command]
fn get_runtime_status() -> Result<serde_json::Value, String> {
    let clients = vec![serde_json::json!({
        "pid": 0,
        "name": "RobloxClient_1"
    })];
    Ok(serde_json::json!({ "clients": clients }))
}

#[tauri::command]
fn inject_dll(dll_base64: String, name: String) -> Result<serde_json::Value, String> {
    let bytes = general_purpose::STANDARD
        .decode(dll_base64.as_bytes())
        .map_err(|e| format!("Invalid DLL data: {}", e))?;
    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_millis();
    let safe = name.replace(|c: char| !c.is_ascii_alphanumeric() && c != '.' && c != '-' && c != '_', "_");
    let path = std::env::temp_dir().join(format!("unfilterd-{}-{}", ts, safe));
    std::fs::write(&path, &bytes).map_err(|e| format!("Failed to write DLL: {}", e))?;
    // Injection into a live Roblox process is not implemented here; we validate and stage the DLL.
    Ok(serde_json::json!({
        "success": true,
        "message": format!("DLL staged at {} ({} bytes). Live process injection not implemented.", path.display(), bytes.len())
    }))
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![get_runtime_status, inject_dll])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}