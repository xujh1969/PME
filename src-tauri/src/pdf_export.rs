use std::{env, fs, time::{SystemTime, UNIX_EPOCH}};

use crate::{export_files, file_dialogs, system_integration};

pub fn export_html_to_pdf_dialog(
    app: tauri::AppHandle,
    default_file_name: String,
    html: String,
) -> Result<Option<String>, String> {
    let Some(pdf_path) = file_dialogs::pick_pdf_save_file(&app, &default_file_name)? else {
        return Ok(None);
    };
    let export_id = timestamp_millis();
    let temp_html = env::temp_dir().join(format!("pme-export-{}.html", export_id));
    let temp_pdf = env::temp_dir().join(format!("pme-export-{}.pdf", export_id));
    let temp_profile = env::temp_dir().join(format!("pme-edge-profile-{}", export_id));
    fs::create_dir_all(&temp_profile).map_err(|error| error.to_string())?;
    fs::write(&temp_html, html).map_err(|error| error.to_string())?;

    let edge = export_files::find_edge_executable();
    let file_url = export_files::path_to_file_url(&temp_html);
    let output = system_integration::command_no_window(&edge)
        .args([
            "--headless=new",
            "--disable-gpu",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-extensions",
            "--allow-file-access-from-files",
            "--no-pdf-header-footer",
            "--print-to-pdf-no-header",
            "--virtual-time-budget=10000",
            &format!("--user-data-dir={}", temp_profile.to_string_lossy()),
            &format!("--print-to-pdf={}", temp_pdf.to_string_lossy()),
            &file_url,
        ])
        .output()
        .map_err(|error| error.to_string());
    let output = output?;
    if !output.status.success() {
        let _ = fs::remove_file(&temp_html);
        let _ = fs::remove_file(&temp_pdf);
        let _ = fs::remove_dir_all(&temp_profile);
        return Err(String::from_utf8_lossy(&output.stderr).trim().to_string());
    }
    export_files::wait_for_pdf_file(&temp_pdf)?;
    export_files::replace_pdf_file(&temp_pdf, &pdf_path)?;
    let _ = fs::remove_file(&temp_html);
    let _ = fs::remove_file(&temp_pdf);
    let _ = fs::remove_dir_all(&temp_profile);

    Ok(Some(pdf_path.to_string_lossy().to_string()))
}

fn timestamp_millis() -> u128 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_millis())
        .unwrap_or(0)
}
