use std::{env, fs, path::PathBuf};

fn get_user_config_dir() -> Result<PathBuf, String> {
    #[cfg(target_os = "windows")]
    {
        if let Ok(userprofile) = env::var("USERPROFILE") {
            return Ok(PathBuf::from(userprofile));
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        if let Ok(home) = env::var("HOME") {
            return Ok(PathBuf::from(home));
        }
    }
    Err("Failed to get user home directory.".to_string())
}

pub fn read_config_file() -> Result<Option<String>, String> {
    let config_path = get_user_config_dir()?.join(".pme").join("config.json");
    if !config_path.exists() {
        return Ok(None);
    }
    fs::read_to_string(&config_path).map(Some).map_err(|error| error.to_string())
}

pub fn write_config_file(content: &str) -> Result<(), String> {
    let config_path = get_user_config_dir()?.join(".pme").join("config.json");
    if let Some(parent) = config_path.parent() {
        fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    fs::write(&config_path, content).map_err(|error| error.to_string())
}

pub fn read_readme_file() -> Result<String, String> {
    let exe_path = env::current_exe().map_err(|error| error.to_string())?;
    let exe_dir = exe_path.parent().ok_or_else(|| "Failed to get app directory.".to_string())?;

    let app_dir_candidates = [
        exe_dir.join("resources").join("app").join("dist").join("assets"),
        exe_dir.join("resources").join("assets"),
        exe_dir.join("assets"),
        exe_dir.to_path_buf(),
        exe_dir
            .parent()
            .map(|path| path.join("resources").join("app").join("dist").join("assets"))
            .unwrap_or_else(|| exe_dir.join("assets")),
        exe_dir
            .parent()
            .map(|path| path.join("resources").join("assets"))
            .unwrap_or_else(|| exe_dir.join("assets")),
        exe_dir.parent().unwrap_or(exe_dir).to_path_buf(),
    ];

    for dir in app_dir_candidates {
        let manual_path = dir.join("PME使用说明书.md");
        if manual_path.exists() {
            return fs::read_to_string(manual_path).map_err(|error| error.to_string());
        }
    }

    let readme_candidates = [
        exe_dir.join("README.md"),
        exe_dir.parent().unwrap_or(exe_dir).join("README.md"),
        exe_dir.join("resources").join("app").join("dist").join("README.md"),
    ];

    for path in readme_candidates {
        if path.exists() {
            return fs::read_to_string(path).map_err(|error| error.to_string());
        }
    }

    Ok("# PME - Portable Markdown Editor\n\n使用说明书未找到。".to_string())
}
