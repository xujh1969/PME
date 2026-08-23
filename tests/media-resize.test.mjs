import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  clampImageScale,
  computeResizedImageAttrs,
} from "../src/editor/media-resize.mjs";

const resizeSource = readFileSync(new URL("../src/editor/media-resize.mjs", import.meta.url), "utf8");

test("clamps image scale to the 10-300 percent range", () => {
  assert.equal(clampImageScale(50), 50);
  assert.equal(clampImageScale(5), 10);
  assert.equal(clampImageScale(350), 300);
  assert.equal(clampImageScale(49.6), 50);
});

test("computes resize attributes from a known original width", () => {
  assert.deepEqual(computeResizedImageAttrs({ originalWidth: 1000, newWidth: 500 }), {
    width: 500,
    scale: 50,
    originalWidth: 1000,
  });
  assert.deepEqual(computeResizedImageAttrs({ originalWidth: 800, newWidth: 1600 }), {
    width: 1600,
    scale: 200,
    originalWidth: 800,
  });
});

test("clamps resize attributes against the scale bounds", () => {
  const small = computeResizedImageAttrs({ originalWidth: 1000, newWidth: 10 });
  assert.equal(small.scale, 10);
  assert.equal(small.width, 100);

  const large = computeResizedImageAttrs({ originalWidth: 1000, newWidth: 5000 });
  assert.equal(large.scale, 300);
  assert.equal(large.width, 3000);
});

test("falls back to an absolute width when the original width is unknown", () => {
  assert.deepEqual(computeResizedImageAttrs({ originalWidth: null, newWidth: 640 }), {
    width: 640,
    scale: null,
    originalWidth: null,
  });
  assert.equal(computeResizedImageAttrs({ originalWidth: null, newWidth: 2 }).width, 32);
  assert.equal(computeResizedImageAttrs({ originalWidth: null, newWidth: 99999 }).width, 3200);
});

test("restores the preview style before committing the resize update", () => {
  const endDrag = resizeSource.match(/const endDrag = \(\) => \{[\s\S]*?\n  \};/)?.[0] || "";

  assert.ok(endDrag.includes("clearPreview(element);"));
  // 必须先恢复预览样式、再提交节点更新，避免清空覆盖节点渲染的宽度导致视频全宽
  assert.ok(endDrag.indexOf("clearPreview(element);") < endDrag.indexOf("const attrs ="));
});

test("resizes videos to an exact pixel width instead of a container scale", () => {
  const endDrag = resizeSource.match(/const endDrag = \(\) => \{[\s\S]*?\n  \};/)?.[0] || "";

  assert.ok(endDrag.includes('active.nodeType === "video"'));
  assert.ok(endDrag.includes("width: Math.round(previewWidth), scale: null"));
});
