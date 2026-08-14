import { escapeHtml } from "../core/html-utils.mjs";
import { normalizeImageScale } from "../core/image-size.mjs";
import { generateText } from "../core/ai-service.mjs";

function wand2Icon() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/></svg>`;
}

export function hideTableBubbleToolbar() {
  const bubble = document.querySelector("[data-table-bubble]");
  bubble?.classList.remove("is-visible");
}

export function showTableBubbleToolbar() {
  const bubble = document.querySelector("[data-table-bubble]");
  const editorElement = document.querySelector("#tiptapEditor");
  if (bubble && editorElement) {
    const contentElement = editorElement.querySelector(".ProseMirror");
    if (contentElement) {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const cell = range.commonAncestorContainer?.closest?.("td, th");
        if (cell) {
          bubble.classList.add("is-visible");
          return;
        }
      }
    }
  }
  bubble?.classList.remove("is-visible");
}

export function openTableInsertModal() {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "text-modal";
    overlay.innerHTML = `
      <div class="text-modal__dialog table-insert-modal" role="dialog" aria-modal="true" aria-label="插入表格">
        <header class="text-modal__header"><strong>插入表格</strong><button class="icon-button" data-modal-action="cancel" title="取消" aria-label="取消">&times;</button></header>
        <section class="table-insert-modal__body">
          <label><span>行数</span><input data-table-rows type="number" min="1" max="30" step="1" value="3" /></label>
          <label><span>列数</span><input data-table-cols type="number" min="1" max="20" step="1" value="3" /></label>
          <label class="table-insert-modal__checkbox"><input data-table-header type="checkbox" checked /><span>包含表头</span></label>
        </section>
        <footer class="text-modal__footer"><button data-modal-action="cancel">取消</button><button class="primary" data-modal-action="apply">确定</button></footer>
      </div>`;
    const rowsInput = overlay.querySelector("[data-table-rows]");
    const colsInput = overlay.querySelector("[data-table-cols]");
    const headerInput = overlay.querySelector("[data-table-header]");
    const close = (result) => { overlay.remove(); showTableBubbleToolbar(); resolve(result); };
    const apply = () => close({
      rows: clampInteger(rowsInput.value, 1, 30, 3),
      cols: clampInteger(colsInput.value, 1, 20, 3),
      withHeaderRow: headerInput.checked,
    });
    overlay.addEventListener("click", (event) => {
      if (event.target.dataset.modalAction === "cancel") close(null);
      if (event.target.dataset.modalAction === "apply") apply();
    });
    overlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { event.preventDefault(); close(null); }
      if (event.key === "Enter") { event.preventDefault(); apply(); }
    });
    hideTableBubbleToolbar();
    document.body.appendChild(overlay);
    rowsInput.focus();
    rowsInput.select();
  });
}

function clampInteger(value, min, max, fallback) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

export function openImageSizeModal(value) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "text-modal";
    overlay.innerHTML = `
      <div class="text-modal__dialog image-size-modal" role="dialog" aria-modal="true" aria-label="图片大小">
        <header class="text-modal__header"><strong>图片大小</strong><button class="icon-button" data-modal-action="cancel" title="取消" aria-label="取消">&times;</button></header>
        <section class="image-size-modal__body">
          <label><span>原图百分比</span><input data-image-scale type="number" min="10" max="300" step="5" placeholder="自动" value="${escapeHtml(value)}" /></label>
        </section>
        <footer class="text-modal__footer"><span>100=原图，留空=自动</span><button data-modal-action="cancel">取消</button><button class="primary" data-modal-action="apply">确定</button></footer>
      </div>`;
    const input = overlay.querySelector("[data-image-scale]");
    const close = (result) => { overlay.remove(); showTableBubbleToolbar(); resolve(result); };
    overlay.addEventListener("click", (event) => {
      if (event.target.dataset.modalAction === "cancel") close(undefined);
      if (event.target.dataset.modalAction === "apply") close(normalizeImageScale(input.value));
    });
    overlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { event.preventDefault(); close(undefined); }
      if (event.key === "Enter") { event.preventDefault(); close(normalizeImageScale(input.value)); }
    });
    hideTableBubbleToolbar();
    document.body.appendChild(overlay);
    input.focus();
    input.select();
  });
}

export function openTextInputModal({ title, label, value = "", placeholder = "" }) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "text-modal";
    overlay.innerHTML = `
      <div class="text-modal__dialog text-input-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <header class="text-modal__header"><strong>${escapeHtml(title)}</strong><button class="icon-button" data-modal-action="cancel" title="取消" aria-label="取消">&times;</button></header>
        <section class="text-input-modal__body"><label><span>${escapeHtml(label)}</span><input data-text-input value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}" /></label></section>
        <footer class="text-modal__footer"><button data-modal-action="cancel">取消</button><button class="primary" data-modal-action="apply">确定</button></footer>
      </div>`;
    const input = overlay.querySelector("[data-text-input]");
    const close = (result) => { overlay.remove(); showTableBubbleToolbar(); resolve(result); };
    overlay.addEventListener("click", (event) => {
      if (event.target.dataset.modalAction === "cancel") close(null);
      if (event.target.dataset.modalAction === "apply") close(input.value);
    });
    overlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { event.preventDefault(); close(null); }
      if (event.key === "Enter") { event.preventDefault(); close(input.value); }
    });
    hideTableBubbleToolbar();
    document.body.appendChild(overlay);
    input.focus();
    input.select();
  });
}

export function openTextEditorModal({ title, value, rows = 8, monospace = true, onAiGenerate, onAiRepair, scale }) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "text-modal";
    const hasScale = scale !== undefined;
    overlay.innerHTML = `
      <div class="text-modal__dialog ${hasScale ? "text-modal__dialog--with-field" : ""}" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <header class="text-modal__header">
          <strong>${escapeHtml(title)}</strong>
          ${onAiGenerate ? `<button class="icon-button ai-magic-button" data-modal-action="ai" title="AI助手" aria-label="AI助手">${wand2Icon()}</button>` : ""}
          <button class="icon-button" data-modal-action="cancel" title="取消" aria-label="取消">&times;</button>
        </header>
        ${hasScale ? `<label class="text-modal__field text-modal__field--inline"><span>显示比例</span><select data-text-editor-scale>${buildTextEditorScaleOptions(scale)}</select></label>` : ""}
        <textarea class="${monospace ? "is-monospace" : ""}" rows="${rows}" spellcheck="false"></textarea>
        <div class="text-modal__status" data-text-editor-status></div>
        <footer class="text-modal__footer"><span>按 Ctrl+Enter 确定</span>${onAiRepair ? `<button type="button" class="text-modal__repair-button" data-modal-action="repair-current-ai" disabled>AI修复</button>` : ""}<button data-modal-action="cancel">取消</button><button class="primary" data-modal-action="apply">确定</button></footer>
      </div>`;
    const textarea = overlay.querySelector("textarea");
    const status = overlay.querySelector("[data-text-editor-status]");
    const scaleSelect = overlay.querySelector("[data-text-editor-scale]");
    const repairCurrentButton = overlay.querySelector("[data-modal-action='repair-current-ai']");
    if (scaleSelect) {
      scaleSelect.value = String(normalizeModalScale(scale));
    }
    const close = (result) => { overlay.remove(); showTableBubbleToolbar(); resolve(result); };
    overlay.addEventListener("click", (event) => {
      const targetButton = event.target.closest("[data-modal-action]");
      const action = targetButton?.dataset.modalAction;
      
      if (action === "cancel") close(null);
      if (action === "apply") close(getTextEditorResult(textarea, scaleSelect));
      if (action === "repair-current-ai" && onAiRepair && textarea.value.trim()) {
        runAiGeneration((onChunk, onStart) => onAiRepair(textarea.value, onChunk, onStart, {
          risk: getTextEditorStatusText(status),
        }));
      }
      if (action === "ai" && onAiGenerate) {
        runAiGeneration(onAiGenerate);
      }
    });

    function runAiGeneration(generate) {
        const originalValue = textarea.value;
        let generationStarted = false;
        let hasReceivedAiChunk = false;
        renderTextEditorStatus(status);
        Promise.resolve(generate((chunk) => {
          if (!hasReceivedAiChunk) {
            textarea.value = chunk;
            hasReceivedAiChunk = true;
          } else {
            textarea.value += chunk;
          }
          updateTextEditorRepairButton(textarea, repairCurrentButton);
          textarea.focus();
          textarea.setSelectionRange(textarea.value.length, textarea.value.length);
        }, (message) => {
          generationStarted = true;
          textarea.value = message;
          updateTextEditorRepairButton(textarea, repairCurrentButton);
          textarea.focus();
          textarea.setSelectionRange(textarea.value.length, textarea.value.length);
        })).then((result) => {
          if (typeof result === "string") {
            textarea.value = result;
            updateTextEditorRepairButton(textarea, repairCurrentButton);
            textarea.focus();
            textarea.setSelectionRange(textarea.value.length, textarea.value.length);
            renderTextEditorStatus(status);
          } else if (result?.error) {
            textarea.value = originalValue;
            updateTextEditorRepairButton(textarea, repairCurrentButton);
            renderTextEditorStatus(status, result);
            textarea.focus();
          } else if (result?.warning) {
            textarea.value = result.source || "";
            updateTextEditorRepairButton(textarea, repairCurrentButton);
            renderTextEditorStatus(status, result);
            textarea.focus();
            textarea.setSelectionRange(textarea.value.length, textarea.value.length);
          } else if (result === null && generationStarted) {
            textarea.value = originalValue;
            updateTextEditorRepairButton(textarea, repairCurrentButton);
          }
        }).catch((error) => {
          console.error("AI generation failed:", error);
          if (generationStarted) {
            textarea.value = originalValue;
            updateTextEditorRepairButton(textarea, repairCurrentButton);
          }
        });
    }

    textarea.addEventListener("input", () => updateTextEditorRepairButton(textarea, repairCurrentButton));
    overlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { event.preventDefault(); close(null); }
      if (event.key === "Enter" && event.ctrlKey) { event.preventDefault(); close(getTextEditorResult(textarea, scaleSelect)); }
    });
    hideTableBubbleToolbar();
    document.body.appendChild(overlay);
    textarea.value = value;
    updateTextEditorRepairButton(textarea, repairCurrentButton);
    textarea.focus();
    textarea.setSelectionRange(0, textarea.value.length);
  });
}

function updateTextEditorRepairButton(textarea, button) {
  if (!button) return;
  button.disabled = !textarea.value.trim();
}

function renderTextEditorStatus(status, result) {
  if (!status) return;
  if (!result?.error && !result?.warning && !result?.statusItems?.length) {
    status.innerHTML = "";
    return;
  }
  const items = Array.isArray(result.statusItems) && result.statusItems.length
    ? result.statusItems
    : [result.warning || result.error];
  status.innerHTML = `<ol>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol>`;
}

function getTextEditorStatusText(status) {
  return status?.textContent?.trim() || "";
}

function getTextEditorResult(textarea, scaleSelect) {
  return scaleSelect ? { code: textarea.value, scale: normalizeModalScale(scaleSelect.value) } : textarea.value;
}

function normalizeModalScale(scale) {
  const value = Number.parseInt(scale, 10);
  return Number.isFinite(value) ? Math.min(250, Math.max(10, value)) : 100;
}

function buildTextEditorScaleOptions(scale) {
  const normalized = normalizeModalScale(scale);
  const values = [25, 50, 75, 100, 125, 150];
  if (!values.includes(normalized)) {
    values.push(normalized);
    values.sort((left, right) => left - right);
  }
  return values.map((value) => `<option value="${value}">${value}%</option>`).join("");
}

const DIAGRAM_ICONS = {
  flowchart: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="2" width="12" height="8" rx="1"/><rect x="34" y="2" width="12" height="8" rx="1"/><rect x="18" y="26" width="12" height="8" rx="1"/><path d="M14 6 L34 6"/><path d="M24 10 L24 26"/></svg>`,
  sequence: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="2" width="12" height="6" rx="1"/><rect x="34" y="2" width="12" height="6" rx="1"/><rect x="18" y="2" width="12" height="6" rx="1"/><path d="M8 8 L8 34" stroke-dasharray="2 2"/><path d="M24 8 L24 34" stroke-dasharray="2 2"/><path d="M40 8 L40 34" stroke-dasharray="2 2"/><path d="M8 14 L24 14" marker-end="url(#seq-arrow)"/><path d="M24 22 L40 22" marker-end="url(#seq-arrow)"/><path d="M40 30 L24 30" marker-end="url(#seq-arrow)"/><defs><marker id="seq-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="currentColor"/></marker></defs></svg>`,
  gantt: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 2 L46 2 M2 2 L2 34"/><rect x="4" y="6" width="20" height="4" fill="currentColor" opacity="0.3" stroke="none"/><rect x="10" y="12" width="28" height="4" fill="currentColor" opacity="0.3" stroke="none"/><rect x="6" y="18" width="18" height="4" fill="currentColor" opacity="0.3" stroke="none"/><rect x="16" y="24" width="24" height="4" fill="currentColor" opacity="0.3" stroke="none"/></svg>`,
  journey: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="6" cy="18" r="3"/><circle cx="18" cy="8" r="3"/><circle cx="30" cy="28" r="3"/><circle cx="42" cy="14" r="3"/><path d="M9 18 L15 10" marker-end="url(#j-arrow)"/><path d="M21 8 L27 26" marker-end="url(#j-arrow)"/><path d="M33 28 L39 16" marker-end="url(#j-arrow)"/><defs><marker id="j-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="currentColor"/></marker></defs></svg>`,
  state: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="8" cy="18" r="5"/><rect x="20" y="13" width="10" height="10" rx="5"/><circle cx="40" cy="18" r="5"/><path d="M13 18 L20 18" marker-end="url(#s-arrow)"/><path d="M30 18 L35 18" marker-end="url(#s-arrow)"/><defs><marker id="s-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="currentColor"/></marker></defs></svg>`,
  er: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="13" width="12" height="10" rx="1"/><rect x="34" y="13" width="12" height="10" rx="1"/><polygon points="24,8 30,18 24,28 18,18"/><path d="M14 18 L18 18"/><path d="M30 18 L34 18"/></svg>`,
  class: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="14" y="4" width="20" height="28"/><path d="M14 12 L34 12"/><path d="M14 20 L34 20"/><path d="M18 8 L30 8"/><path d="M18 16 L30 16"/><path d="M18 24 L30 24"/></svg>`,
  git: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="8" cy="18" r="3" fill="currentColor"/><circle cx="24" cy="10" r="3"/><circle cx="24" cy="26" r="3"/><circle cx="40" cy="18" r="3" fill="currentColor"/><path d="M8 18 Q16 18 24 10"/><path d="M24 10 L40 18"/><path d="M24 26 L40 18"/></svg>`,
  pie: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="24" cy="18" r="12"/><path d="M24 18 L24 6" stroke-width="1.5"/><path d="M24 18 L35 24" stroke-width="1.5"/><path d="M24 18 L13 24" stroke-width="1.5"/><path d="M24 6 A12 12 0 0 1 35 24" fill="currentColor" opacity="0.3" stroke="none"/></svg>`,
  mindmap: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="24" cy="18" r="4" fill="currentColor"/><circle cx="6" cy="8" r="3"/><circle cx="6" cy="28" r="3"/><circle cx="42" cy="8" r="3"/><circle cx="42" cy="28" r="3"/><path d="M20 18 L9 8"/><path d="M20 18 L9 28"/><path d="M28 18 L39 8"/><path d="M28 18 L39 28"/></svg>`,
  requirement: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="6" width="14" height="24" rx="7"/><rect x="32" y="6" width="14" height="24" rx="7"/><path d="M8 18 L8 14"/><path d="M16 18 L32 18" marker-end="url(#r-arrow)"/><path d="M40 18 L40 22" marker-end="url(#r-arrow)"/><defs><marker id="r-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="currentColor"/></marker></defs></svg>`,
  c4: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="2" width="44" height="32" rx="2"/><rect x="6" y="6" width="20" height="12" rx="1"/><rect x="30" y="6" width="12" height="12" rx="1"/><rect x="6" y="22" width="14" height="8" rx="1"/><rect x="24" y="22" width="18" height="8" rx="1"/></svg>`,
  kanban: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="2" width="44" height="32" rx="2"/><path d="M17 2 L17 34"/><path d="M31 2 L31 34"/><rect x="5" y="6" width="9" height="6" rx="1" fill="currentColor" opacity="0.3" stroke="none"/><rect x="5" y="14" width="9" height="6" rx="1" fill="currentColor" opacity="0.3" stroke="none"/><rect x="20" y="6" width="9" height="6" rx="1" fill="currentColor" opacity="0.3" stroke="none"/><rect x="20" y="14" width="9" height="6" rx="1" fill="currentColor" opacity="0.3" stroke="none"/><rect x="34" y="6" width="9" height="6" rx="1" fill="currentColor" opacity="0.3" stroke="none"/></svg>`,
  timeline: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 18 L44 18" marker-end="url(#t-arrow)"/><circle cx="10" cy="18" r="3" fill="currentColor"/><circle cx="22" cy="18" r="3" fill="currentColor"/><circle cx="34" cy="18" r="3" fill="currentColor"/><rect x="6" y="4" width="8" height="8" rx="1"/><rect x="18" y="24" width="8" height="8" rx="1"/><rect x="30" y="4" width="8" height="8" rx="1"/><defs><marker id="t-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="currentColor"/></marker></defs></svg>`,
  architecture: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2" y="4" width="44" height="8" rx="1"/><rect x="2" y="16" width="20" height="8" rx="1"/><rect x="26" y="16" width="20" height="8" rx="1"/><rect x="2" y="28" width="44" height="6" rx="1"/><path d="M12 12 L12 16"/><path d="M36 12 L36 16"/><path d="M22 24 L22 28"/><path d="M26 24 L26 28"/></svg>`,
  xy: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 4 L6 30 L44 30"/><path d="M6 26 L14 20 L22 22 L30 14 L38 10" stroke-width="2"/><rect x="14" y="22" width="3" height="8" fill="currentColor" opacity="0.5" stroke="none"/><rect x="22" y="20" width="3" height="10" fill="currentColor" opacity="0.5" stroke="none"/><rect x="30" y="14" width="3" height="16" fill="currentColor" opacity="0.5" stroke="none"/></svg>`,
  network: `<svg viewBox="0 0 48 36" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="24" cy="18" r="3" fill="currentColor"/><circle cx="8" cy="8" r="3"/><circle cx="40" cy="8" r="3"/><circle cx="8" cy="28" r="3"/><circle cx="40" cy="28" r="3"/><circle cx="24" cy="4" r="2"/><circle cx="24" cy="32" r="2"/><path d="M11 8 L21 16"/><path d="M27 16 L37 8"/><path d="M11 28 L21 20"/><path d="M27 20 L37 28"/><path d="M24 7 L24 15"/><path d="M24 21 L24 30"/></svg>`,
};

