#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{Emitter, Manager};
use tauri_plugin_dialog::DialogExt;
use std::path::PathBuf;

mod app_support;
mod export_files;
mod file_export;
mod file_dialogs;
mod file_io;
mod media_files;
mod pdf_export;
mod system_integration;
mod workspace_files;

#[tauri::command]
fn open_markdown_file_dialog(app: tauri::AppHandle) -> Result<Option<workspace_files::WorkspacePayload>, String> {
    let (tx, rx) = std::sync::mpsc::channel();
    app.dialog()
        .file()
        .add_filter("Markdown Files", &["md", "markdown"])
        .pick_file(move |result| {
            let _ = tx.send(result);
        });
    match rx.recv() {
        Ok(Some(file_path)) => workspace_files::read_markdown_file_workspace(file_path.as_path().unwrap().to_path_buf()),
        Ok(None) => Ok(None),
        Err(_) => Ok(None),
    }
}

#[tauri::command]
fn open_markdown_file_path(file_path: String) -> Result<Option<workspace_files::WorkspacePayload>, String> {
    let path = PathBuf::from(file_path);
    if !path.is_file() {
        return Err("The recent Markdown file no longer exists.".to_string());
    }
    workspace_files::read_markdown_file_workspace(path)
}

#[tauri::command]
fn pick_markdown_link_dialog(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let (tx, rx) = std::sync::mpsc::channel();
    app.dialog()
        .file()
        .add_filter("Markdown Files", &["md", "markdown"])
        .pick_file(move |result| {
            let _ = tx.send(result);
        });
    Ok(rx.recv().ok().flatten().map(|file_path| file_path.as_path().unwrap().to_string_lossy().to_string()))
}

#[tauri::command]
fn read_text_file_path(file_path: String) -> Result<String, String> {
    file_io::read_text_file_path(file_path)
}

#[tauri::command]
fn write_text_file_path(file_path: String, content: String) -> Result<(), String> {
    file_io::write_text_file_path(file_path, content)
}

#[tauri::command]
fn pick_workspace_parent_dialog(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let (tx, rx) = std::sync::mpsc::channel();
    app.dialog().file().pick_folder(move |result| {
        let _ = tx.send(result);
    });
    Ok(rx.recv().ok().flatten().map(|file_path| file_path.as_path().unwrap().to_string_lossy().to_string()))
}

#[tauri::command]
fn create_workspace_dialog(
    app: tauri::AppHandle,
    project_name: String,
    parent_path: String,
) -> Result<Option<workspace_files::WorkspacePayload>, String> {
    let parent = if parent_path.trim().is_empty() {
        let (tx, rx) = std::sync::mpsc::channel();
        app.dialog().file().pick_folder(move |result| {
            let _ = tx.send(result);
        });
        match rx.recv() {
            Ok(Some(p)) => p.as_path().unwrap().to_path_buf(),
            _ => return Ok(None),
        }
    } else {
        PathBuf::from(parent_path)
    };
    if !parent.is_dir() {
        return Err("The selected project directory does not exist.".to_string());
    }
    workspace_files::create_workspace(parent, &project_name)
}

#[tauri::command]
fn open_workspace_dialog(app: tauri::AppHandle) -> Result<Option<workspace_files::WorkspacePayload>, String> {
    let (tx, rx) = std::sync::mpsc::channel();
    app.dialog().file().pick_folder(move |result| {
        let _ = tx.send(result);
    });
    match rx.recv() {
        Ok(Some(root)) => workspace_files::read_workspace(root.as_path().unwrap().to_path_buf()),
        Ok(None) => Ok(None),
        Err(_) => Ok(None),
    }
}

#[tauri::command]
fn open_workspace_path(root_path: String) -> Result<Option<workspace_files::WorkspacePayload>, String> {
    let root = PathBuf::from(root_path);
    if !root.is_dir() {
        return Err("The recent project folder no longer exists.".to_string());
    }
    workspace_files::read_workspace(root)
}

