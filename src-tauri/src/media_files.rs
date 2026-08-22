use base64::{engine::general_purpose, Engine as _};
use serde::Serialize;
use std::{fs, path::PathBuf};

use crate::workspace_files;

#[derive(Serialize)]
pub struct ImageFilePayload {
    name: String,
    path: String,
    #[serde(rename = "previewUrl")]
    preview_url: String,
    #[serde(rename = "mimeType")]
    mime_type: String,
}

pub fn read_image_file_payload(path: PathBuf) -> Result<ImageFilePayload, String> {
    if !path.is_file() {
        return Err("The image file no longer exists.".to_string());
    }
    let Some(mime_type) = workspace_files::image_mime(&path) else {
        return Err("Please select an image file.".to_string());
    };
    let bytes = fs::read(&path).map_err(|error| error.to_string())?;
    let encoded = general_purpose::STANDARD.encode(bytes);
    Ok(ImageFilePayload {
        name: path
            .file_name()
            .and_then(|name| name.to_str())
            .unwrap_or("image")
            .to_string(),
        path: path.to_string_lossy().to_string(),
        preview_url: format!("data:{};base64,{}", mime_type, encoded),
        mime_type: mime_type.to_string(),
    })
}

pub fn read_video_file_payload(path: PathBuf) -> Result<ImageFilePayload, String> {
    if !path.is_file() {
        return Err("The video file no longer exists.".to_string());
    }
    let Some(mime_type) = workspace_files::video_mime(&path) else {
        return Err("Please select a video file.".to_string());
    };
    Ok(ImageFilePayload {
        name: path
            .file_name()
            .and_then(|name| name.to_str())
            .unwrap_or("video")
            .to_string(),
        path: path.to_string_lossy().to_string(),
        preview_url: path.to_string_lossy().to_string(),
        mime_type: mime_type.to_string(),
    })
}