const DIAGRAM_TYPES = [
  { id: "flowchart", label: "流程图", type: "flowchart" },
  { id: "sequence", label: "时序图", type: "sequenceDiagram" },
  { id: "gantt", label: "甘特图", type: "gantt" },
  { id: "journey", label: "用户旅程图", type: "journey" },
  { id: "state", label: "状态图", type: "stateDiagram-v2" },
  { id: "er", label: "ER实体关系图", type: "erDiagram" },
  { id: "class", label: "UML类图", type: "classDiagram" },
  { id: "git", label: "Git分支图", type: "gitGraph" },
  { id: "pie", label: "饼图", type: "pie" },
  { id: "mindmap", label: "思维导图", type: "mindmap" },
  { id: "requirement", label: "需求图", type: "requirementDiagram" },
  { id: "c4", label: "C4架构图", type: "C4Model" },
  { id: "kanban", label: "看板图", type: "kanban" },
  { id: "timeline", label: "时间线图", type: "timeline" },
  { id: "architecture", label: "架构图", type: "architecture" },
  { id: "xy", label: "XY数据图表", type: "xyChart" },
  { id: "network", label: "力导向网络图", type: "networkGraph" },
  { id: null, label: "", type: null },
];

function createDiagramGrid() {
  return DIAGRAM_TYPES.map((item) => {
    if (!item.id) {
      return `<div class="mermaid-ai-modal__grid-item mermaid-ai-modal__grid-item--disabled"></div>`;
    }
    const icon = DIAGRAM_ICONS[item.id] || "";
    return `<button type="button" class="mermaid-ai-modal__grid-item" data-diagram-type="${item.id}" data-diagram-syntax="${item.type}" aria-label="${item.label}">
      <span class="mermaid-ai-modal__grid-item-icon">${icon}</span>
      <span class="mermaid-ai-modal__grid-item-label">${item.label}</span>
    </button>`;
  }).join("");
}

