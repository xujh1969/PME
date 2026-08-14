import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  extractMermaidFromAiText,
  extractSvgFromAiText,
  prepareMermaidAiResult,
  prepareSvgAiResult,
} from "../src/ui/modals.mjs";

const aiServiceSource = readFileSync(new URL("../src/core/ai-service.mjs", import.meta.url), "utf8");
const modalsSource = readFileSync(new URL("../src/ui/modals.mjs", import.meta.url), "utf8");
const appSource = readFileSync(new URL("../src/app.mjs", import.meta.url), "utf8");
const aiModalSource = readFileSync(new URL("../src/ui/ai-modal.mjs", import.meta.url), "utf8");
const configSource = readFileSync(new URL("../src/core/config.mjs", import.meta.url), "utf8");
const settingsModalSource = readFileSync(new URL("../src/ui/settings-modal.mjs", import.meta.url), "utf8");

test("falls back to parsing non-streaming cloud AI JSON responses", () => {
  assert.equal(aiServiceSource.includes("let rawText = \"\";"), true);
  assert.equal(aiServiceSource.includes("rawText += decoded;"), true);
  assert.equal(aiServiceSource.includes("JSON.parse(rawText)"), true);
  assert.equal(aiServiceSource.includes("extractCloudResponse(parsed, platform, options)"), true);
  assert.equal(aiServiceSource.includes("options.timeoutSeconds || timeout || 30"), true);
  assert.equal(aiServiceSource.includes("options.systemPrompt"), true);
  assert.equal(aiServiceSource.includes('{ role: "system", content: options.systemPrompt }'), true);
  assert.equal(aiServiceSource.includes("function extractCloudStreamLine"), true);
  assert.equal(aiServiceSource.includes("function extractCloudTextFallback"), true);
  assert.equal(aiServiceSource.includes("const tail = decoder.decode();"), true);
  assert.equal(aiServiceSource.includes("return rawText;"), true);
  assert.equal(aiServiceSource.includes('trimmed.startsWith("data:") ? trimmed.slice(5).trim() : trimmed'), true);
  assert.equal(aiServiceSource.includes("includeReasoningContent"), false);
  assert.equal(aiServiceSource.includes("reasoning_content"), false);
  assert.equal(aiServiceSource.includes("if (buffer.trim())"), true);
});

test("AI entry points require a configured provider before rendering assistant controls", () => {
  assert.equal(configSource.includes("export function isAiConfigured("), true);
  assert.equal(configSource.includes("return Boolean(config.ai?.enabled) && isAiConfigured();"), true);

  assert.equal(aiModalSource.includes("import { isAiAvailable, getAiConfig, getAiActions, saveAiActions }"), true);
  assert.equal(aiModalSource.includes("if (!isAiAvailable())"), true);

  assert.equal(appSource.includes("import { initConfig, isAiAvailable }"), true);
  assert.equal(appSource.includes("if (!isAiAvailable())"), true);
  assert.equal(appSource.includes("const canUseAi = isAiAvailable();"), true);
  assert.equal(appSource.includes("onAiGenerate: canUseAi ? (onChunk, onStart) => openMermaidAiModal({ onChunk, onStart }) : null,"), true);
  assert.equal(appSource.includes("onAiGenerate: canUseAi ? (onChunk, onStart) => openSvgAiModal({ onChunk, onStart }) : null,"), true);

  assert.equal(settingsModalSource.includes("const hasAiProviderConfig = isAiConfigured(ai);"), true);
  assert.equal(settingsModalSource.includes("data-ai-enabled ${ai.enabled || !hasAiProviderConfig ? \"checked\" : \"\"} ${hasAiProviderConfig ? \"\" : \"disabled\"}"), true);
  assert.equal(settingsModalSource.includes("enabled: isAiConfigured(draftAiConfig) ? aiEnabledInput.checked : true,"), true);
  assert.equal(settingsModalSource.includes("const refreshAiEnabledInputState = () =>"), true);
});

test("built-in AI actions return only final usable content", () => {
  assert.equal(configSource.includes('label: "转为表格"'), true);
  assert.equal(aiModalSource.includes("function buildDefaultActionPrompt("), true);
  assert.equal(aiModalSource.includes("DEFAULT_FINAL_OUTPUT_INSTRUCTION"), true);
  assert.equal(aiModalSource.includes("不要输出分析、解释、修改说明、前导语、总结、字数统计或代码围栏"), true);
  assert.equal(aiModalSource.includes('customAction?.id.startsWith("custom_")'), true);
  assert.equal(
    aiModalSource.indexOf("buildDefaultActionPrompt(") < aiModalSource.indexOf('customAction?.id.startsWith("custom_")'),
    true,
  );
});

