import { downloadBlob } from "./export-runtime.mjs";

export async function saveTextExport(adapter, defaultFileName, content) {
  if (adapter.saveTextFileDialog) {
    const savedPath = await adapter.saveTextFileDialog(defaultFileName, content);
    if (savedPath) {
      return savedPath;
    }
    if (adapter.kind === "tauri") {
      return null;
    }
  }
  downloadBlob(new Blob([content], { type: "text/markdown;charset=utf-8" }), defaultFileName);
  return defaultFileName;
}

export async function saveBlobExport(adapter, defaultFileName, blob) {
  if (adapter.saveBlobFileDialog) {
    const savedPath = await adapter.saveBlobFileDialog(defaultFileName, blob);
    if (savedPath) {
      return savedPath;
    }
  }
  downloadBlob(blob, defaultFileName);
  return defaultFileName;
}

export async function savePdfHtmlWithTauri(html, defaultFileName, openMessageModal) {
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    const savedPath = await invoke("export_html_to_pdf_dialog", {
      defaultFileName,
      html,
    });
    if (savedPath) {
      await openMessageModal({ title: "导出完成", message: "PDF 已保存到：\n" + savedPath });
    }
  } catch (error) {
    console.error("PDF export error:", error);
    await openMessageModal({ title: "导出失败", message: "PDF 导出失败：\n" + (error.message || error) });
  }
}

/// Tauri 下打印：Rust 用与 PDF 导出一致的 Edge headless 管线生成 PDF，
/// 前端用 WebView2 窗口加载该 PDF（Chromium 内置 PDF 查看器，样式/边距完全保真），
/// 通过 PDF 查看器自带打印按钮唤起系统打印对话框。
export async function printDocumentWithTauri(html, openMessageModal) {
  try {
    const { invoke, convertFileSrc } = await import("@tauri-apps/api/core");
    const pdfPath = await invoke("print_document_pdf", { html });
    const { WebviewWindow } = await import("@tauri-apps/api/webviewWindow");
    const existing = await WebviewWindow.getByLabel("print-preview");
    if (existing) {
      await existing.destroy();
    }
    new WebviewWindow("print-preview", {
      url: convertFileSrc(pdfPath),
      title: "打印预览",
      width: 900,
      height: 1080,
      minWidth: 480,
      minHeight: 400,
      center: true,
    });
  } catch (error) {
    console.error("Print error:", error);
    await openMessageModal({ title: "打印失败", message: "无法打开打印预览：\n" + (error.message || error) });
  }
}