export function openMermaidAiModal({ onChunk, onStart }) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "text-modal";
    overlay.innerHTML = `
      <div class="text-modal__dialog mermaid-ai-modal" role="dialog" aria-modal="true" aria-label="AI生成Mermaid图表">
        <header class="text-modal__header"><strong>AI生成Mermaid图表</strong><button class="icon-button" data-modal-action="cancel" title="取消" aria-label="取消">&times;</button></header>
        <section class="mermaid-ai-modal__body">
          <div class="mermaid-ai-modal__grid-section">
            <span class="mermaid-ai-modal__grid-title">选择图表类型</span>
            <div class="mermaid-ai-modal__grid">${createDiagramGrid()}</div>
          </div>
          <div class="mermaid-ai-modal__input-section">
            <label><span>图表描述</span><textarea rows="6" data-mermaid-ai-input placeholder="请输入图表描述，例如：TCP/IP的交互过程"></textarea></label>
          </div>
        </section>
        <footer class="text-modal__footer"><button data-modal-action="cancel">取消</button><button class="primary" data-modal-action="apply">生成</button></footer>
      </div>`;

    const input = overlay.querySelector("[data-mermaid-ai-input]");
    const applyButton = overlay.querySelector("[data-modal-action='apply']");
    const gridItems = overlay.querySelectorAll("[data-diagram-type]");
    let selectedType = null;
    let selectedSyntax = null;

    const close = () => { overlay.remove(); showTableBubbleToolbar(); };

    gridItems.forEach((item) => {
      item.addEventListener("click", () => {
        gridItems.forEach((i) => i.classList.remove("is-selected"));
        item.classList.add("is-selected");
        selectedType = item.dataset.diagramType;
        selectedSyntax = item.dataset.diagramSyntax;
      });
    });

    overlay.addEventListener("click", (event) => {
      if (event.target.dataset.modalAction === "cancel") { close(); resolve(null); }
      if (event.target.dataset.modalAction === "apply") {
        handleApply();
      }
    });

    overlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { event.preventDefault(); close(); resolve(null); }
      if (event.key === "Enter" && event.ctrlKey) { event.preventDefault(); handleApply(); }
    });

    async function handleApply() {
      const description = input.value.trim();
      if (!description) return;
      if (!selectedType) {
        return;
      }

      applyButton.disabled = true;
      onStart?.("AI 正在生成 Mermaid 代码...");
      close();

      try {
        const diagramTypeMap = {
          flowchart: { name: "流程图", syntax: "flowchart" },
          sequence: { name: "时序图", syntax: "sequenceDiagram" },
          gantt: { name: "甘特图", syntax: "gantt" },
          journey: { name: "用户旅程图", syntax: "journey" },
          state: { name: "状态图", syntax: "stateDiagram-v2" },
          er: { name: "ER实体关系图", syntax: "erDiagram" },
          class: { name: "UML类图", syntax: "classDiagram" },
          git: { name: "Git分支图", syntax: "gitGraph" },
          pie: { name: "饼图", syntax: "pie" },
          mindmap: { name: "思维导图", syntax: "mindmap" },
          requirement: { name: "需求图", syntax: "requirementDiagram" },
          c4: { name: "C4架构图", syntax: "C4Model" },
          kanban: { name: "看板图", syntax: "kanban" },
          timeline: { name: "时间线图", syntax: "timeline" },
          architecture: { name: "架构图", syntax: "architecture-beta" },
          xy: { name: "XY数据图表", syntax: "xyChart" },
          network: { name: "力导向网络图", syntax: "networkGraph" },
        };

        const diagramInfo = diagramTypeMap[selectedType];
        resolve(await generateValidatedMermaid({ description, diagramInfo, onChunk, onStart }));
      } catch (error) {
        console.error("AI生成失败:", error);
        resolve({ error: error?.message || "AI 生成 Mermaid 失败。" });
      }
    }

    hideTableBubbleToolbar();
    document.body.appendChild(overlay);
    input.focus();
  });
}

