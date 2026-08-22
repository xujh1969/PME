use base64::{engine::general_purpose, Engine as _};
use serde::Serialize;
use std::{
    collections::BTreeMap,
    fs,
    path::{Component, Path, PathBuf},
};

#[derive(Serialize)]
pub struct WorkspacePayload {
    kind: String,
    #[serde(rename = "projectName")]
    project_name: String,
    #[serde(rename = "displayName")]
    display_name: String,
    #[serde(rename = "filePath")]
    file_path: String,
    #[serde(rename = "rootPath")]
    root_path: String,
    #[serde(rename = "selectedPath")]
    selected_path: String,
    files: BTreeMap<String, String>,
    paths: Vec<String>,
    #[serde(rename = "assetIndex")]
    asset_index: BTreeMap<String, String>,
}

pub fn read_workspace(root: PathBuf) -> Result<Option<WorkspacePayload>, String> {
    let mut payload = WorkspacePayload {
        kind: "tauri".to_string(),
        project_name: root
            .file_name()
            .and_then(|name| name.to_str())
            .unwrap_or("Untitled Workspace")
            .to_string(),
        display_name: root
            .file_name()
            .and_then(|name| name.to_str())
            .unwrap_or("Untitled Workspace")
            .to_string(),
        file_path: String::new(),
        root_path: root.to_string_lossy().to_string(),
        selected_path: String::new(),
        files: BTreeMap::new(),
        paths: Vec::new(),
        asset_index: BTreeMap::new(),
    };

    collect_workspace_files(&root, &root, &mut payload)?;
    Ok(Some(payload))
}

pub fn read_markdown_file_workspace(file_path: PathBuf) -> Result<Option<WorkspacePayload>, String> {
    if !file_path.is_file() || !is_markdown_path(&file_path) {
        return Err("Please select a Markdown file.".to_string());
    }
    let root = file_path
        .parent()
        .ok_or_else(|| "The selected file has no parent folder.".to_string())?
        .to_path_buf();
    let file_name = file_path
        .file_name()
        .and_then(|name| name.to_str())
        .ok_or_else(|| "Invalid Markdown file name.".to_string())?
        .to_string();
    let markdown = fs::read_to_string(&file_path).map_err(|error| error.to_string())?;
    let full_file_path = file_path.to_string_lossy().to_string();
    let mut payload = WorkspacePayload {
        kind: "tauri-file".to_string(),
        project_name: file_path
            .file_stem()
            .and_then(|name| name.to_str())
            .unwrap_or("Markdown")
            .to_string(),
        display_name: file_name.clone(),
        file_path: full_file_path.clone(),
        root_path: root.to_string_lossy().to_string(),
        selected_path: full_file_path.clone(),
        files: BTreeMap::new(),
        paths: vec![full_file_path.clone()],
        asset_index: BTreeMap::new(),
    };
    payload.files.insert(full_file_path, markdown.clone());
    collect_markdown_image_files(&root, &markdown, &mut payload)?;
    Ok(Some(payload))
}

pub fn create_workspace(root: PathBuf, project_name: &str) -> Result<Option<WorkspacePayload>, String> {
    let project_name = normalize_project_name(project_name);
    let root = root.join(&project_name);
    fs::create_dir_all(root.join("assets")).map_err(|error| error.to_string())?;
    let readme = root.join("README.md");
    if !readme.exists() {
        fs::write(
            &readme,
            format!("# {}\n\nStart writing with PME.\n", project_name),
        )
        .map_err(|error| error.to_string())?;
    }
    read_workspace(root)
}

pub fn write_text_file(root_path: &str, path: &str, content: &str) -> Result<(), String> {
    let file_path = resolve_child(Path::new(root_path), path)?;
    if let Some(parent) = file_path.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    fs::write(file_path, content).map_err(|error| error.to_string())
}

pub fn write_binary_file(root_path: &str, path: &str, bytes: &[u8]) -> Result<(), String> {
    let file_path = resolve_child(Path::new(root_path), path)?;
    if let Some(parent) = file_path.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    fs::write(file_path, bytes).map_err(|error| error.to_string())
}

pub fn remove_file(root_path: &str, path: &str) -> Result<(), String> {
    let file_path = resolve_child(Path::new(root_path), path)?;
    if file_path.exists() {
        fs::remove_file(file_path).map_err(|error| error.to_string())?;
    }
    Ok(())
}

