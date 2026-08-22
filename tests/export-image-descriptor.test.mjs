import test from "node:test";
import assert from "node:assert/strict";

import {
  constrainExportImageDimensions,
  createTextSvgImageDescriptor,
  getMermaidPrintDimensions,
  getSvgPrintDimensions,
  getVideoPrintDimensions,
  resolveRenderedImageDescriptor,
} from "../src/core/export-image-descriptor.mjs";

test("constrains export image descriptors to the Word page box", () => {
  assert.deepEqual(constrainExportImageDimensions(1040, 360), {
    width: 520,
    height: 180,
  });
  assert.deepEqual(constrainExportImageDimensions(300, 1440), {
    width: 150,
    height: 720,
  });
});

test("creates escaped SVG fallback descriptors without leaking source text", () => {
  const descriptor = createTextSvgImageDescriptor("<Mermaid failed>");
  const text = new TextDecoder().decode(descriptor.data);

  assert.equal(descriptor.type, "svg");
  assert.equal(descriptor.height, 42);
  assert.match(text, /&lt;Mermaid failed&gt;/);
  assert.doesNotMatch(text, /<Mermaid failed>/);
});

test("uses renderer output when available and fallback descriptor when rendering fails", async () => {
  const rendered = await resolveRenderedImageDescriptor(
    async () => ({ data: new Uint8Array([1, 2, 3]), width: 200, height: 100, type: "png" }),
    "Fallback",
  );
  const fallback = await resolveRenderedImageDescriptor(
    async () => {
      throw new Error("boom");
    },
    "Fallback",
  );

  assert.equal(rendered.type, "png");
  assert.deepEqual([...rendered.data], [1, 2, 3]);
  assert.equal(fallback.type, "svg");
  assert.match(new TextDecoder().decode(fallback.data), /Fallback/);
});

test("derives static SVG print dimensions from viewBox and page box", () => {
  const svg = createSvgLike({ width: "100%", height: "240", viewBox: "0 0 960 240" });

  assert.deepEqual(getSvgPrintDimensions(svg, 600), {
    sourceWidth: 960,
    sourceHeight: 240,
    targetWidth: 600,
    targetHeight: 150,
  });
});

test("applies Mermaid display scale before page constraints", () => {
  const svg = createSvgLike({ viewBox: "0 0 400 200" });

  assert.deepEqual(getMermaidPrintDimensions(svg, 50, 600, 760), {
    sourceWidth: 400,
    sourceHeight: 200,
    targetWidth: 200,
    targetHeight: 100,
  });
  assert.deepEqual(getMermaidPrintDimensions(svg, 200, 600, 760), {
    sourceWidth: 400,
    sourceHeight: 200,
    targetWidth: 600,
    targetHeight: 300,
  });
});

test("applies saved video scale to static export dimensions", () => {
  assert.deepEqual(getVideoPrintDimensions(1280, 720, 50, 600), {
    width: 300,
    height: 169,
  });
  assert.deepEqual(getVideoPrintDimensions(1280, 720, 150, 600), {
    width: 600,
    height: 338,
  });
});

function createSvgLike(attributes) {
  return {
    style: {},
    getAttribute(name) {
      return attributes[name] || null;
    },
  };
}