async function generateValidatedMermaid({ description, diagramInfo, onChunk, onStart }) {
  const firstText = await requestMermaidText(buildMermaidAiPrompt(description, diagramInfo), onChunk);
  const firstResult = await prepareMermaidAiResult(firstText, diagramInfo.syntax);
  if (typeof firstResult === "string") {
    return firstResult;
  }

  return {
    warning: firstResult.error,
    source: firstText,
    statusItems: [
      "已生成 Mermaid 代码。",
      `检测风险：${firstResult.error}`,
      "可点击确定保留代码；如需修复，请使用底部 AI修复。",
    ],
    action: { label: "AI修复" },
    repair: async (repairChunk, repairStart) => {
      repairStart?.("AI 正在修复 Mermaid 代码...");
      const repairText = await requestMermaidText(buildMermaidRepairPrompt({
        description,
        diagramInfo,
        source: extractMermaidFromAiText(firstText),
        error: firstResult.error,
      }), repairChunk);
      const repairResult = await prepareMermaidAiResult(repairText, diagramInfo.syntax);
      if (typeof repairResult === "string") {
        return repairResult;
      }
      return {
        warning: repairResult.error,
        source: repairText,
        statusItems: [
          "已尝试修复 Mermaid 代码。",
          `检测风险仍存在：${repairResult.error}`,
          "可点击确定保留代码，编辑界面会显示渲染错误提示。",
        ],
      };
    },
  };
}

