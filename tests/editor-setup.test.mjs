import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const appSource = readFileSync(new URL("../src/app.mjs", import.meta.url), "utf8");
const extensionsSource = readFileSync(new URL("../src/editor/editor-extensions.mjs", import.meta.url), "utf8");
const customNodesSource = readFileSync(new URL("../src/editor/custom-nodes.mjs", import.meta.url), "utf8");
const videoSource = readFileSync(new URL("../src/editor/video-extension.mjs", import.meta.url), "utf8");

test("keeps third-party TipTap extension registration outside the app entry", () => {
  assert.equal(extensionsSource.includes("export function createEditorExtensions"), true);
  assert.equal(extensionsSource.includes("StarterKit.configure"), true);
  assert.equal(extensionsSource.includes("code: false"), true);
  assert.equal(extensionsSource.includes("options.inlineCodeLanguage.configure"), true);
  assert.equal(extensionsSource.includes("options.svgDiagram"), true);
  assert.equal(extensionsSource.includes("DragHandle.configure"), true);
  assert.equal(appSource.includes("extensions: createEditorExtensions({"), true);
  assert.equal(appSource.includes("inlineCodeLanguage: InlineCodeLanguage"), true);
  assert.equal(appSource.includes("svgDiagram: SvgDiagram"), true);
  assert.equal(appSource.includes("StarterKit.configure"), false);
});

test("keeps stateless image and table node extensions outside the app entry", () => {
  assert.equal(customNodesSource.includes("export const AssetImage"), true);
  assert.equal(customNodesSource.includes("export const AlignedTableCell"), true);
  assert.equal(customNodesSource.includes("export const AlignedTableHeader"), true);
  assert.equal(appSource.includes("CustomBulletList"), true);
  assert.equal(extensionsSource.includes("options.customBulletList"), true);
  assert.equal(appSource.includes("ImageExtension.extend"), false);
  assert.equal(appSource.includes("TableCell.extend"), false);
});

test("video nodes render size from attributes and keep node selection", () => {
  assert.equal(videoSource.includes("addNodeView()"), true);
  assert.equal(videoSource.includes("video-node__controls"), false);
  assert.equal(videoSource.includes("persistScale"), false);
  assert.equal(videoSource.includes("wrapper.style.width"), true);
  assert.equal(videoSource.includes("tr.setNodeMarkup"), false);
  assert.equal(videoSource.includes("editor.commands.setNodeSelection(pos)"), true);
  assert.equal(videoSource.includes("data-pme-scale"), true);
});
