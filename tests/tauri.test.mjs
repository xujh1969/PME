import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const tauriConfig = JSON.parse(readFileSync(new URL("../src-tauri/tauri.conf.json", import.meta.url), "utf8"));
const cargoToml = readFileSync(new URL("../src-tauri/Cargo.toml", import.meta.url), "utf8");
const mainRs = readFileSync(new URL("../src-tauri/src/main.rs", import.meta.url), "utf8");
const appSupportRs = readFileSync(new URL("../src-tauri/src/app_support.rs", import.meta.url), "utf8");
const fileExportRs = readFileSync(new URL("../src-tauri/src/file_export.rs", import.meta.url), "utf8");
const fileDialogsRs = readFileSync(new URL("../src-tauri/src/file_dialogs.rs", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const fileIoRs = readFileSync(new URL("../src-tauri/src/file_io.rs", import.meta.url), "utf8");
const mediaFilesRs = readFileSync(new URL("../src-tauri/src/media_files.rs", import.meta.url), "utf8");
const pdfExportRs = readFileSync(new URL("../src-tauri/src/pdf_export.rs", import.meta.url), "utf8");
const systemIntegrationRs = readFileSync(new URL("../src-tauri/src/system_integration.rs", import.meta.url), "utf8");
const workspaceFilesRs = readFileSync(new URL("../src-tauri/src/workspace_files.rs", import.meta.url), "utf8");

test("exposes Tauri development and build scripts", () => {
  assert.equal(packageJson.scripts["tauri:dev"], "tauri dev");
  assert.equal(packageJson.scripts["tauri:build"], "tauri build");
  assert.equal(packageJson.dependencies["@tauri-apps/api"].startsWith("^2."), true);
  assert.equal(packageJson.devDependencies["@tauri-apps/cli"].startsWith("^2."), true);
});

test("points Tauri to the Vite dev server and production dist", () => {
  assert.equal(tauriConfig.build.devUrl, "http://127.0.0.1:5173");
  assert.equal(tauriConfig.build.frontendDist, "../dist");
  assert.equal(tauriConfig.build.beforeBuildCommand, "npm run build");
  assert.deepEqual(tauriConfig.bundle.icon, [
    "icons/32x32.png",
    "icons/128x128.png",
    "icons/128x128@2x.png",
    "icons/icon.png",
    "icons/icon.icns",
    "icons/icon.ico",
  ]);
});

test("uses a dark native window background during startup", () => {
  assert.equal(tauriConfig.app.windows[0].backgroundColor, "#050505");
});

test("enables native file drag and drop on the Tauri window", () => {
  assert.equal(tauriConfig.app.windows[0].dragDropEnabled, true);
});

test("allows network resources in the packaged Tauri app CSP without remote scripts", () => {
  const csp = tauriConfig.app.security.csp;

  assert.match(csp, /img-src[^;]*https:/);
  assert.match(csp, /img-src[^;]*http:/);
  assert.match(csp, /connect-src[^;]*https:/);
  assert.match(csp, /connect-src[^;]*http:/);
  assert.match(csp, /media-src[^;]*https:/);
  assert.match(csp, /media-src[^;]*http:/);
  assert.match(csp, /script-src 'self'/);
  assert.equal(/script-src[^;]*https:/.test(csp), false);
  assert.equal(/script-src[^;]*http:/.test(csp), false);
});

test("defines a minimal Tauri 2 Rust application", () => {
  assert.equal(cargoToml.includes("tauri = { version = \"2\""), true);
  assert.equal(cargoToml.includes("tauri-build = { version = \"2\""), true);
  assert.equal(mainRs.includes("tauri::Builder::default()"), true);
  assert.equal(mainRs.includes("tauri::generate_context!()"), true);
  assert.equal(mainRs.includes("mod app_support;"), true);
  assert.equal(mainRs.includes("mod export_files;"), true);
  assert.equal(mainRs.includes("mod file_export;"), true);
  assert.equal(mainRs.includes("mod file_dialogs;"), true);
  assert.equal(mainRs.includes("mod file_io;"), true);
  assert.equal(mainRs.includes("mod media_files;"), true);
  assert.equal(mainRs.includes("mod pdf_export;"), true);
  assert.equal(mainRs.includes("mod system_integration;"), true);
  assert.equal(mainRs.includes("mod workspace_files;"), true);
});

test("registers native workspace file commands", () => {
  assert.equal(mainRs.includes("create_workspace_dialog"), true);
  assert.equal(mainRs.includes("open_workspace_dialog"), true);
  assert.equal(mainRs.includes("open_markdown_file_dialog"), true);
  assert.equal(mainRs.includes("open_markdown_file_path"), true);
  assert.equal(mainRs.includes("pick_workspace_parent_dialog"), true);
  assert.equal(mainRs.includes("open_workspace_path"), true);
  assert.equal(mainRs.includes("export_html_to_pdf_dialog"), true);
  assert.equal(mainRs.includes("print_document_pdf"), true);
  assert.equal(mainRs.includes("export_markdown_file_dialog"), true);

  // 打印预览：WebView2 窗口加载缓存目录里的 PDF（asset 协议需覆盖 $APPCACHE）
  const capabilitySource = readFileSync(
    new URL("../src-tauri/capabilities/default.json", import.meta.url),
    "utf8",
  );
  assert.equal(capabilitySource.includes('"print-preview"'), true);
  assert.equal(capabilitySource.includes("core:webview:allow-create-webview-window"), true);
  assert.equal(capabilitySource.includes("core:window:allow-destroy"), true);
  assert.equal(capabilitySource.includes("core:window:allow-set-focus"), true);
  assert.equal(tauriConfig.app.security.assetProtocol.scope.includes("$APPCACHE/**"), true);
  assert.equal(mainRs.includes("export_binary_file_dialog"), true);
  assert.equal(mainRs.includes("read_binary_file_path"), true);
  assert.equal(mainRs.includes("pick_image_file_dialog"), true);
  assert.equal(mainRs.includes("pick_markdown_link_dialog"), true);
  assert.equal(mainRs.includes("read_text_file_path"), true);
  assert.equal(mainRs.includes("write_text_file_path"), true);
  assert.equal(mainRs.includes("ImageFilePayload"), true);
  assert.equal(mainRs.includes("write_text_file"), true);
  assert.equal(mainRs.includes("write_binary_file"), true);
  assert.equal(mainRs.includes("remove_file"), true);
});

test("accepts both md and markdown file extensions in native commands", () => {
  assert.equal(workspaceFilesRs.includes('extension.eq_ignore_ascii_case("md")'), true);
  assert.equal(workspaceFilesRs.includes('extension.eq_ignore_ascii_case("markdown")'), true);
});

test("owns workspace file scanning and safe child path resolution outside the Tauri main module", () => {
  assert.equal(mainRs.includes("fn read_workspace("), false);
  assert.equal(mainRs.includes("fn collect_workspace_files("), false);
  assert.equal(mainRs.includes("fn create_workspace_at("), false);
  assert.equal(mainRs.includes("fn normalize_project_name("), false);
  assert.equal(mainRs.includes("fn resolve_child("), false);
  assert.equal(mainRs.includes("fn is_markdown_path("), false);
  assert.equal(mainRs.includes("fn image_mime("), false);
  assert.equal(mainRs.includes("fn video_mime("), false);
  assert.equal(workspaceFilesRs.includes("pub fn read_workspace"), true);
  assert.equal(workspaceFilesRs.includes("pub fn create_workspace"), true);
  assert.equal(workspaceFilesRs.includes("fn normalize_project_name"), true);
  assert.equal(workspaceFilesRs.includes("fn collect_workspace_files"), true);
  assert.equal(workspaceFilesRs.includes("fn resolve_child"), true);
  assert.equal(workspaceFilesRs.includes("pub fn image_mime"), true);
  assert.equal(workspaceFilesRs.includes("pub fn video_mime"), true);
});

test("exports PDF through Edge headless without print headers", () => {
  const exportFilesSource = readFileSync(new URL("../src-tauri/src/export_files.rs", import.meta.url), "utf8");

  assert.equal(mainRs.includes("--print-to-pdf="), false);
  assert.equal(pdfExportRs.includes("--print-to-pdf="), true);
  assert.equal(pdfExportRs.includes("--no-pdf-header-footer"), true);
  assert.equal(pdfExportRs.includes("--user-data-dir="), true);
  assert.equal(pdfExportRs.includes("--dump-dom"), false);
  assert.equal(mainRs.includes("fn percent_encode_path"), false);
  assert.equal(exportFilesSource.includes("fn percent_encode_path"), true);
  assert.equal(pdfExportRs.includes("export_files::path_to_file_url(&temp_html)"), true);
  assert.equal(mainRs.includes("fn find_edge_executable"), false);
  assert.equal(pdfExportRs.includes("export_files::find_edge_executable()"), true);
  assert.equal(exportFilesSource.includes("pub fn find_edge_executable"), true);
  assert.equal(pdfExportRs.includes("wait_for_pdf_file(&temp_pdf)?"), true);
  assert.equal(pdfExportRs.includes("replace_pdf_file(&temp_pdf, &pdf_path)?"), true);
  assert.equal(pdfExportRs.includes("file_dialogs::pick_pdf_save_file"), true);
});

test("prints PDF to a temporary file before replacing the selected destination", () => {
  // 限定到导出函数体（同文件里 print_document_pdf 直接写最终路径，会误伤全文件断言）
  const exportFn = pdfExportRs.slice(0, pdfExportRs.indexOf("fn print_document_pdf"));

  assert.match(exportFn, /let temp_pdf = env::temp_dir\(\)\.join/);
  assert.match(exportFn, /--print-to-pdf=\{\}", temp_pdf\.to_string_lossy\(\)/);
  assert.equal(exportFn.includes("--print-to-pdf={}\", pdf_path.to_string_lossy()"), false);
  assert.equal(mainRs.includes("fn replace_pdf_file(source: &Path, destination: &Path)"), false);
  assert.equal(exportFn.includes("export_files::replace_pdf_file(&temp_pdf, &pdf_path)?"), true);
});

test("writes exported markdown and packages through temporary files before replacing destinations", () => {
  const markdownBlock = fileExportRs;
  const binaryBlock = fileExportRs;

  assert.equal(markdownBlock.includes("write_text_export_file(&path, &content)?"), true);
  assert.equal(binaryBlock.includes("write_binary_export_file(&path, &bytes)?"), true);
  assert.equal(markdownBlock.includes("fs::write(&path, content)"), false);
  assert.equal(binaryBlock.includes("fs::write(&path, bytes)"), false);
  assert.equal(mainRs.includes("write_text_export_file(&path, &content)?"), false);
  assert.equal(mainRs.includes("write_binary_export_file(&path, &bytes)?"), false);
  assert.equal(mainRs.includes("fn replace_file(source: &Path, destination: &Path)"), false);
  const exportFilesSource = readFileSync(new URL("../src-tauri/src/export_files.rs", import.meta.url), "utf8");
  assert.equal(exportFilesSource.includes("pub fn write_text_export_file"), true);
  assert.equal(exportFilesSource.includes("pub fn write_binary_export_file"), true);
  assert.equal(exportFilesSource.includes("fn replace_file(source: &Path, destination: &Path)"), true);
});

test("owns native file dialog scripts outside the Tauri main module", () => {
  assert.equal(mainRs.includes("New-Object System.Windows.Forms.SaveFileDialog"), false);
  assert.equal(mainRs.includes("New-Object System.Windows.Forms.OpenFileDialog"), false);
  assert.equal(pdfExportRs.includes("file_dialogs::pick_pdf_save_file"), true);
  assert.equal(mainRs.includes("file_dialogs::pick_image_files"), true);
  assert.equal(mainRs.includes("file_dialogs::pick_video_files"), true);
  assert.equal(fileDialogsRs.includes("pub fn pick_pdf_save_file"), true);
  assert.equal(fileDialogsRs.includes("pub fn pick_image_files"), true);
  assert.equal(fileDialogsRs.includes("pub fn pick_video_files"), true);
});

test("uses Tauri native save dialogs instead of hidden PowerShell SaveFileDialog", () => {
  const saveDialogBlock = fileDialogsRs.match(/fn pick_save_file[\s\S]+?\.and_then\(\|file_path\| file_path\.as_path\(\)\.map\(Path::to_path_buf\)\)\)\n\}/)?.[0] || "";

  assert.equal(saveDialogBlock.includes("app\n        .dialog()\n        .file()"), true);
  assert.equal(saveDialogBlock.includes(".blocking_save_file()"), true);
  assert.equal(saveDialogBlock.includes("New-Object System.Windows.Forms.SaveFileDialog"), false);
  assert.equal(saveDialogBlock.includes("command_no_window"), false);
  assert.equal(saveDialogBlock.includes("powershell"), false);
  assert.match(fileDialogsRs, /pub fn pick_pdf_save_file\(\s+app: &tauri::AppHandle,/);
});

test("uses Tauri native media file pickers instead of hidden PowerShell OpenFileDialog", () => {
  assert.equal(fileDialogsRs.includes("New-Object System.Windows.Forms.OpenFileDialog"), false);
  assert.equal(fileDialogsRs.includes("command_no_window"), false);
  assert.equal(fileDialogsRs.includes("powershell"), false);
  assert.match(fileDialogsRs, /pub fn pick_image_files\(app: &tauri::AppHandle\)/);
  assert.match(fileDialogsRs, /pub fn pick_video_files\(app: &tauri::AppHandle\)/);
  assert.equal(fileDialogsRs.includes(".blocking_pick_files()"), true);
});

test("owns config and bundled manual file lookup outside the Tauri main module", () => {
  assert.equal(mainRs.includes("fn get_user_config_dir("), false);
  assert.equal(mainRs.includes("let app_dir_candidates = ["), false);
  assert.equal(mainRs.includes("app_support::read_config_file()"), true);
  assert.equal(mainRs.includes("app_support::write_config_file(&content)"), true);
  assert.equal(mainRs.includes("app_support::read_readme_file()"), true);
  assert.equal(appSupportRs.includes("fn get_user_config_dir("), true);
  assert.equal(appSupportRs.includes("pub fn read_config_file()"), true);
  assert.equal(appSupportRs.includes("pub fn write_config_file("), true);
  assert.equal(appSupportRs.includes("pub fn read_readme_file()"), true);
  assert.equal(appSupportRs.includes("PME使用说明书.md"), true);
});

test("owns native media payload loading outside the Tauri main module", () => {
  assert.equal(mainRs.includes("struct ImageFilePayload"), false);
  assert.equal(mainRs.includes("fn read_image_file_payload("), false);
  assert.equal(mainRs.includes("fn read_video_file_payload("), false);
  assert.equal(mainRs.includes("general_purpose::STANDARD.encode"), false);
  assert.equal(mainRs.includes("media_files::read_image_file_payload"), true);
  assert.equal(mainRs.includes("media_files::read_video_file_payload"), true);
  assert.equal(mediaFilesRs.includes("pub struct ImageFilePayload"), true);
  assert.equal(mediaFilesRs.includes("pub fn read_image_file_payload"), true);
  assert.equal(mediaFilesRs.includes("pub fn read_video_file_payload"), true);
  assert.equal(mediaFilesRs.includes("general_purpose::STANDARD.encode"), true);
});

test("owns direct file path IO outside the Tauri main module", () => {
  assert.equal(mainRs.includes("struct BinaryFilePayload"), false);
  assert.equal(mainRs.includes("fs::read_to_string(path)"), false);
  assert.equal(mainRs.includes("fs::write(path, content)"), false);
  assert.equal(mainRs.includes("fs::read(path)"), false);
  assert.equal(mainRs.includes("file_io::read_text_file_path(file_path)"), true);
  assert.equal(mainRs.includes("file_io::write_text_file_path(file_path, content)"), true);
  assert.equal(mainRs.includes("file_io::read_binary_file_path(file_path)"), true);
  assert.equal(fileIoRs.includes("pub struct BinaryFilePayload"), true);
  assert.equal(fileIoRs.includes("pub fn read_text_file_path"), true);
  assert.equal(fileIoRs.includes("pub fn write_text_file_path"), true);
  assert.equal(fileIoRs.includes("pub fn read_binary_file_path"), true);
  assert.equal(fileIoRs.includes("workspace_files::is_markdown_path"), true);
  assert.equal(fileIoRs.includes("workspace_files::image_mime"), true);
  assert.equal(fileIoRs.includes("workspace_files::video_mime"), true);
});

test("owns command-line Markdown detection and external URL opening outside the Tauri main module", () => {
  assert.equal(mainRs.includes("fn command_no_window("), false);
  assert.equal(mainRs.includes("Command::new(\"cmd\")"), false);
  assert.equal(mainRs.includes("if path.ends_with(\".md\") || path.ends_with(\".markdown\")"), false);
  assert.equal(mainRs.includes("system_integration::command_line_markdown_file()"), true);
  assert.equal(mainRs.includes("system_integration::open_external_url(&url)"), true);
  assert.equal(systemIntegrationRs.includes("pub fn command_line_markdown_file()"), true);
  assert.equal(systemIntegrationRs.includes("pub fn open_external_url("), true);
  assert.equal(systemIntegrationRs.includes("Command::new(\"cmd\")"), true);
  assert.equal(systemIntegrationRs.includes(".creation_flags(CREATE_NO_WINDOW)"), true);
});
