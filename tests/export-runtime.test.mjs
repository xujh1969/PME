import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  fitPrintableTableWidths,
  getMermaidPrintDimensions,
  getSvgPrintDimensions,
  getVideoPrintDimensions,
  markPrintableImagesForPagination,
  prepareMindMapsForPrint,
  prepareVideosForPrint,
} from "../src/export/export-runtime.mjs";

test("fits only oversized printable table columns without mutating fitting widths", () => {
  const fitting = createTableWithColumnWidths([120, 180]);
  const oversized = createTableWithColumnWidths([200, 400, 200]);

  fitPrintableTableWidths(createTableRoot([fitting, oversized]), 600);

  assert.deepEqual(fitting.columns.map((column) => column.style.width), ["120px", "180px"]);
  assert.deepEqual(oversized.columns.map((column) => column.style.width), ["25%", "50%", "25%"]);
});

test("normalizes incomplete printable table widths before fitting", () => {
  const automatic = createTableWithColumnWidths(["", ""]);
  const invalid = createTableWithColumnWidths([200, 0, 200]);

  fitPrintableTableWidths(createTableRoot([automatic, invalid]), 300);

  assert.deepEqual(automatic.columns.map((column) => column.style.width), ["", ""]);
  assert.deepEqual(invalid.columns.map((column) => column.style.width), ["33.3333%", "33.3333%", "33.3333%"]);
});

test("keeps partially resized printable table columns visible", () => {
  const partial = createTableWithColumnWidths([177, 192, 0]);

  fitPrintableTableWidths(createTableRoot([partial]), 600);

  assert.deepEqual(partial.columns.map((column) => column.style.width), ["177px", "192px", ""]);
});

test("reserves readable width for automatic columns in oversized printable tables", () => {
  const wide = createTableWithColumnWidths([237, 337, 0]);
  wide.style.width = "760px";

  fitPrintableTableWidths(createTableRoot([wide]), 600);

  assert.deepEqual(wide.columns.map((column) => column.style.width), ["31.1842%", "44.3421%", "24.4737%"]);
});

test("uses measured source table widths for detached printable clones", () => {
  const wide = createTableWithColumnWidths([237, 337, 0]);

  fitPrintableTableWidths(createTableRoot([wide]), 600, [760]);

  assert.deepEqual(wide.columns.map((column) => column.style.width), ["31.1842%", "44.3421%", "24.4737%"]);
});

test("removes resized table inline widths from printable tables", () => {
  const table = createTableWithColumnWidths([177, 192, 0]);
  table.style.width = "760px";
  table.style.minWidth = "760px";

  fitPrintableTableWidths(createTableRoot([table]), 600);

  assert.equal(table.style.width, "");
  assert.equal(table.style.minWidth, "");
});

const appSource = readFileSync(new URL("../src/app.mjs", import.meta.url), "utf8");
const runtimeSource = readFileSync(new URL("../src/export/export-runtime.mjs", import.meta.url), "utf8");
const modalSource = readFileSync(new URL("../src/ui/pdf-export-modal.mjs", import.meta.url), "utf8");
const pdfExportSource = readFileSync(new URL("../src/core/pdf-export.mjs", import.meta.url), "utf8");
const htmlPackageSource = readFileSync(new URL("../src/core/html-package.mjs", import.meta.url), "utf8");
const appShellCssSource = readFileSync(new URL("../src/styles/app-shell.css", import.meta.url), "utf8");

test("owns environment-specific export helpers outside the app entry", () => {
  assert.equal(runtimeSource.includes("export async function loadLocalImageResource"), true);
  assert.equal(runtimeSource.includes("export function downloadBlob"), true);
  assert.equal(runtimeSource.includes("export function printPdfHtml"), true);
  assert.equal(runtimeSource.includes("export async function getPrintableDocumentHtml"), true);
  assert.equal(runtimeSource.includes("export function blobToDataUrl"), true);
  assert.equal(appSource.includes("function downloadBlob"), false);
  assert.equal(appSource.includes("function blobToDataUrl"), false);
});