#[tauri::command]
fn export_html_to_pdf_dialog(
    app: tauri::AppHandle,
    default_file_name: String,
    html: String,
) -> Result<Option<String>, String> {
    pdf_export::export_html_to_pdf_dialog(app, default_file_name, html)
}

#[tauri::command]
fn print_document_pdf(app: tauri::AppHandle, html: String) -> Result<String, String> {
    pdf_export::print_document_pdf(&app, html)
}

#[tauri::command]
fn export_markdown_file_dialog(
    app: tauri::AppHandle,
    default_file_name: String,
    content: String,
) -> Result<Option<String>, String> {
    file_export::export_markdown_file_dialog(app, default_file_name, content)
}

#[tauri::command]
fn export_binary_file_dialog(
    app: tauri::AppHandle,
    default_file_name: String,
    bytes: Vec<u8>,
) -> Result<Option<String>, String> {
    file_export::export_binary_file_dialog(app, default_file_name, bytes)
}

#[tauri::command]
fn read_binary_file_path(file_path: String) -> Result<file_io::BinaryFilePayload, String> {
    file_io::read_binary_file_path(file_path)
}

#[tauri::command]
fn pick_image_file_dialog(app: tauri::AppHandle) -> Result<Vec<media_files::ImageFilePayload>, String> {
    let Some(file_paths) = file_dialogs::pick_image_files(&app)? else {
        return Ok(Vec::new());
    };
    file_paths
        .into_iter()
        .map(media_files::read_image_file_payload)
        .collect()
}

#[tauri::command]
fn pick_video_file_dialog(app: tauri::AppHandle) -> Result<Vec<media_files::ImageFilePayload>, String> {
    let Some(file_paths) = file_dialogs::pick_video_files(&app)? else {
        return Ok(Vec::new());
    };
    file_paths
        .into_iter()
        .map(media_files::read_video_file_payload)
        .collect()
}

#[tauri::command]
fn write_text_file(root_path: String, path: String, content: String) -> Result<(), String> {
    workspace_files::write_text_file(&root_path, &path, &content)
}

#[tauri::command]
fn write_binary_file(root_path: String, path: String, bytes: Vec<u8>) -> Result<(), String> {
    workspace_files::write_binary_file(&root_path, &path, &bytes)
}

#[tauri::command]
fn remove_file(root_path: String, path: String) -> Result<(), String> {
    workspace_files::remove_file(&root_path, &path)
}

fn main() {
    let file_path_arg = system_integration::command_line_markdown_file();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            open_markdown_file_dialog,
            open_markdown_file_path,
            pick_markdown_link_dialog,
            read_text_file_path,
            write_text_file_path,
            pick_workspace_parent_dialog,
            create_workspace_dialog,
            open_workspace_dialog,
            open_workspace_path,
            export_html_to_pdf_dialog,
            print_document_pdf,
            export_markdown_file_dialog,
            export_binary_file_dialog,
            read_binary_file_path,
            pick_image_file_dialog,
            pick_video_file_dialog,
            write_text_file,
            write_binary_file,
            remove_file,
            read_config_file,
            write_config_file,
            get_command_line_file,
            read_readme_file,
            open_external_url,
        ])
        .setup(move |app| {
            let window = app.get_webview_window("main").unwrap();
            if let Some(file_path) = file_path_arg {
                window.emit("open-file-from-cli", file_path).unwrap();
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running PME");
}

#[tauri::command]
fn read_config_file() -> Result<Option<String>, String> {
    app_support::read_config_file()
}

#[tauri::command]
fn write_config_file(content: String) -> Result<(), String> {
    app_support::write_config_file(&content)
}

#[tauri::command]
fn get_command_line_file() -> Result<Option<String>, String> {
    Ok(system_integration::command_line_markdown_file())
}

#[tauri::command]
fn open_external_url(url: String) -> Result<(), String> {
    system_integration::open_external_url(&url)
}

#[tauri::command]
fn read_readme_file() -> Result<String, String> {
    app_support::read_readme_file()
}


