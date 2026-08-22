export function formatMathText(latex) {
  return String(latex || "")
    .replaceAll("\\times", "×")
    .replaceAll("\\cdot", "·")
    .replaceAll("\\leq", "≤")
    .replaceAll("\\geq", "≥")
    .replaceAll("\\neq", "≠")
    .replaceAll("^2", "²")
    .replaceAll("^3", "³")
    .replaceAll("_1", "₁")
    .replaceAll("_2", "₂")
    .replaceAll("_3", "₃")
    .replaceAll("{", "")
    .replaceAll("}", "")
    .replaceAll("\\", "");
}

export function escapeSvgText(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