test("prints the document only: Tauri print renders a PDF via Edge headless then opens the system print dialog", () => {
  // Tauri 下打印：Edge headless 生成 PDF → WebView2 窗口加载该 PDF（样式/边距完全保真），
  // 通过 PDF 查看器自带打印按钮唤起系统打印对话框
  assert.equal(appSource.includes("bootPrintPreviewIfRequested"), false);
  assert.equal(appSource.includes("print-preview"), false);
  assert.equal(appSource.includes("await printDocumentWithTauri(html, openMessageModal);"), true);
  // 生成 PDF 期间显示等待提示（Edge headless 启动需要几秒）
  assert.equal(appSource.includes('openWaitModal({ title: "正在生成打印预览"'), true);
  const exportSaversSource = readFileSync(new URL("../src/export/export-savers.mjs", import.meta.url), "utf8");
  assert.equal(exportSaversSource.includes('invoke("print_document_pdf"'), true);
  // 前端用 WebView2 窗口加载生成的 PDF（convertFileSrc → asset 协议），样式/边距完全保真
  assert.equal(exportSaversSource.includes("convertFileSrc(pdfPath)"), true);
  assert.equal(exportSaversSource.includes('WebviewWindow.getByLabel("print-preview")'), true);
  assert.equal(exportSaversSource.includes("existing.destroy()"), true);

  // 浏览器调试路径（printPdfHtml）保留：iframe 宽度固定为 A4 打印区域宽度，
  // 屏幕测量高度才能与打印排版一致
  assert.equal(runtimeSource.includes('frame.style.width = "604px"'), true);
  // 打印前必须同步内容高度，否则 iframe 默认高度会裁掉多页内容
  assert.equal(runtimeSource.includes("const syncPrintFrameHeight"), true);
  assert.equal(runtimeSource.includes("syncPrintFrameHeight();"), true);
  // 打印对话框停留期间不能移除 iframe（顶层窗口打印依赖它渲染内容）
  assert.equal(runtimeSource.includes("setTimeout(cleanup"), false);
  // afterprint 双挂载（顶层 window + frameWindow），取消打印后必须恢复界面避免白屏
  assert.equal(runtimeSource.includes('window.addEventListener("afterprint", cleanup'), true);
});

test("renders Word math as OMML using KaTeX MathML converter, with image fallback", async () => {
  const ommlSource = readFileSync(new URL("../src/core/math-omml.mjs", import.meta.url), "utf8");
  const mathImageSource = readFileSync(new URL("../src/core/math-word-image.mjs", import.meta.url), "utf8");
  // OMML is the primary path
  assert.equal(appSource.includes('import { renderMathOmml } from "./core/math-omml.mjs"'), true);
  assert.equal(appSource.includes("renderMathOmml(latex, options)"), true);
  assert.equal(ommlSource.includes("katex.renderToString("), true);
  assert.equal(ommlSource.includes("mml2omml"), true);
  assert.equal(ommlSource.includes("ImportedXmlComponent.fromXmlString"), true);
  assert.equal(ommlSource.includes("_isOmml"), true);
  assert.equal(ommlSource.includes("validateOmmlOutput"), true);
  assert.equal(ommlSource.includes("substituteDoubleStruck"), true);
  // Image fallback still exists
  assert.equal(appSource.includes('import { renderMathImageDescriptor } from "./core/math-word-image.mjs"'), true);
  assert.equal(mathImageSource.includes("katex.render("), true);
  assert.equal(mathImageSource.includes("foreignObject"), true);
  assert.equal(mathImageSource.includes("XMLSerializer"), true);
});

test("converts LaTeX formulas to native OMML math embedded in the Word document", async () => {
  const { renderMathOmml } = await import("../src/core/math-omml.mjs");
  const { Document, Paragraph, TextRun, Packer } = await import("docx");
  const { unzipSync } = await import("fflate");

  const cases = [
    { latex: "\\begin{pmatrix} 1 & 2 & 3 \\\\ 4 & 5 & 6 \\\\ 7 & 8 & 9 \\end{pmatrix}", expect: "<m:m>" },
    { latex: "\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}", expect: "<m:nary>" },
    { latex: "\\mathbb{R}", expect: "ℝ" },
    { latex: "\\sqrt{2}", expect: "<m:rad>" },
    { latex: "\\pi \\alpha \\beta", expect: "παβ" },
    { latex: "\\lim_{x \\to 0} \\frac{\\sin x}{x}", expect: "lim" },
  ];

  for (const { latex, expect } of cases) {
    const { _isOmml, mathObj } = renderMathOmml(latex, { displayMode: true });
    assert.equal(_isOmml, true);
    const doc = new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun("t"), mathObj] })] }] });
    const files = unzipSync(new Uint8Array(await Packer.toBuffer(doc)));
    const xml = new TextDecoder().decode(files["word/document.xml"]);
    assert.equal(xml.includes("<undefined>"), false, `illegal <undefined> wrapper for ${latex}`);
    assert.equal(xml.includes("<m:oMath"), true, `missing <m:oMath> for ${latex}`);
    assert.equal(xml.includes(expect), true, `missing ${expect} for ${latex}`);
  }
});