test("SVG AI generation returns completed SVG text to the editor", () => {
  assert.equal(modalsSource.includes("generateValidatedSvg({ description, onChunk, onStart })"), true);
  assert.equal(modalsSource.includes("let streamedText = \"\";"), true);
  assert.equal(modalsSource.includes("streamedText += chunk;"), true);
  assert.equal(modalsSource.includes("timeoutSeconds: 180"), true);
  assert.equal(modalsSource.includes("You are a code generator."), true);
  assert.equal(modalsSource.includes("maxTokens: 40960"), true);
  assert.equal(modalsSource.includes("temperature: 0"), true);
  assert.equal(modalsSource.includes('Generate SVG code for "${description}"'), true);
  assert.equal(modalsSource.includes("Return only raw SVG source starting with <svg and ending with </svg>"), true);
  assert.equal(modalsSource.includes("includeReasoningContent"), false);
  assert.equal(modalsSource.includes("extractSvgFromAiText"), true);
  assert.equal(modalsSource.includes("prepareSvgAiResult(firstText)"), true);
  assert.equal(modalsSource.includes("formatSvgAiError(error)"), false);
  assert.equal(modalsSource.includes("Promise.resolve(generate"), true);
  assert.equal(modalsSource.includes('if (typeof result === "string")'), true);
});

test("SVG AI prompt prevents common invalid and unsafe SVG output", () => {
  assert.equal(modalsSource.includes("根元素必须是一个完整的 <svg>...</svg>"), true);
  assert.equal(modalsSource.includes("必须包含 viewBox"), true);
  assert.equal(modalsSource.includes("不要使用 script、foreignObject、iframe、object、embed、link"), true);
  assert.equal(modalsSource.includes("不要使用 onload、onclick 等事件属性"), true);
});

test("SVG AI warns before running a repair prompt", () => {
  assert.equal(modalsSource.includes("buildSvgRepairPrompt"), true);
  assert.equal(modalsSource.includes('label: "AI修复"'), true);
  assert.equal(modalsSource.includes("warning: firstResult.error"), true);
  assert.equal(modalsSource.includes("source: firstText"), true);
  assert.equal(modalsSource.includes("repair: async"), true);
  assert.equal(modalsSource.includes("prepareSvgAiResult(repairText)"), true);
});

test("validates SVG AI output before replacing editor content", () => {
  assert.equal(
    extractSvgFromAiText("Here is the SVG:\n```svg\n<svg viewBox=\"0 0 10 10\"><circle cx=\"5\" cy=\"5\" r=\"4\" /></svg>\n```"),
    '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" /></svg>',
  );
  assert.deepEqual(
    prepareSvgAiResult("<svg viewBox=\"0 0 10 10\"><script>alert(1)</script></svg>"),
    { error: "SVG 包含不支持或不安全的标签。" },
  );
  assert.deepEqual(
    prepareSvgAiResult("<svg><rect onclick=\"alert(1)\" /></svg>"),
    { error: "SVG 包含不支持或不安全的属性。" },
  );
  assert.deepEqual(
    prepareSvgAiResult("not svg"),
    { error: "AI 没有返回完整的 <svg>...</svg> 源码。" },
  );
});

test("Mermaid AI avoids color directives that are not portable across diagram types", () => {
  const mermaidModalSource = modalsSource.slice(
    modalsSource.indexOf("export function openMermaidAiModal"),
    modalsSource.indexOf("export function openSvgAiModal"),
  );

  assert.equal(mermaidModalSource.includes("classDef"), false);
  assert.equal(mermaidModalSource.includes("style复用配色"), false);
  assert.equal(mermaidModalSource.includes("语义的颜色"), false);
  assert.equal(mermaidModalSource.includes("避免只使用灰白色"), false);
  assert.equal(mermaidModalSource.includes("配色意图"), false);
  assert.equal(mermaidModalSource.includes("maxTokens: 40960"), true);
  assert.equal(mermaidModalSource.includes("timeoutSeconds: 180"), true);
});

