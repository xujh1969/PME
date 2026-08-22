use std::{
    fs,
    path::{Path, PathBuf},
    thread,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

pub fn wait_for_pdf_file(path: &Path) -> Result<(), String> {
    for _attempt in 0..100 {
        if path.metadata().map(|metadata| metadata.len() > 0).unwrap_or(false) {
            return Ok(());
        }
        thread::sleep(Duration::from_millis(100));
    }
    Err("PDF file was not created.".to_string())
}

pub fn replace_pdf_file(source: &Path, destination: &Path) -> Result<(), String> {
    replace_file(source, destination)?;
    wait_for_pdf_file(destination)
}

pub fn path_to_file_url(path: &Path) -> String {
    let path = path.to_string_lossy().replace('\\', "/");
    format!("file:///{}", percent_encode_path(&path))
}

#[cfg(target_os = "windows")]
pub fn find_edge_executable() -> PathBuf {
    [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ]
    .iter()
    .map(PathBuf::from)
    .find(|path| path.exists())
    .unwrap_or_else(|| PathBuf::from("msedge"))
}

#[cfg(not(target_os = "windows"))]
pub fn find_edge_executable() -> PathBuf {
    PathBuf::from("msedge")
}

pub fn write_text_export_file(destination: &Path, content: &str) -> Result<(), String> {
    let temp_path = export_temp_path_for(destination)?;
    let result = fs::write(&temp_path, content)
        .map_err(|error| error.to_string())
        .and_then(|_| replace_file(&temp_path, destination));
    let _ = fs::remove_file(&temp_path);
    result
}

pub fn write_binary_export_file(destination: &Path, bytes: &[u8]) -> Result<(), String> {
    let temp_path = export_temp_path_for(destination)?;
    let result = fs::write(&temp_path, bytes)
        .map_err(|error| error.to_string())
        .and_then(|_| replace_file(&temp_path, destination));
    let _ = fs::remove_file(&temp_path);
    result
}

fn replace_file(source: &Path, destination: &Path) -> Result<(), String> {
    if let Some(parent) = destination.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    fs::copy(source, destination).map(|_| ()).map_err(|error| error.to_string())
}

fn export_temp_path_for(destination: &Path) -> Result<PathBuf, String> {
    let parent = destination.parent().unwrap_or_else(|| Path::new("."));
    let file_name = destination
        .file_name()
        .and_then(|name| name.to_str())
        .unwrap_or("export");
    fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    Ok(parent.join(format!(".{}.{}.tmp", file_name, timestamp_millis())))
}

fn timestamp_millis() -> u128 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_millis())
        .unwrap_or(0)
}

fn percent_encode_path(path: &str) -> String {
    let mut encoded = String::new();
    for byte in path.bytes() {
        match byte {
            b'A'..=b'Z'
            | b'a'..=b'z'
            | b'0'..=b'9'
            | b'/'
            | b':'
            | b'-'
            | b'_'
            | b'.'
            | b'~' => encoded.push(byte as char),
            _ => encoded.push_str(&format!("%{:02X}", byte)),
        }
    }
    encoded
}