export async function repairExistingMermaidCode(source, onChunk, onStart, context = {}) {
  const code = extractMermaidFromAiText(source);
  if (!code) {
    return { error: "没有可修复的 Mermaid 代码。" };
  }
  const currentSyntax = code.split(/\r?\n/).find((line) => line.trim() && !line.trim().startsWith("%%"))?.trim().split(/\s+/)[0] || "Mermaid";
  const repairReason = context?.risk || "当前的 Mermaid 代码无法显示出来，请帮忙修改并返回更正后的代码。";
  onStart?.("AI 正在修复 Mermaid 代码...");
  const repairText = await requestMermaidText(buildMermaidRepairPrompt({
    description: "用户手写或已插入的 Mermaid 代码",
    diagramInfo: { name: "当前图表", syntax: currentSyntax },
    source: code,
    error: repairReason,
    requireFirstLine: true,
  }), onChunk);
  const repairResult = await prepareMermaidAiResult(repairText, currentSyntax);
  if (typeof repairResult === "string") {
    return repairResult;
  }
  return {
    warning: repairResult.error,
    source: repairText,
    statusItems: [
      "已尝试修复 Mermaid 代码。",
      `检测风险仍存在：${repairResult.error}`,
      "可点击确定保留代码，编辑界面会显示渲染错误提示。",
    ],
  };
}

