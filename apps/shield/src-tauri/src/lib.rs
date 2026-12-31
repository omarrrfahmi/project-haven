use base64::{engine::general_purpose::STANDARD, Engine};
use std::{fs, io::Write};
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

#[tauri::command]
fn open_resource(app: tauri::AppHandle, value: String) -> Result<(), String> {
    let url = url::Url::parse(&value).map_err(|_| "Invalid resource URL")?;
    let hosts = [
        "haven-every-life-matters.vercel.app",
        "findahelpline.com",
        "sites.google.com",
        "befrienders.org.my",
        "988lifeline.org",
        "www.samaritans.org",
        "www.lifeline.org.au",
        "www.nhs.uk",
        "openpathcollective.org",
        "www.bacp.co.uk",
        "mmha.org.my",
        "www.who.int",
        "stopncii.org",
        "takeitdown.ncmec.org",
        "www.missingkids.org",
        "www.cybersecurity.my",
        "www.ic3.gov",
        "support.google.com",
        "www.fbi.gov",
    ];
    if url.scheme() != "https"
        || !url.username().is_empty()
        || url.password().is_some()
        || url.port().is_some()
        || !hosts.contains(&url.host_str().unwrap_or(""))
    {
        return Err("Only reviewed HTTPS help resources can be opened".into());
    }
    app.opener()
        .open_url(url.as_str(), None::<&str>)
        .map_err(|_| "Could not open the official resource in your browser".into())
}

fn vault_path(app: &tauri::AppHandle) -> Result<std::path::PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|_| "Application data directory unavailable")?;
    fs::create_dir_all(&dir).map_err(|_| "Cannot prepare private storage")?;
    Ok(dir.join("evidence.hvn"))
}
#[tauri::command]
fn platform_status() -> serde_json::Value {
    serde_json::json!({"platform":std::env::consts::OS,"nativeBinding":haven_native::native_binding_supported(),"biometrics":false,"automaticMonitoring":false,"deviceAssessment":cfg!(any(windows,target_os="macos")),"version":env!("CARGO_PKG_VERSION")})
}
#[tauri::command]
async fn assess_device() -> Result<Vec<haven_native::defense::Check>, String> {
    tauri::async_runtime::spawn_blocking(haven_native::defense::assess)
        .await
        .map_err(|_| "Assessment failed safely".into())
}
#[tauri::command]
async fn device_seal(value: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || haven_native::device_seal(&value))
        .await
        .map_err(|_| "Native protection failed")?
}
#[tauri::command]
async fn device_unseal(value: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || haven_native::device_unseal(&value))
        .await
        .map_err(|_| "Native protection failed")?
}
#[tauri::command]
fn vault_load(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let path = vault_path(&app)?;
    if !path.exists() {
        return Ok(None);
    }
    let metadata = fs::symlink_metadata(&path).map_err(|_| "Cannot inspect vault")?;
    if metadata.file_type().is_symlink() || metadata.len() > 68 * 1024 * 1024 {
        return Err("Unsafe or oversized vault rejected".into());
    }
    let data = fs::read_to_string(path).map_err(|_| "Cannot read encrypted vault")?;
    haven_native::validate_ciphertext_file(&data)?;
    Ok(Some(data))
}
#[tauri::command]
fn vault_save(app: tauri::AppHandle, value: String) -> Result<(), String> {
    haven_native::validate_ciphertext_file(&value)?;
    let path = vault_path(&app)?;
    if fs::symlink_metadata(&path)
        .map(|m| m.file_type().is_symlink())
        .unwrap_or(false)
    {
        return Err("Symbolic-link target rejected".into());
    }
    let pending = path.with_extension("pending");
    if fs::symlink_metadata(&pending)
        .map(|m| m.file_type().is_symlink())
        .unwrap_or(false)
    {
        return Err("Symbolic-link target rejected".into());
    }
    let mut file = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&pending)
        .map_err(|_| "Pending save exists or cannot be created; original vault is preserved")?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        file.set_permissions(fs::Permissions::from_mode(0o600))
            .map_err(|_| "Cannot protect vault permissions")?;
    }
    file.write_all(value.as_bytes())
        .and_then(|_| file.sync_all())
        .map_err(|_| "Encrypted save failed; original preserved")?;
    drop(file);
    fs::rename(&pending, &path)
        .map_err(|_| "Atomic replacement failed; original and encrypted pending save preserved")?;
    Ok(())
}
#[tauri::command]
fn vault_delete(app: tauri::AppHandle, confirmed: bool) -> Result<(), String> {
    if !confirmed {
        return Err("Explicit confirmation required".into());
    }
    let p = vault_path(&app)?;
    if p.exists() {
        fs::remove_file(p).map_err(|_| "Cannot delete encrypted vault")?;
    }
    Ok(())
}
#[tauri::command]
async fn export_file(
    app: tauri::AppHandle,
    name: String,
    data: String,
    confirmed: bool,
) -> Result<bool, String> {
    if !confirmed || data.len() > 90 * 1024 * 1024 {
        return Err("Export consent missing or export too large".into());
    }
    if name.len() > 120
        || name.contains(['/', '\\'])
        || ![".pdf", ".json", ".hvn", ".txt"]
            .iter()
            .any(|ext| name.ends_with(ext))
    {
        return Err("Unsupported export filename".into());
    }
    let bytes = STANDARD.decode(data).map_err(|_| "Invalid export data")?;
    let destination = app
        .dialog()
        .file()
        .set_file_name(&name)
        .blocking_save_file();
    let Some(selected) = destination else {
        return Ok(false);
    };
    let path = selected
        .into_path()
        .map_err(|_| "Selected destination is not a supported local file")?;
    if fs::symlink_metadata(&path)
        .map(|m| m.file_type().is_symlink())
        .unwrap_or(false)
    {
        return Err("Symbolic-link export rejected".into());
    }
    fs::write(path, bytes).map_err(|_| "Export could not be written")?;
    Ok(true)
}
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init());
    #[cfg(desktop)]
    let builder = builder
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init());
    builder
        .invoke_handler(tauri::generate_handler![
            platform_status,
            assess_device,
            device_seal,
            device_unseal,
            vault_load,
            vault_save,
            vault_delete,
            export_file,
            open_resource
        ])
        .on_window_event(|window, event| {
            if matches!(event, tauri::WindowEvent::Destroyed) {
                let _ = window.label();
            }
        })
        .run(tauri::generate_context!())
        .expect("HAVEN could not start");
}
