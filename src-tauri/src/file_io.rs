use serde::Serialize;
use std::{fs, path::PathBuf};

use crate::workspace_files;

#[derive(Serialize)]
pub struct BinaryFilePayload {
    bytes: Vec<u8>,
    #[serde(rename = "mimeType")]
    mime_type: String,
}

pub fn read_text_file_path(file_path: String) -> Result<String, String> {
    let path = PathBuf::from(file_path);
    if !path.is_file() || !workspace_files::is_markdown_path(&path) {
        return Err("The Markdown file no longer exists.".to_string());
    }
    fs::read_to_string(path).map_err(|error| error.to_string())
}

pub fn write_text_file_path(file_path: String, content: String) -> Result<(), String> {
    let path = PathBuf::from(file_path);
    if !workspace_files::is_markdown_path(&path) {
        return Err("Please select a Markdown file.".to_string());
    }
    fs::write(path, content).map_err(|error| error.to_string())
}

pub fn read_binary_file_path(file_path: String) -> Result<BinaryFilePayload, String> {
    let path = PathBuf::from(file_path);
    if !path.is_file() {
        return Err("The file no longer exists.".to_string());
    }
    let mime_type = workspace_files::image_mime(&path)
        .or_else(|| workspace_files::video_mime(&path))
        .ok_or_else(|| "Please select an image or video file.".to_string())?;
    let bytes = fs::read(path).map_err(|error| error.to_string())?;
    Ok(BinaryFilePayload {
        bytes,
        mime_type: mime_type.to_string(),
    })
}
