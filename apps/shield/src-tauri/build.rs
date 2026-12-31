fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "platform_status",
            "assess_device",
            "device_seal",
            "device_unseal",
            "vault_load",
            "vault_save",
            "vault_delete",
            "export_file",
            "open_resource",
        ]),
    ))
    .expect("Tauri build configuration failed");
}