test("Mermaid AI prompt prevents common invalid node label syntax", () => {
  const mermaidModalSource = modalsSource.slice(
    modalsSource.indexOf("export function openMermaidAiModal"),
    modalsSource.indexOf("export function openSvgAiModal"),
  );

  assert.equal(mermaidModalSource.includes("节点ID必须只使用英文字母、数字和下划线"), true);
  assert.equal(mermaidModalSource.includes('标签文本必须写成 id["中文标签"]'), true);
  assert.equal(mermaidModalSource.includes("不要在 [] 标签内部再写 []"), true);
});

test("Mermaid AI generation stays raw instead of wrapping code in JSON", () => {
  const mermaidModalSource = modalsSource.slice(
    modalsSource.indexOf("export function openMermaidAiModal"),
    modalsSource.indexOf("export function openSvgAiModal"),
  );

  assert.equal(mermaidModalSource.includes('"suitable": true'), false);
  assert.equal(mermaidModalSource.includes("如果不适合用户选择的图表类型"), false);
  assert.equal(mermaidModalSource.includes("recommendation"), false);
  assert.equal(mermaidModalSource.includes("Return only raw Mermaid source"), true);
});

test("Mermaid AI warns before running a repair prompt", () => {
  const mermaidModalSource = modalsSource.slice(
    modalsSource.indexOf("export function openMermaidAiModal"),
    modalsSource.indexOf("export function openSvgAiModal"),
  );

  assert.equal(mermaidModalSource.includes("generateValidatedMermaid"), true);
  assert.equal(modalsSource.includes("buildMermaidRepairPrompt"), true);
  assert.equal(modalsSource.includes('label: "AI修复"'), true);
  assert.equal(modalsSource.includes("warning: firstResult.error"), true);
  assert.equal(modalsSource.includes("source: firstText"), true);
  assert.equal(modalsSource.includes("repair: async"), true);
});

test("Mermaid validation accepts common flowchart aliases", async () => {
  assert.equal(await prepareMermaidAiResult("graph TD\n  A-->B", "flowchart"), "graph TD\n  A-->B");
});

test("strips Markdown fences from Mermaid AI responses", () => {
  assert.equal(
    extractMermaidFromAiText("```mermaid\nflowchart TD\n  A-->B\n```"),
    "flowchart TD\n  A-->B",
  );
  assert.equal(
    extractMermaidFromAiText("```\nsequenceDiagram\n  A->>B: Hello\n```"),
    "sequenceDiagram\n  A->>B: Hello",
  );
});

test("strips nested Markdown fences from Mermaid AI responses", () => {
  const aiText = [
    "````mermaid",
    "```mermaid",
    "sequenceDiagram",
    "  A->>B: Hello",
    "```",
    "````",
  ].join("\n");

  assert.equal(
    extractMermaidFromAiText(aiText),
    "sequenceDiagram\n  A->>B: Hello",
  );
});

test("cancelling Mermaid AI preserves the existing editor content", () => {
  const textEditorModalSource = modalsSource.slice(
    modalsSource.indexOf("export function openTextEditorModal"),
    modalsSource.indexOf("const DIAGRAM_ICONS"),
  );

  assert.equal(textEditorModalSource.includes('textarea.value = "AI 正在生成中...";'), false);
  assert.equal(textEditorModalSource.includes("let hasReceivedAiChunk = false;"), true);
  assert.equal(textEditorModalSource.includes("if (!hasReceivedAiChunk)"), true);
  assert.equal(textEditorModalSource.includes("const originalValue = textarea.value;"), true);
  assert.equal(textEditorModalSource.includes("onStart?.("), false);
  assert.equal(
    appSource.includes("onAiGenerate: canUseAi ? (onChunk, onStart) => openMermaidAiModal({ onChunk, onStart }) : null,"),
    true,
  );
});

test("confirmed Mermaid generation shows progress and returns cleaned source", () => {
  const mermaidModalSource = modalsSource.slice(
    modalsSource.indexOf("export function openMermaidAiModal"),
    modalsSource.indexOf("export function openSvgAiModal"),
  );

  assert.equal(mermaidModalSource.includes('onStart?.("AI 正在生成 Mermaid 代码...")'), true);
  assert.equal(modalsSource.includes("let streamedText = \"\";"), true);
  assert.equal(modalsSource.includes("prepareMermaidAiResult(firstText, diagramInfo.syntax)"), true);
  assert.equal(modalsSource.includes("async function validateMermaidSource"), true);
  assert.equal(mermaidModalSource.includes("Return only raw Mermaid source"), true);
});

