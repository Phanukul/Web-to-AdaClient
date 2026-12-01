fn main() {
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(&["hardware_command"])),
    )
    .expect("Tauri build failed");
}