test("owns the PDF options modal outside the app entry", () => {
  assert.equal(modalSource.includes("export function openPdfExportOptionsModal"), true);
  assert.equal(modalSource.includes("data-pdf-orientation"), true);
  assert.equal(modalSource.includes("data-pdf-title"), false);
  assert.equal(modalSource.includes("includeTitle"), false);
  assert.equal(appSource.includes("function openPdfExportOptionsModal"), false);
});

test("uses one default heading weight and color in HTML output", () => {
  assert.match(htmlPackageSource, /h1,\s*h2,\s*h3,\s*h4,\s*h5,\s*h6\s*\{[\s\S]*?color:\s*var\(--color-ink\);[\s\S]*?font-weight:\s*500;/);
  assert.doesNotMatch(htmlPackageSource, /h[1-6]\s*\{[^}]*font-weight:\s*300;/);
});

test("derives Mermaid PDF dimensions from viewBox when svg width is percentage", () => {
  const svg = {
    getAttribute(name) {
      return {
        width: "100%",
        height: "240",
        viewBox: "0 0 960 240",
      }[name] || null;
    },
    style: {},
  };

  assert.deepEqual(getSvgPrintDimensions(svg, 600), {
    sourceWidth: 960,
    sourceHeight: 240,
    targetWidth: 600,
    targetHeight: 150,
  });
});

test("constrains tall Mermaid PDF dimensions to printable page height", () => {
  const svg = {
    getAttribute(name) {
      return {
        width: "600",
        height: "2400",
        viewBox: "0 0 600 2400",
      }[name] || null;
    },
    style: {},
  };

  assert.deepEqual(getSvgPrintDimensions(svg, 600, 760), {
    sourceWidth: 600,
    sourceHeight: 2400,
    targetWidth: 190,
    targetHeight: 760,
  });
});

test("applies saved Mermaid scale before constraining it to the page", () => {
  const svg = {
    getAttribute(name) {
      return name === "viewBox" ? "0 0 400 200" : null;
    },
    style: {},
  };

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

test("does not force Mermaid SVG fallbacks to fill PDF page width", () => {
  const mermaidSvgRule = pdfExportSource.match(/\.mermaid-diagram svg\s*\{[^}]+\}/)?.[0] || "";

  assert.equal(mermaidSvgRule.includes("width: auto !important;"), true);
  assert.equal(/(^|\n)\s*width:\s*100%\s*!important;/.test(mermaidSvgRule), false);
});

test("centers exported Mermaid diagrams without viewport borders", () => {
  for (const source of [pdfExportSource, htmlPackageSource]) {
    const viewportRule = source.match(/\.mermaid-diagram__viewport\s*\{[^}]+\}/)?.[0] || "";
    const contentRule = source.match(/\.mermaid-diagram__content\s*\{[^}]+\}/)?.[0] || "";
    const svgRule = source.match(/\.mermaid-diagram svg\s*\{[^}]+\}/)?.[0] || "";
    const imageRule = source.match(/\.mermaid-diagram img\s*\{[^}]+\}/)?.[0] || "";

    // PDF uses border:0, HTML uses visible border
    if (source === pdfExportSource) {
      assert.equal(viewportRule.includes("border: 0 !important;"), true);
    } else {
      assert.equal(viewportRule.includes("border: 1px solid"), true);
    }
    assert.equal(contentRule.includes("display: flex !important;"), true);
    assert.equal(contentRule.includes("justify-content: center !important;"), true);
    assert.equal(svgRule.includes("width: auto !important;"), true);
    assert.equal(/(^|\n)\s*width:\s*100%\s*!important;/.test(svgRule), false);
    assert.equal(imageRule.includes("display: block !important;"), true);
    assert.equal(imageRule.includes("margin: 0 auto !important;"), true);
  }
});

test("does not force PDF Mermaid containers to avoid page breaks", () => {
  const diagramRule = pdfExportSource.match(/\.mermaid-diagram\s*\{[^}]+\}/)?.[0] || "";
  const viewportRule = pdfExportSource.match(/\.mermaid-diagram__viewport\s*\{[^}]+\}/)?.[0] || "";
  const contentRule = pdfExportSource.match(/\.mermaid-diagram__content\s*\{[^}]+\}/)?.[0] || "";

  assert.equal(diagramRule.includes("break-inside: avoid !important;"), false);
  assert.equal(diagramRule.includes("page-break-inside: avoid !important;"), false);
  assert.equal(viewportRule.includes("break-inside: avoid !important;"), false);
  assert.equal(contentRule.includes("break-inside: avoid !important;"), false);
});