test("Mermaid AI parse errors are summarized for the editor modal", async () => {
  const result = await prepareMermaidAiResult(
    [
      "flowchart TD",
      "A[入口[错误]",
      "B[包含[很多]非法]字符]",
      "A --> B",
    ].join("\n"),
    "flowchart",
  );

  assert.equal(typeof result.error, "string");
  assert.equal(result.error.length <= 120, true);
  assert.equal(result.error.includes("Lexer error"), false);
});

test("AI validation warnings keep generated content editable with feedback", () => {
  const textEditorModalSource = modalsSource.slice(
    modalsSource.indexOf("export function openTextEditorModal"),
    modalsSource.indexOf("function getTextEditorResult"),
  );

  assert.equal(textEditorModalSource.includes("data-text-editor-status"), true);
  assert.equal(textEditorModalSource.includes("renderTextEditorStatus"), true);
  assert.equal(textEditorModalSource.includes('data-modal-action="repair-ai"'), false);
  assert.equal(textEditorModalSource.includes("repairButton"), false);
  assert.equal(textEditorModalSource.includes("result.warning"), true);
  assert.equal(textEditorModalSource.includes("textarea.value = result.source"), true);
  assert.equal(textEditorModalSource.includes("action === \"apply\" && pendingRepair"), false);
});

test("Mermaid and SVG editors expose persistent AI repair for existing code", () => {
  const textEditorModalSource = modalsSource.slice(
    modalsSource.indexOf("export function openTextEditorModal"),
    modalsSource.indexOf("function getTextEditorResult"),
  );
  const mermaidEditorSource = appSource.slice(
    appSource.indexOf("async function editMermaidNode"),
    appSource.indexOf("function updateMermaidDiagram"),
  );
  const svgEditorSource = appSource.slice(
    appSource.indexOf("async function editSvgNode"),
    appSource.indexOf("function updateSvgDiagram"),
  );

  assert.equal(textEditorModalSource.includes("onAiRepair"), true);
  assert.equal(textEditorModalSource.includes('data-modal-action="repair-current-ai"'), true);
  assert.equal(textEditorModalSource.includes("getTextEditorStatusText(status)"), true);
  assert.equal(textEditorModalSource.includes("risk: getTextEditorStatusText(status)"), true);
  assert.equal(textEditorModalSource.includes("updateTextEditorRepairButton"), true);
  assert.equal(textEditorModalSource.includes("textarea.value.trim()"), true);
  assert.equal(mermaidEditorSource.includes("onAiRepair: canUseAi ? repairMermaidCodeWithAi : null"), true);
  assert.equal(svgEditorSource.includes("onAiRepair: canUseAi ? repairSvgCodeWithAi : null"), true);
  assert.equal(modalsSource.includes("repairExistingMermaidCode"), true);
  assert.equal(modalsSource.includes("repairExistingSvgCode"), true);
});

test("persistent Mermaid repair keeps the existing diagram syntax", () => {
  const repairSource = modalsSource.slice(
    modalsSource.indexOf("export async function repairExistingMermaidCode"),
    modalsSource.indexOf("async function requestMermaidText"),
  );

  assert.equal(repairSource.includes("context?.risk"), true);
  assert.equal(repairSource.includes("当前的 Mermaid 代码无法显示出来，请帮忙修改并返回更正后的代码。"), true);
  assert.equal(repairSource.includes("requireFirstLine: true"), true);
  assert.equal(repairSource.includes("prepareMermaidAiResult(repairText, currentSyntax)"), true);
  assert.equal(modalsSource.includes("第一行必须以"), true);
});

test("cancelling SVG AI preserves the existing editor content", () => {
  const svgAiModalSource = modalsSource.slice(
    modalsSource.indexOf("export function openSvgAiModal"),
    modalsSource.indexOf("function extractSvgFromAiText"),
  );
  const svgEditorSource = appSource.slice(
    appSource.indexOf("async function editSvgNode"),
    appSource.indexOf("function handleImageClick"),
  );

  assert.equal(svgAiModalSource.includes("resolve(null);"), true);
  assert.equal(svgAiModalSource.includes('onStart?.("AI 正在生成 SVG 代码...")'), true);
  assert.equal(svgEditorSource.includes("onAiGenerate: canUseAi ? (onChunk, onStart) => openSvgAiModal({ onChunk, onStart }) : null,"), true);
  assert.equal(modalsSource.includes('textarea.value = "AI 正在生成中...";'), false);
});
