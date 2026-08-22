export const DEFAULT_EXPORT_IMAGE_MAX_WIDTH = 520;
export const DEFAULT_EXPORT_IMAGE_MAX_HEIGHT = 720;

export function constrainExportImageDimensions(
  width,
  height,
  maxWidth = DEFAULT_EXPORT_IMAGE_MAX_WIDTH,
  maxHeight = DEFAULT_EXPORT_IMAGE_MAX_HEIGHT,
) {
  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}

export async function resolveRenderedImageDescriptor(render, fallbackText) {
  try {
    const result = await render?.();
    if (result?.data) {
      return result;
    }
  } catch {
    // Fall through to a graphical fallback so source text is not exported.
  }
  return isImageDescriptor(fallbackText)
    ? fallbackText
    : createTextSvgImageDescriptor(String(fallbackText || "Render failed"));
}

export function createTextSvgImageDescriptor(label) {
  const text = escapeXml(label);
  const width = Math.max(180, Math.min(520, String(label || "").length * 9 + 32));
  const height = 42;
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="100%" height="100%" rx="6" fill="#f8fafc" stroke="#d1d5db"/>`,
    `<text x="16" y="27" font-family="Arial, sans-serif" font-size="14" fill="#374151">${text}</text>`,
    `</svg>`,
  ].join("");
  return {
    data: new TextEncoder().encode(svg),
    width,
    height,
    type: "svg",
  };
}

export function getSvgPrintDimensions(svg, maxWidth, maxHeight = Number.POSITIVE_INFINITY) {
  const viewBox = parseSvgViewBox(svg.getAttribute("viewBox"));
  const sourceWidth = getSvgLength(svg.getAttribute("width")) || getSvgLength(svg.style.width) || viewBox?.width || 800;
  const sourceHeight = getSvgLength(svg.getAttribute("height")) || getSvgLength(svg.style.height) || viewBox?.height || 600;
  const scale = Math.min(1, maxWidth / sourceWidth, maxHeight / sourceHeight);

  return {
    sourceWidth,
    sourceHeight,
    targetWidth: Math.round(sourceWidth * scale),
    targetHeight: Math.round(sourceHeight * scale),
  };
}

export function getMermaidPrintDimensions(svg, displayScale, maxWidth, maxHeight = Number.POSITIVE_INFINITY) {
  const viewBox = parseSvgViewBox(svg.getAttribute("viewBox"));
  const sourceWidth = viewBox?.width || getSvgLength(svg.getAttribute("width")) || getSvgLength(svg.style.width) || 800;
  const sourceHeight = viewBox?.height || getSvgLength(svg.getAttribute("height")) || getSvgLength(svg.style.height) || 600;
  const requestedScale = normalizeMermaidPrintScale(displayScale) / 100;
  const requestedWidth = sourceWidth * requestedScale;
  const requestedHeight = sourceHeight * requestedScale;
  const pageScale = Math.min(1, maxWidth / requestedWidth, maxHeight / requestedHeight);

  return {
    sourceWidth,
    sourceHeight,
    targetWidth: Math.round(requestedWidth * pageScale),
    targetHeight: Math.round(requestedHeight * pageScale),
  };
}

export function getVideoPrintDimensions(sourceWidth, sourceHeight, scale = 100, maxWidth = 600) {
  const baseWidth = Math.min(sourceWidth, maxWidth);
  const width = Math.round(Math.min(maxWidth, baseWidth * normalizeVideoPrintScale(scale) / 100));
  return {
    width,
    height: Math.round(width * sourceHeight / sourceWidth),
  };
}

function isImageDescriptor(value) {
  return Boolean(value && typeof value === "object" && value.data);
}

function parseSvgViewBox(value) {
  const parts = String(value || "").trim().split(/\s+/).map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part)) || parts[2] <= 0 || parts[3] <= 0) {
    return null;
  }
  return { width: parts[2], height: parts[3] };
}

function getSvgLength(value) {
  if (!value || String(value).includes("%")) {
    return null;
  }
  const parsed = Number.parseFloat(String(value || ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function normalizeMermaidPrintScale(scale) {
  const value = Number.parseInt(scale, 10);
  return Number.isFinite(value) ? Math.min(250, Math.max(10, value)) : 100;
}

export function normalizeVideoPrintScale(value) {
  const scale = Number.parseInt(value, 10);
  return Number.isFinite(scale) ? Math.min(300, Math.max(10, scale)) : 100;
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
