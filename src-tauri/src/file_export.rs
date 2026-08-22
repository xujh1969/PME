use crate::{export_files, file_dialogs};

pub fn export_markdown_file_dialog(
    app: tauri::AppHandle,
    default_file_name: String,
    content: String,
) -> Result<Option<String>, String> {
    let Some(path) = file_dialogs::pick_markdown_save_file(&app, &default_file_name)? else {
        return Ok(None);
    };
    export_files::write_text_export_file(&path, &content)?;
    Ok(Some(path.to_string_lossy().to_string()))
}

pub fn export_binary_file_dialog(
    app: tauri::AppHandle,
    default_file_name: String,
    bytes: Vec<u8>,
) -> Result<Option<String>, String> {
    let Some(path) = file_dialogs::pick_zip_save_file(&app, &default_file_name)? else {
        return Ok(None);
    };
    export_files::write_binary_export_file(&path, &bytes)?;
    Ok(Some(path.to_string_lossy().to_string()))
}
