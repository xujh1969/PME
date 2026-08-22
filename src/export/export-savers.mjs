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