test("marks printable images to avoid splitting unless they are clearly long", () => {
  assert.equal(runtimeSource.includes("markPrintableImagesForPagination(clone);"), true);
  assert.equal(runtimeSource.includes("const pageHeight = 760;"), true);
  assert.equal(runtimeSource.includes("const nearPageHeight = pageHeight * 1.2;"), true);
  assert.equal(pdfExportSource.includes(".pdf-avoid-split"), true);
  assert.equal(pdfExportSource.includes("page-break-inside: avoid;"), true);
  assert.equal(pdfExportSource.includes(".pdf-fit-single-page"), true);
  assert.equal(pdfExportSource.includes("max-height: 760px;"), true);
  assert.equal(pdfExportSource.includes(".pdf-allow-split"), true);

  const shortBlock = createPaginationBlock();
  const nearPageBlock = createPaginationBlock();
  const longBlock = createPaginationBlock();
  const shortImage = createPaginationImage("500", shortBlock);
  const nearPageImage = createPaginationImage("780", nearPageBlock);
  const longImage = createPaginationImage("1200", longBlock);

  markPrintableImagesForPagination({
    querySelectorAll(selector) {
      return selector === "img" ? [shortImage, nearPageImage, longImage] : [];
    },
  });

  assert.equal(shortImage.classList.has("pdf-avoid-split"), true);
  assert.equal(shortBlock.classList.has("pdf-avoid-split"), true);
  assert.equal(nearPageImage.classList.has("pdf-fit-single-page"), true);
  assert.equal(nearPageBlock.classList.has("pdf-avoid-split"), true);
  assert.equal(longImage.classList.has("pdf-allow-split"), true);
  assert.equal(longBlock.classList.has("pdf-allow-split"), true);
});

test("prepares mindmaps for static export before printable HTML is returned", () => {
  assert.equal(runtimeSource.includes("prepareMindMapsForPrint"), true);
  assert.equal(runtimeSource.includes('querySelectorAll(".mindmap-diagram")'), true);
  assert.equal(runtimeSource.includes("getStaticMindMapDimensions"), true);
  assert.equal(runtimeSource.includes("buildMindMapStaticSvg"), true);
  assert.equal(runtimeSource.includes("staticMap.width"), true);
  assert.equal(runtimeSource.includes("staticMap.height"), true);
  assert.equal(runtimeSource.includes("getBoundingClientRect"), false);
});

test("prepares videos as poster images before printable HTML is returned", () => {
  assert.equal(runtimeSource.includes("await prepareVideosForPrint(clone);"), true);
  assert.equal(runtimeSource.includes("export async function prepareVideosForPrint"), true);
  assert.equal(runtimeSource.includes('root.querySelectorAll("video")'), true);
  assert.equal(runtimeSource.includes('querySelectorAll(".video-node__controls")'), true);
  assert.equal(runtimeSource.includes("context.drawImage(video"), true);
  assert.equal(runtimeSource.includes('canvas.toDataURL("image/png")'), true);
});

test("applies saved video scale to PDF and static HTML poster dimensions", () => {
  assert.deepEqual(getVideoPrintDimensions(1280, 720, 50, 600), {
    width: 300,
    height: 169,
  });
  assert.deepEqual(getVideoPrintDimensions(1280, 720, 150, 600), {
    width: 600,
    height: 338,
  });
  for (const source of [pdfExportSource, htmlPackageSource]) {
    const videoRule = source.match(/\.video-node\s*\{[^}]+\}/)?.[0] || "";
    assert.equal(videoRule.includes("margin: 16px auto"), true);
    assert.equal(videoRule.includes("max-width: 100%"), true);
  }
  assert.equal(appSource.includes("async function renderVideoWordPoster(source, node = {})"), true);
  assert.equal(appSource.includes("node.attrs?.scale"), true);
});

test("routes packaged HTML through the staticized clone without inlining package assets", () => {
  assert.equal(
    appSource.includes("await getPrintableDocumentHtml(doc, { documentElement: editor?.view?.dom, inlineImages: false, staticVideos: false })"),
    true,
  );
  assert.equal(
    appSource.includes('const documentHtml = editor?.view?.dom?.innerHTML || "";'),
    false,
  );
  assert.equal(runtimeSource.includes("if (inlineImages)"), true);
});

