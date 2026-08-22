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

/// 打印文档：用与 PDF 导出一致的 Edge headless 管线生成 PDF 到应用缓存目录，
/// 返回路径，由前端用 WebView2 窗口加载显示（Chromium 内置 PDF 查看器，
/// 样式/页边距完全保真），通过 PDF 查看器自带打印按钮唤起系统打印对话框。
pub fn print_document_pdf(app: &tauri::AppHandle, html: String) -> Result<String, String> {
    use tauri::Manager;
    let cache_dir = app.path().app_cache_dir().map_err(|error| error.to_string())?;
    let print_dir = cache_dir.join("print-preview");
    fs::create_dir_all(&print_dir).map_err(|error| error.to_string())?;
    let temp_html = print_dir.join("print-preview.html");
    let pdf_path = print_dir.join("print-preview.pdf");
    let temp_profile = print_dir.join("edge-profile");

    // 清理上次的 Edge profile，避免 --user-data-dir 目录被占用
    if temp_profile.exists() {
        fs::remove_dir_all(&temp_profile).map_err(|error| error.to_string())?;
    }
    let _ = fs::remove_file(&pdf_path);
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
            &format!("--print-to-pdf={}", pdf_path.to_string_lossy()),
            &file_url,
        ])
        .output()
        .map_err(|error| error.to_string());
    let output = output?;
    if !output.status.success() {
        let _ = fs::remove_file(&temp_html);
        let _ = fs::remove_dir_all(&temp_profile);
        return Err(String::from_utf8_lossy(&output.stderr).trim().to_string());
    }
    export_files::wait_for_pdf_file(&pdf_path)?;
    let _ = fs::remove_file(&temp_html);
    let _ = fs::remove_dir_all(&temp_profile);

    Ok(pdf_path.to_string_lossy().to_string())
}
