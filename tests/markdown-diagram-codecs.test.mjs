import test from "node:test";
import assert from "node:assert/strict";

import {
  collectSvgBlock,
  collectSvgDiagramBlock,
  normalizeMermaidScale,
  normalizeSvgScale,
  serializeMermaidDiagramNode,
  serializeSvgDiagramNode,
} from "../src/core/markdown-diagram-codecs.mjs";

test("collects inline SVG blocks from Markdown lines", () => {
  const lines = [
    '<svg viewBox="0 0 10 10">',
    "  <rect />",
    "</svg>",
    "after",
  ];

  assert.deepEqual(collectSvgBlock(lines, 0), {
    svg: lines.slice(0, 3).join("\n"),
    nextIndex: 3,
  });
});

test("collects wrapped SVG diagram blocks with PME scale", () => {
  const lines = [
    '<div data-type="svg-diagram" data-pme-scale="75">',
    '<svg viewBox="0 0 10 10"></svg>',
    "</div>",
  ];

  assert.deepEqual(collectSvgDiagramBlock(lines, 0), {
    code: '<svg viewBox="0 0 10 10"></svg>',
    scale: 75,
    nextIndex: 3,
  });
});

test("serializes diagram nodes with PME scale metadata", () => {
  assert.equal(
    serializeMermaidDiagramNode({ attrs: { code: "graph TD\nA-->B", scale: 130 } }),
    "<!-- pme-mermaid-scale: 130 -->\n```mermaid\ngraph TD\nA-->B\n```",
  );
  assert.equal(
    serializeSvgDiagramNode({ attrs: { code: '<svg viewBox="0 0 10 10"></svg>', scale: 75 } }),
    '<div data-type="svg-diagram" data-pme-scale="75">\n<svg viewBox="0 0 10 10"></svg>\n</div>',
  );
});

test("normalizes supported diagram scale values", () => {
  assert.equal(normalizeMermaidScale(999), 250);
  assert.equal(normalizeMermaidScale("5"), 10);
  assert.equal(normalizeMermaidScale("bad"), null);
  assert.equal(normalizeSvgScale(125), 125);
  assert.equal(normalizeSvgScale(33), 100);
});