test("uses configured font stacks in packaged HTML export", () => {
  assert.equal(htmlPackageSource.includes("getCurrentFonts"), true);
  assert.equal(htmlPackageSource.includes("buildEditorFontStack(fonts)"), true);
  assert.equal(htmlPackageSource.includes("buildDisplayFontStack(fonts)"), true);
  assert.equal(htmlPackageSource.includes("--font-mono: ${fonts.code};"), true);
});

test("replaces Mind Elixir custom DOM with a static image", async () => {
  const previousDocument = globalThis.document;
  const content = {
    innerHTML: "<me-nodes><me-tpc>Interactive</me-tpc></me-nodes>",
    children: [],
    appendChild(child) {
      this.children.push(child);
    },
  };
  const map = {
    dataset: {
      mindmap: JSON.stringify({
        nodeData: { id: "root", topic: "Static", children: [] },
      }),
    },
    querySelector(selector) {
      return selector === ".mindmap-diagram__content" ? content : null;
    },
  };
  globalThis.document = {
    createElement(tagName) {
      return {
        tagName: tagName.toUpperCase(),
        style: {},
        attributes: {},
        setAttribute(name, value) {
          this.attributes[name] = String(value);
        },
      };
    },
  };

  try {
    await prepareMindMapsForPrint({
      querySelectorAll(selector) {
        return selector === ".mindmap-diagram" ? [map] : [];
      },
    });
  } finally {
    globalThis.document = previousDocument;
  }

  assert.equal(content.innerHTML, "");
  assert.equal(content.children.length, 1);
  assert.equal(content.children[0].tagName, "IMG");
  assert.match(content.children[0].src, /^data:image\/svg\+xml/);
  assert.equal(content.children[0].src.includes("<me-"), false);
});

test("isolates mindmap export failures and emits an escaped placeholder", () => {
  assert.equal(runtimeSource.includes('console.warn("Failed to export mind map"'), true);
  assert.equal(runtimeSource.includes("mindmap-diagram__error"), true);
  assert.equal(runtimeSource.includes("escapeHtml(message)"), true);
});

test("exports static mindmaps with centered borderless styles", () => {
  for (const source of [pdfExportSource, htmlPackageSource]) {
    const viewportRule = source.match(/\.mindmap-diagram__viewport\s*\{[^}]+\}/)?.[0] || "";
    const contentRule = source.match(/\.mindmap-diagram__content\s*\{[^}]+\}/)?.[0] || "";
    const imageRule = source.match(/\.mindmap-diagram img\s*\{[^}]+\}/)?.[0] || "";

    assert.equal(viewportRule.includes("border: 0 !important;"), true);
    assert.equal(contentRule.includes("justify-content: center !important;"), true);
    assert.equal(imageRule.includes("margin: 0 auto !important;"), true);
    assert.equal(imageRule.includes("max-width: 100% !important;"), true);
    assert.equal(imageRule.includes("border: 0 !important;"), true);
    assert.equal(imageRule.includes("border-radius: 0 !important;"), true);
  }
});

test("includes KaTeX @font-face declarations in HTML package export", () => {
  assert.equal(htmlPackageSource.includes("katex-fonts.css"), true);
  assert.equal(htmlPackageSource.includes("katexCss"), true);
});

test("styles exported task lists with live DOM selectors matching editor structure", () => {
  for (const source of [pdfExportSource, htmlPackageSource]) {
    assert.match(source, /ul\[data-type="taskList"\]\s*>\s*li\s*\{\s*display:\s*flex !important;/);
    assert.equal(source.includes('li[data-type="taskItem"]'), false);
  }
});

test("exports collapsible details blocks toggling the hidden attribute", () => {
  assert.equal(htmlPackageSource.includes('content.toggleAttribute("hidden")'), true);
  assert.equal(htmlPackageSource.includes('[data-type="details"] > div > summary'), true);
  assert.equal(htmlPackageSource.includes('[data-type="detailsSummary"]'), false);
});

function createPaginationBlock() {
  return {
    classList: new Set(),
    parentElement: null,
  };
}

function createTableRoot(tables) {
  return {
    querySelectorAll(selector) {
      return selector === "table" ? tables : [];
    },
  };
}

function createTableWithColumnWidths(widths) {
  const columns = widths.map((width) => ({
    style: { width: typeof width === "number" ? `${width}px` : width },
  }));
  return {
    columns,
    style: {},
    querySelectorAll(selector) {
      return selector === "colgroup col" ? columns : [];
    },
  };
}

function createPaginationImage(height, block) {
  return {
    naturalHeight: 0,
    parentElement: block,
    style: {},
    classList: new Set(),
    getAttribute(name) {
      return name === "height" ? height : null;
    },
    closest() {
      return block;
    },
  };
}
