import test from "node:test";
import assert from "node:assert/strict";

import {
  buildMermaidAiPrompt,
  buildSvgAiPrompt,
  extractMermaidFromAiText,
  extractSvgFromAiText,
  prepareSvgAiResult,
} from "../src/core/diagram-ai-generation.mjs";

test("builds Mermaid prompts outside the modal module", () => {
  const prompt = buildMermaidAiPrompt("用户旅程", { name: "流程图", syntax: "flowchart TD" });

  assert.match(prompt, /必须使用flowchart TD语法/);
  assert.match(prompt, /节点ID必须只使用英文字母、数字和下划线/);
  assert.match(prompt, /Return only raw Mermaid source/);
});

test("extracts Mermaid source from nested fences", () => {
  assert.equal(
    extractMermaidFromAiText("````mermaid\n```mermaid\nsequenceDiagram\n  A->>B: Hello\n```\n````"),
    "sequenceDiagram\n  A->>B: Hello",
  );
});

test("builds SVG prompts and validates unsafe SVG output outside the modal module", () => {
  const prompt = buildSvgAiPrompt("logo");

  assert.match(prompt, /根元素必须是一个完整的 <svg>...<\/svg>/);
  assert.match(prompt, /不要使用 script、foreignObject/);
  assert.equal(
    extractSvgFromAiText("```svg\n<svg viewBox=\"0 0 10 10\"><rect /></svg>\n```"),
    '<svg viewBox="0 0 10 10"><rect /></svg>',
  );
  assert.deepEqual(
    prepareSvgAiResult('<svg viewBox="0 0 10 10"><script>alert(1)</script></svg>'),
    { error: "SVG 包含不支持或不安全的标签。" },
  );
});
