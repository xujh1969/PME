import test from "node:test";
import assert from "node:assert/strict";

test("chooses the nearest heading and prefers the following heading on ties", async () => {
  const { findNearestAnchorIndex } = await import("../src/core/scroll-position.mjs");

  assert.equal(typeof findNearestAnchorIndex, "function");
  assert.equal(findNearestAnchorIndex([100, 400, 700], 550), 2);
  assert.equal(findNearestAnchorIndex([100, 400, 700], 520), 1);
  assert.equal(findNearestAnchorIndex([], 300), null);
});

test("restores a scroll ratio after delayed content layout", async () => {
  let restoreScrollRatioWhenReady;
  try {
    ({ restoreScrollRatioWhenReady } = await import("../src/core/scroll-position.mjs"));
  } catch {
    // Assertion below reports the missing behavior as a test failure.
  }
  assert.equal(typeof restoreScrollRatioWhenReady, "function");

  const frames = [];
  const scrollContainer = {
    clientHeight: 500,
    scrollHeight: 500,
    scrollTop: 0,
  };
  restoreScrollRatioWhenReady(scrollContainer, 0.5, (callback) => frames.push(callback), 4);

  frames.shift()();
  assert.equal(scrollContainer.scrollTop, 0);
  assert.equal(frames.length, 1);

  scrollContainer.scrollHeight = 1500;
  frames.shift()();
  assert.equal(scrollContainer.scrollTop, 500);
});