async function requestMermaidText(prompt, onChunk) {
  let streamedText = "";
  const text = await generateText(prompt, (chunk) => {
    streamedText += chunk;
    onChunk?.(chunk);
  }, {
    systemPrompt: "You are a Mermaid code generator. Return only raw Mermaid source. Never include Markdown fences, JSON, explanations, or text before or after the diagram source.",
    maxTokens: 40960,
    temperature: 0,
    timeoutSeconds: 180,
  });
  return text || streamedText;
}

function buildMermaidAiPrompt(description, diagramInfo) {
  return `你是一个专业的Mermaid图表生成助手。请根据以下描述生成标准的Mermaid${diagramInfo.name}代码。

描述：${description}

要求：
1. 必须使用${diagramInfo.syntax}语法
2. 输出完整的Mermaid代码，不包含任何解释文字或markdown代码块标记
3. 使用清晰的节点命名和连线
4. 添加适当的注释说明关键步骤
5. 确保代码可以直接复制粘贴到Mermaid编辑器中运行
6. 节点ID必须只使用英文字母、数字和下划线，例如 stage_1，不要把中文、空格、标点写进ID
7. 流程图节点的标签文本必须写成 id["中文标签"]，不要在 [] 标签内部再写 []；需要括号时用中文全角括号或普通文字
8. 连线只使用当前图表类型支持的标准箭头，避免混用全角箭头、数学符号或非Mermaid操作符

Return only raw Mermaid source. Do not output JSON. Do not include Markdown fences.

示例格式：
${diagramInfo.syntax}
  %% 注释说明
  stage_1["中文标签"] --> stage_2["下一步"]`;
}

function buildMermaidRepairPrompt({ description, diagramInfo, source, error, requireFirstLine = true }) {
  return `下面的Mermaid代码未通过解析。请只修复语法，保留原意、层级和节点关系。

图表类型：${diagramInfo.name}
${requireFirstLine ? `必须使用语法：${diagramInfo.syntax}` : `优先保留或自动识别现有图表语法；当前第一行近似为：${diagramInfo.syntax}`}
原始描述：${description}
解析错误：${error || "Mermaid解析失败"}

错误代码：
${source || "(空)"}

修复要求：
1. 只输出修复后的Mermaid源码，不要解释，不要Markdown代码块
2. ${requireFirstLine ? `第一行必须以${diagramInfo.syntax}开头` : "第一行必须是合法 Mermaid 图表类型声明"}
3. 节点ID必须只使用英文字母、数字和下划线
4. 标签文本必须写成 id["中文标签"]，不要在 [] 标签内部再写 []
5. 不要使用Mermaid不支持的箭头、全角符号或HTML标签`;
}

export function openSvgAiModal({ onChunk, onStart }) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "text-modal";
    overlay.innerHTML = `
      <div class="text-modal__dialog text-input-modal" role="dialog" aria-modal="true" aria-label="AI生成SVG">
        <header class="text-modal__header"><strong>AI生成SVG</strong><button class="icon-button" data-modal-action="cancel" title="取消" aria-label="取消">&times;</button></header>
        <section class="text-input-modal__body">
          <label><span>SVG描述</span><textarea rows="6" data-svg-ai-input placeholder="描述需要生成的SVG图形"></textarea></label>
        </section>
        <footer class="text-modal__footer"><button data-modal-action="cancel">取消</button><button class="primary" data-modal-action="apply">生成</button></footer>
      </div>`;

    const input = overlay.querySelector("[data-svg-ai-input]");
    const applyButton = overlay.querySelector("[data-modal-action='apply']");
    const close = () => { overlay.remove(); showTableBubbleToolbar(); };

    overlay.addEventListener("click", (event) => {
      if (event.target.dataset.modalAction === "cancel") { close(); resolve(null); }
      if (event.target.dataset.modalAction === "apply") {
        handleApply();
      }
    });

    overlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { event.preventDefault(); close(); resolve(null); }
      if (event.key === "Enter" && event.ctrlKey) { event.preventDefault(); handleApply(); }
    });

    async function handleApply() {
      const description = input.value.trim();
      if (!description) return;
      applyButton.disabled = true;
      onStart?.("AI 正在生成 SVG 代码...");
      close();

      try {
        resolve(await generateValidatedSvg({ description, onChunk, onStart }));
      } catch (error) {
        console.error("AI SVG generation failed:", error);
        resolve({ error: error?.message || "AI 生成 SVG 失败。" });
      }
    }

    hideTableBubbleToolbar();
    document.body.appendChild(overlay);
    input.focus();
  });
}

