import katex from "katex";

const XHTML_NAMESPACE = "http://www.w3.org/1999/xhtml";

let embeddedKatexCss = "";

async function loadEmbeddedKatexCss() {
  if (embeddedKatexCss) return embeddedKatexCss;
  try {
    const [layoutModule, fontsModule] = await Promise.all([
      import("katex/dist/katex.min.css?raw"),
      import("./katex-fonts.css?raw"),
    ]);
    // katex.min.css 的 @font-face 使用相对路径字体，在 SVG 图片内无法解析，
    // 因此剥掉它们，改用 katex-fonts.css 中 base64 内联的字体声明。
    const layoutCss = String(layoutModule.default || "").replace(/@font-face\s*\{[^}]*\}/g, "");
    embeddedKatexCss = `${layoutCss}\n${String(fontsModule.default || "")}`;
  } catch {
    embeddedKatexCss = "";
  }
  return embeddedKatexCss;
}

// KaTeX 输出的 HTML 含 &nbsp; 等 HTML 命名实体，而 SVG 图片按 XML 解析，
// 未定义实体会让整个图片加载失败（进而全部回退为源码文本）。
// 这里先经 innerHTML 解析（消解实体），再用 XMLSerializer 产出合法 XHTML。
function serializeKatexXhtml(host, css, fontSize, padding) {
  const root = document.createElementNS(XHTML_NAMESPACE, "div");
  root.setAttribute("style", `font-size:${fontSize}px;line-height:1.2;`);
  if (css) {
    const styleElement = document.createElementNS(XHTML_NAMESPACE, "style");
    styleElement.textContent = css;
    root.appendChild(styleElement);
  }
  const frame = document.createElementNS(XHTML_NAMESPACE, "div");
  frame.setAttribute("style", `padding:${padding}px;`);
  frame.innerHTML = host.innerHTML;
  root.appendChild(frame);
  return new XMLSerializer().serializeToString(root);
}

export async function renderMathImageDescriptor(latex, { displayMode = false } = {}, svgToPngImage) {
  if (typeof svgToPngImage !== "function") {
    throw new Error("A PNG rasterizer is required.");
  }

  const fontSize = displayMode ? 24 : 20;
  const css = await loadEmbeddedKatexCss();

  const container = document.createElement("div");
  container.style.cssText = "position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;";
  const host = document.createElement("span");
  host.style.cssText = `font-size:${fontSize}px;display:inline-block;`;
  container.appendChild(host);
  document.body.appendChild(container);

  try {
    katex.render(String(latex || ""), host, { throwOnError: false, displayMode, strict: false });

    const rect = host.getBoundingClientRect();
    const padding = 4;
    const width = Math.max(8, Math.ceil(rect.width) + padding * 2);
    const height = Math.max(8, Math.ceil(rect.height) + padding * 2);

    const xhtml = serializeKatexXhtml(host, css, fontSize, padding);
    const svg = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
      `<foreignObject x="0" y="0" width="${width}" height="${height}">${xhtml}</foreignObject>`,
      `</svg>`,
    ].join("");

    return await svgToPngImage(svg, width, height);
  } finally {
    container.remove();
  }
}
