import test from "node:test";
import assert from "node:assert/strict";

import {
  confirmMissingPackageResources,
  showPackageSavedMessage,
} from "../src/export/export-package-ui.mjs";

test("skips missing resource confirmation when package has no missing files", async () => {
  let called = false;
  const confirmed = await confirmMissingPackageResources(async () => {
    called = true;
    return false;
  }, [], "图片或视频资源");

  assert.equal(confirmed, true);
  assert.equal(called, false);
});

test("asks before continuing package export with missing resources", async () => {
  let options;
  const confirmed = await confirmMissingPackageResources(async (input) => {
    options = input;
    return true;
  }, ["a.png", "b.mp4"], "图片或视频资源");

  assert.equal(confirmed, true);
  assert.equal(options.title, "部分资源无法收集");
  assert.equal(options.message, "有 2 个图片或视频资源无法读取。是否继续生成 ZIP？\n\na.png\nb.mp4");
  assert.equal(options.confirmLabel, "继续生成");
  assert.equal(options.cancelLabel, "取消");
});

test("shows package saved message only when a path exists", async () => {
  const messages = [];
  await showPackageSavedMessage((message) => {
    messages.push(message);
  }, "HTML ZIP", "");
  await showPackageSavedMessage((message) => {
    messages.push(message);
  }, "HTML ZIP", "C:/tmp/doc.zip");

  assert.deepEqual(messages, [
    { title: "打包完成", message: "HTML ZIP 已保存到：\nC:/tmp/doc.zip" },
  ]);
});