async function generateValidatedSvg({ description, onChunk, onStart }) {
  const firstText = await requestSvgText(buildSvgAiPrompt(description), onChunk);
  const firstResult = prepareSvgAiResult(firstText);
  if (typeof firstResult === "string") {
    return firstResult;
  }

  return {
    warning: firstResult.error,
    source: firstText,
    statusItems: [
      "已生成 SVG 代码。",
      `检测风险：${firstResult.error}`,
      "可点击确定保留代码；如需修复，请使用底部 AI修复。",
    ],
    action: { label: "AI修复" },
    repair: async (repairChunk, repairStart) => {
      repairStart?.("AI 正在修复 SVG 代码...");
      const repairText = await requestSvgText(buildSvgRepairPrompt({
        description,
        source: extractSvgFromAiText(firstText) || firstText,
        error: firstResult.error,
      }), repairChunk);
      const repairResult = prepareSvgAiResult(repairText);
      if (typeof repairResult === "string") {
        return repairResult;
      }
      return {
        warning: repairResult.error,
        source: repairText,
        statusItems: [
          "已尝试修复 SVG 代码。",
          `检测风险仍存在：${repairResult.error}`,
          "可点击确定保留代码，编辑界面会显示渲染错误提示。",
        ],
      };
    },
  };
}

export async function repairExistingSvgCode(source, onChunk, onStart, context = {}) {
  const code = extractSvgFromAiText(source) || String(source || "").trim();
  if (!code) {
    return { error: "没有可修复的 SVG 代码。" };
  }
  const repairReason = context?.risk || "当前的 SVG 代码无法显示出来，请帮忙修改并返回更正后的代码。";
  onStart?.("AI 正在修复 SVG 代码...");
  const repairText = await requestSvgText(buildSvgRepairPrompt({
    description: "用户手写或已插入的 SVG 代码",
    source: code,
    error: repairReason,
  }), onChunk);
  const repairResult = prepareSvgAiResult(repairText);
  if (typeof repairResult === "string") {
    return repairResult;
  }
  return {
    warning: repairResult.error,
    source: repairText,
    statusItems: [
      "已尝试修复 SVG 代码。",
      `检测风险仍存在：${repairResult.error}`,
      "可点击确定保留代码，编辑界面会显示渲染错误提示。",
    ],
  };
}

async function requestSvgText(prompt, onChunk) {
  let streamedText = "";
  const text = await generateText(prompt, (chunk) => {
    streamedText += chunk;
    onChunk?.(chunk);
  }, {
    systemPrompt: "You are a code generator. Always return only valid SVG code. Never include explanations, markdown fences, or natural language. If you cannot generate SVG, return nothing.",
    maxTokens: 40960,
    temperature: 0,
    timeoutSeconds: 180,
  });
  return text || streamedText;
}

