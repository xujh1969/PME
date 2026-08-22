import test from "node:test";
import assert from "node:assert/strict";

import {
  escapeSvgText,
  formatMathText,
} from "../src/core/math-export-text.mjs";

test("formats common latex tokens for fallback math export text", () => {
  assert.equal(formatMathText("\\times \\cdot \\leq \\geq \\neq x^2 y^3 a_1 b_2 c_3 {z}"), "× · ≤ ≥ ≠ x² y³ a₁ b₂ c₃ z");
});

test("escapes text inserted into fallback math SVG", () => {
  assert.equal(escapeSvgText("a < b && c > d"), "a &lt; b &amp;&amp; c &gt; d");
});
