import { generateText } from "./ai-service.mjs";

export async function generateValidatedMermaid({ description, diagramInfo, onChunk }) {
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

export async function generateValidatedSvg({ description, onChunk }) {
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

export function buildMermaidAiPrompt(description, diagramInfo) {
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

export function buildMermaidRepairPrompt({ description, diagramInfo, source, error, requireFirstLine = true }) {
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

export function buildSvgAiPrompt(description) {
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

export function buildSvgRepairPrompt({ description, source, error }) {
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