fn collect_workspace_files(
    root: &Path,
    current: &Path,
    payload: &mut WorkspacePayload,
) -> Result<(), String> {
    let entries = fs::read_dir(current).map_err(|error| error.to_string())?;
    for entry in entries {
        let entry = entry.map_err(|error| error.to_string())?;
        let path = entry.path();
        let relative = path
            .strip_prefix(root)
            .map_err(|error| error.to_string())?
            .to_string_lossy()
            .replace('\\', "/");

        if path.is_dir() {
            payload.paths.push(format!("{}/", relative));
            collect_workspace_files(root, &path, payload)?;
            continue;
        }

        payload.paths.push(relative.clone());
        if is_markdown_path(&path) {
            payload.files.insert(
                relative,
                fs::read_to_string(&path).map_err(|error| error.to_string())?,
            );
        } else if let Some(mime) = image_mime(&path) {
            let bytes = fs::read(&path).map_err(|error| error.to_string())?;
            payload.files.insert(
                relative,
                format!(
                    "data:{};base64,{}",
                    mime,
                    general_purpose::STANDARD.encode(bytes)
                ),
            );
        }
    }
    Ok(())
}

fn collect_markdown_image_files(
    root: &Path,
    markdown: &str,
    payload: &mut WorkspacePayload,
) -> Result<(), String> {
    for image_path in extract_markdown_image_paths(markdown) {
        if is_remote_or_data_path(&image_path) {
            continue;
        }
        let normalized = image_path.replace('\\', "/");
        let candidate = if Path::new(&normalized).is_absolute() {
            PathBuf::from(&normalized)
        } else {
            root.join(&normalized)
        };
        if !candidate.is_file() || image_mime(&candidate).is_none() {
            continue;
        }
        let full_path = candidate.to_string_lossy().replace('\\', "/");
        if payload.files.contains_key(&full_path) {
            continue;
        }
        if let Some(mime) = image_mime(&candidate) {
            let bytes = fs::read(&candidate).map_err(|error| error.to_string())?;
            payload.paths.push(full_path.clone());
            payload.files.insert(
                full_path,
                format!(
                    "data:{};base64,{}",
                    mime,
                    general_purpose::STANDARD.encode(bytes)
                ),
            );
        }
    }
    Ok(())
}

fn extract_markdown_image_paths(markdown: &str) -> Vec<String> {
    let mut paths = Vec::new();
    for line in markdown.lines() {
        let mut rest = line;
        while let Some(start) = rest.find("![") {
            let after_start = &rest[start + 2..];
            let Some(label_end) = after_start.find("](") else {
                break;
            };
            let after_paren = &after_start[label_end + 2..];
            let Some(end) = after_paren.find(')') else {
                break;
            };
            let path = after_paren[..end].trim();
            if !path.is_empty() {
                paths.push(path.to_string());
            }
            rest = &after_paren[end + 1..];
        }

        for attr in ["src=\"", "src='"] {
            let mut html_rest = line;
            while let Some(start) = html_rest.find(attr) {
                let after = &html_rest[start + attr.len()..];
                let quote = if attr.ends_with('"') { '"' } else { '\'' };
                let Some(end) = after.find(quote) else {
                    break;
                };
                let path = after[..end].trim();
                if !path.is_empty() {
                    paths.push(path.to_string());
                }
                html_rest = &after[end + 1..];
            }
        }
    }
    paths
}

fn is_remote_or_data_path(path: &str) -> bool {
    let lower = path.to_ascii_lowercase();
    lower.starts_with("http://")
        || lower.starts_with("https://")
        || lower.starts_with("data:")
        || lower.starts_with("blob:")
}

fn resolve_child(root: &Path, relative: &str) -> Result<PathBuf, String> {
    let mut output = root.to_path_buf();
    for component in Path::new(relative).components() {
        match component {
            Component::Normal(part) => output.push(part),
            _ => return Err("Invalid workspace path".to_string()),
        }
    }
    Ok(output)
}

fn normalize_project_name(project_name: &str) -> String {
    let trimmed = project_name.trim();
    let name = if trimmed.is_empty() {
        "Untitled Workspace"
    } else {
        trimmed
    };
    name.chars()
        .map(|character| match character {
            '\\' | '/' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '_',
            _ => character,
        })
        .collect()
}

pub fn is_markdown_path(path: &Path) -> bool {
    path.extension()
        .and_then(|extension| extension.to_str())
        .is_some_and(|extension| {
            extension.eq_ignore_ascii_case("md") || extension.eq_ignore_ascii_case("markdown")
        })
}

pub fn image_mime(path: &Path) -> Option<&'static str> {
    let extension = path.extension()?.to_str()?.to_ascii_lowercase();
    match extension.as_str() {
        "png" => Some("image/png"),
        "jpg" | "jpeg" => Some("image/jpeg"),
        "gif" => Some("image/gif"),
        "webp" => Some("image/webp"),
        "svg" => Some("image/svg+xml"),
        _ => None,
    }
}

pub fn video_mime(path: &Path) -> Option<&'static str> {
    let extension = path.extension()?.to_str()?.to_ascii_lowercase();
    match extension.as_str() {
        "mp4" => Some("video/mp4"),
        "webm" => Some("video/webm"),
        "ogg" => Some("video/ogg"),
        "mov" => Some("video/quicktime"),
        "avi" => Some("video/x-msvideo"),
        "mkv" => Some("video/x-matroska"),
        _ => None,
    }
}
