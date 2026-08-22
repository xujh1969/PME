use std::path::{Path, PathBuf};
use tauri_plugin_dialog::DialogExt;

#[cfg(target_os = "windows")]
pub fn pick_pdf_save_file(
    app: &tauri::AppHandle,
    default_file_name: &str,
) -> Result<Option<PathBuf>, String> {
    pick_save_file(app, default_file_name, "PDF Files", &["pdf"], "Export PDF")
}

#[cfg(not(target_os = "windows"))]
pub fn pick_pdf_save_file(
    _app: &tauri::AppHandle,
    _default_file_name: &str,
) -> Result<Option<PathBuf>, String> {
    Ok(None)
}

#[cfg(target_os = "windows")]
pub fn pick_markdown_save_file(
    app: &tauri::AppHandle,
    default_file_name: &str,
) -> Result<Option<PathBuf>, String> {
    pick_save_file(app, default_file_name, "Markdown Files", &["md"], "Export Markdown")
}

#[cfg(not(target_os = "windows"))]
pub fn pick_markdown_save_file(
    _app: &tauri::AppHandle,
    _default_file_name: &str,
) -> Result<Option<PathBuf>, String> {
    Ok(None)
}

#[cfg(target_os = "windows")]
pub fn pick_zip_save_file(
    app: &tauri::AppHandle,
    default_file_name: &str,
) -> Result<Option<PathBuf>, String> {
    pick_save_file(app, default_file_name, "ZIP Files", &["zip"], "Export Package")
}

#[cfg(not(target_os = "windows"))]
pub fn pick_zip_save_file(
    _app: &tauri::AppHandle,
    _default_file_name: &str,
) -> Result<Option<PathBuf>, String> {
    Ok(None)
}

#[cfg(target_os = "windows")]
pub fn pick_image_files(app: &tauri::AppHandle) -> Result<Option<Vec<PathBuf>>, String> {
    pick_files(
        app,
        "Insert Images",
        "Image Files",
        &["png", "jpg", "jpeg", "gif", "webp", "svg"],
    )
}

#[cfg(not(target_os = "windows"))]
pub fn pick_image_files(_app: &tauri::AppHandle) -> Result<Option<Vec<PathBuf>>, String> {
    Ok(None)
}

#[cfg(target_os = "windows")]
pub fn pick_video_files(app: &tauri::AppHandle) -> Result<Option<Vec<PathBuf>>, String> {
    pick_files(
        app,
        "Insert Videos",
        "Video Files",
        &["mp4", "webm", "ogg", "mov", "avi", "mkv"],
    )
}

#[cfg(not(target_os = "windows"))]
pub fn pick_video_files(_app: &tauri::AppHandle) -> Result<Option<Vec<PathBuf>>, String> {
    Ok(None)
}

#[cfg(target_os = "windows")]
fn pick_save_file(
    app: &tauri::AppHandle,
    default_file_name: &str,
    filter_name: &str,
    extensions: &[&str],
    title: &str,
) -> Result<Option<PathBuf>, String> {
    Ok(app
        .dialog()
        .file()
        .set_title(title)
        .set_file_name(default_file_name)
        .add_filter(filter_name, extensions)
        .blocking_save_file()
        .and_then(|file_path| file_path.as_path().map(Path::to_path_buf)))
}

#[cfg(target_os = "windows")]
fn pick_files(
    app: &tauri::AppHandle,
    title: &str,
    filter_name: &str,
    extensions: &[&str],
) -> Result<Option<Vec<PathBuf>>, String> {
    Ok(app
        .dialog()
        .file()
        .set_title(title)
        .add_filter(filter_name, extensions)
        .blocking_pick_files()
        .map(|file_paths| {
            file_paths
                .into_iter()
                .filter_map(|file_path| file_path.as_path().map(Path::to_path_buf))
                .collect()
        }))
}
