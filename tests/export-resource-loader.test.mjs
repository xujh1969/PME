import test from "node:test";
import assert from "node:assert/strict";

import { createExportResourceLoader } from "../src/export/export-resource-loader.mjs";

test("creates an export resource loader with shared document context", async () => {
  const loader = createExportResourceLoader({
    files: {},
    isTauri: true,
    loadLocalImageResource: async (source) => new Blob([source], { type: "image/png" }),
    selectedPath: "C:/Users/A/doc.md",
  });

  const blob = await loader("C:/Users/A/a.png");

  assert.equal(await blob.text(), "C:/Users/A/a.png");
  assert.equal(blob.type, "image/png");
});