export function extractMermaidFromAiText(text) {
  let value = String(text || "").trim();
  for (let i = 0; i < 3; i += 1) {
    const fenced = value.match(/^(`{3,})(?:mermaid)?\s*\n?([\s\S]*?)\n?\1\s*$/i)?.[2];
    if (fenced === undefined) {
      break;
    }
    value = fenced.trim();
  }
  return value
    .replace(/^`{3,}(?:mermaid)?\s*/i, "")
    .replace(/\s*`{3,}\s*$/i, "")
    .trim();
}

export async function prepareMermaidAiResult(text, expectedSyntax) {
  const mermaid = extractMermaidFromAiText(text);
  if (!mermaid) {
    return { error: "AI 没有返回 Mermaid 源码。" };
  }
  const validation = await validateMermaidSource(mermaid, expectedSyntax);
  return validation.error ? validation : mermaid;
}

async function validateMermaidSource(source, expectedSyntax) {
  const code = String(source || "").trim();
  if (!code) {
    return { error: "AI 没有返回 Mermaid 源码。" };
  }
  if (expectedSyntax && !doesMermaidCodeMatchSyntax(code, expectedSyntax)) {
    return { error: `Mermaid 代码应以 ${expectedSyntax} 开头。` };
  }
  try {
    const mermaidModule = await import("mermaid");
    const mermaidApi = mermaidModule.default || mermaidModule;
    await mermaidApi.parse(code);
  } catch (error) {
    return { error: summarizeMermaidParseError(error) };
  }
  return {};
}

function doesMermaidCodeMatchSyntax(code, expectedSyntax) {
  const normalizedCode = String(code || "").trim().toLowerCase();
  const normalizedSyntax = String(expectedSyntax || "").trim().toLowerCase();
  if (!normalizedSyntax || normalizedCode.startsWith(normalizedSyntax)) {
    return true;
  }
  if (normalizedSyntax === "flowchart" && /^graph\b/.test(normalizedCode)) {
    return true;
  }
  return false;
}

function summarizeMermaidParseError(error) {
  const message = String(error?.message || error || "");
  const line = message.match(/line\s+(\d+)/i)?.[1];
  const location = line ? `第 ${line} 行附近` : "生成内容中";
  return `Mermaid 解析失败，请检查${location}的语法。常见原因是节点标签里的 []、中文标点或箭头未按 Mermaid 规则书写。`;
}

export function prepareSvgAiResult(text) {
  const svg = extractSvgFromAiText(text);
  if (!svg) {
    return { error: "AI 没有返回完整的 <svg>...</svg> 源码。" };
  }
  const validation = validateSvgSource(svg);
  return validation.error ? validation : svg;
}

export function extractSvgFromAiText(text) {
  const value = String(text || "").trim();
  const fenced = value.match(/```(?:svg|xml)?\s*([\s\S]*?)```/i)?.[1]?.trim();
  const source = fenced || value;
  return source.match(/<svg\b[\s\S]*<\/svg>/i)?.[0]?.trim() || "";
}

function validateSvgSource(source) {
  const svg = String(source || "").trim();
  if (!/^<svg\b[\s\S]*<\/svg>$/i.test(svg)) {
    return { error: "AI 没有返回完整的 <svg>...</svg> 源码。" };
  }
  if (/<\s*(script|foreignObject|iframe|object|embed|link)\b/i.test(svg)) {
    return { error: "SVG 包含不支持或不安全的标签。" };
  }
  if (/\s+on[a-z]+\s*=/i.test(svg) || /\b(?:href|src)\s*=\s*["']?\s*(?:javascript:|https?:|\/\/)/i.test(svg)) {
    return { error: "SVG 包含不支持或不安全的属性。" };
  }
  if (!/\sviewBox\s*=/i.test(svg)) {
    return { error: "SVG 缺少 viewBox，无法稳定缩放预览。" };
  }
  return {};
}

function buildSvgAiPrompt(description) {
  return `Generate SVG code for "${description}".

请根据描述生成可直接渲染的 SVG 源码。

要求：
1. 根元素必须是一个完整的 <svg>...</svg>
2. 必须包含 viewBox，并使用 width="100%"，不要依赖固定像素宽度
3. 只输出 raw SVG source，不要 Markdown 代码块，不要解释文字
4. 不要使用 script、foreignObject、iframe、object、embed、link
5. 不要使用 onload、onclick 等事件属性
6. 不要使用外链图片、外链字体、javascript:、http:、https: 或 // 资源
7. 中文文字直接写入 <text> 元素，必要时使用 <tspan> 换行

Return only raw SVG source starting with <svg and ending with </svg>. Do NOT wrap in Markdown fences. Do NOT include any text before or after. The SVG must include viewBox and width="100%". Do not use script, foreignObject, external images, or event attributes.`;
}

function buildSvgRepairPrompt({ description, source, error }) {
  return `下面的 SVG 没有通过前端渲染校验。请只修复 SVG 源码，保留原始设计意图。

原始描述：${description}
校验错误：${error || "SVG校验失败"}

错误代码：
${source || "(空)"}

修复要求：
1. 只输出一个完整的 <svg>...</svg>，不要解释，不要 Markdown 代码块
2. 根元素必须包含 viewBox 和 width="100%"
3. 不要使用 script、foreignObject、iframe、object、embed、link
4. 不要使用 onload、onclick 等事件属性
5. 不要使用外链图片、外链字体、javascript:、http:、https: 或 // 资源
6. 用 SVG 原生元素重写不兼容内容`;
}

export function openMessageModal({ title, message, confirmLabel = "确定" }) {
  return openDecisionModal({ title, message, buttons: [{ action: "apply", label: confirmLabel, primary: true }], resolveAction: () => undefined });
}

export function openWaitModal({ title, message }) {
  const overlay = document.createElement("div");
  overlay.className = "text-modal";
  overlay.innerHTML = `
    <div class="text-modal__dialog wait-modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
      <div class="wait-modal__spinner"></div>
      <header class="text-modal__header"><strong>${escapeHtml(title)}</strong></header>
      <section class="message-modal__body">${escapeHtml(message)}</section>
    </div>`;
  hideTableBubbleToolbar();
  document.body.appendChild(overlay);
  return () => { overlay.remove(); showTableBubbleToolbar(); };
}

export function openConfirmModal({ title, message, confirmLabel = "确定", cancelLabel = "取消" }) {
  return openDecisionModal({
    title, message,
    buttons: [{ action: "cancel", label: cancelLabel }, { action: "apply", label: confirmLabel, primary: true }],
    resolveAction: (action) => action === "apply",
    defaultAction: "cancel",
    enterAction: "apply",
  });
}

export function openSaveChangesModal({ title, message, saveLabel = "保存", discardLabel = "不保存", cancelLabel = "取消" }) {
  return openDecisionModal({
    title, message,
    buttons: [{ action: "cancel", label: cancelLabel }, { action: "discard", label: discardLabel }, { action: "save", label: saveLabel, primary: true }],
    resolveAction: (action) => action,
    defaultAction: "cancel",
    focusAction: "save",
  });
}

function openDecisionModal({ title, message, buttons, resolveAction, defaultAction = "apply", enterAction, focusAction }) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "text-modal";
    overlay.innerHTML = `
      <div class="text-modal__dialog message-modal" role="alertdialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <header class="text-modal__header"><strong>${escapeHtml(title)}</strong><button class="icon-button" data-modal-action="${defaultAction}" title="关闭" aria-label="关闭">&times;</button></header>
        <section class="message-modal__body">${escapeHtml(message)}</section>
        <footer class="text-modal__footer">${buttons.map(({ action, label, primary }) => `<button class="${primary ? "primary" : ""}" data-modal-action="${action}">${escapeHtml(label)}</button>`).join("")}</footer>
      </div>`;
    const close = (action) => { overlay.remove(); showTableBubbleToolbar(); resolve(resolveAction(action)); };
    overlay.addEventListener("click", (event) => {
      const action = event.target.dataset.modalAction;
      if (action) close(action);
    });
    overlay.addEventListener("keydown", (event) => {
      const action = event.key === "Escape" ? defaultAction : event.key === "Enter" ? enterAction : null;
      if (action) { event.preventDefault(); close(action); }
    });
    hideTableBubbleToolbar();
    document.body.appendChild(overlay);
    overlay.querySelector(`[data-modal-action='${focusAction || buttons[0].action}']`)?.focus();
  });
}
