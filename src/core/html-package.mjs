import { strToU8, zipSync } from "fflate";

import {
  buildPackagedImageName,
  buildPackagedVideoName,
  preserveRemotePackageResource,
  resolvePackageResourcePath,
} from "./package-resources.mjs";
import { getTableOfContentsItems } from "./toc-extension.mjs";
import { getCurrentFonts } from "./config.mjs";
import { buildDisplayFontStack, buildEditorFontStack } from "./font-utils.mjs";

let katexCss = "";

async function loadKatexCss() {
  try {
    const mod = await import("./katex-fonts.css?raw");
    katexCss = mod.default || "";
  } catch {
    katexCss = "";
  }
}

loadKatexCss();

export async function buildHtmlPackage({
  doc,
  documentHtml,
  documentTitle,
  imageNodes,
  videoNodes,
  htmlName,
  rootSourcePath,
  loadImageResource,
}) {
  const entries = {};
  const missing = [];
  const pathMappings = new Map();
  let imageIndex = 1;
  let videoIndex = 1;

  async function packageImages() {
    for (const node of imageNodes) {
      const originalSrc = node.attrs?.assetSrc || node.attrs?.src;
      const previewSrc = node.attrs?.src;
      if (!originalSrc) continue;
      const resolvedSource = resolvePackageResourcePath(originalSrc, rootSourcePath);

      if (!pathMappings.has(resolvedSource)) {
        try {
          const blob = await loadImageResource(resolvedSource);
          const assetPath = `assets/${buildPackagedImageName(resolvedSource, blob.type, imageIndex)}`;
          imageIndex += 1;
          entries[assetPath] = new Uint8Array(await blob.arrayBuffer());
          pathMappings.set(resolvedSource, assetPath);
          pathMappings.set(originalSrc, assetPath);
          if (previewSrc && previewSrc !== originalSrc) {
            pathMappings.set(previewSrc, assetPath);
          }
        } catch {
          if (preserveRemotePackageResource(pathMappings, resolvedSource, originalSrc, previewSrc)) {
            continue;
          }
          missing.push(resolvedSource);
          continue;
        }
      }
    }
  }

  async function packageVideos() {
    for (const node of videoNodes) {
      const originalSrc = node.attrs?.assetSrc || node.attrs?.src;
      const previewSrc = node.attrs?.src;
      if (!originalSrc) continue;
      const resolvedSource = resolvePackageResourcePath(originalSrc, rootSourcePath);

      if (!pathMappings.has(resolvedSource)) {
        try {
          const blob = await loadImageResource(resolvedSource);
          const assetPath = `assets/${buildPackagedVideoName(resolvedSource, blob.type, videoIndex)}`;
          videoIndex += 1;
          entries[assetPath] = new Uint8Array(await blob.arrayBuffer());
          pathMappings.set(resolvedSource, assetPath);
          pathMappings.set(originalSrc, assetPath);
          if (previewSrc && previewSrc !== originalSrc) {
            pathMappings.set(previewSrc, assetPath);
          }
        } catch {
          if (preserveRemotePackageResource(pathMappings, resolvedSource, originalSrc, previewSrc)) {
            continue;
          }
          missing.push(resolvedSource);
          continue;
        }
      }
    }
  }

  await packageImages();
  await packageVideos();

  let processedHtml = documentHtml;
  for (const [source, assetPath] of pathMappings) {
    processedHtml = processedHtml.split(source).join(assetPath);
  }

  const tocItems = getTableOfContentsItems(doc);
  if (tocItems.length > 0) {
    const tocHtml = renderTableOfContentsHtml(tocItems);
    processedHtml = processedHtml.replace(
      /<nav\s+class="table-of-contents"[^>]*><\/nav>/gi,
      tocHtml
    );
    processedHtml = processedHtml.replace(
      /<div\s+class="table-of-contents"[^>]*>[^<]*<\/div>/gi,
      tocHtml
    );
  }

  const htmlContent = buildHtmlExportHtml({
    title: documentTitle || "Document",
    documentHtml: processedHtml,
  });

  entries[htmlName] = strToU8(htmlContent);

  return {
    blob: new Blob([zipSync(entries)], { type: "application/zip" }),
    missing,
  };
}

export function getHtmlPackageFileName(markdownName) {
  return `${markdownName.replace(/\.(md|markdown)$/i, "") || "document"}_html.zip`;
}

function renderTableOfContentsHtml(items) {
  const itemsHtml = items.map((item) => {
    const indent = (item.level - 1) * 18;
    return `<div class="table-of-contents__item" style="padding-left: ${indent + 6}px;">${escapeHtml(item.text)}</div>`;
  }).join("");
  return `<nav class="table-of-contents"><div class="table-of-contents__title">目录</div><div class="table-of-contents__list">${itemsHtml}</div></nav>`;
}

function buildHtmlExportHtml({ title, documentHtml }) {
  const fonts = getCurrentFonts();
  const editorFontStack = buildEditorFontStack(fonts);
  const displayFontStack = buildDisplayFontStack(fonts);

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    :root {
      --color-ink: #0c0a09;
      --color-slate: #4e4e4e;
      --color-stone: #777169;
      --color-canvas: #ffffff;
      --color-canvas-soft: #fafafa;
      --color-surface-soft: #fafafa;
      --color-surface-strong: #f0efed;
      --color-hairline: #e7e5e4;
      --color-hairline-strong: #d6d3d1;
      --color-code-keyword: #7c3aed;
      --color-code-number: #c2410c;
      --color-code-string: #16a34a;
      --color-code-title: #2563eb;
      --color-code-type: #0d9488;
      --color-code-tag: #dc2626;
      --radius-sm: 6px;
      --radius-xl: 16px;
      --font-display: ${displayFontStack};
      --font-editor: ${editorFontStack};
      --font-mono: ${fonts.code};
    }

    ${katexCss}

    * { box-sizing: border-box; }

    body {
      margin: 0;
      color: var(--color-slate);
      background: var(--color-canvas);
      font: 1rem / 1.7 var(--font-editor);
      letter-spacing: 0.16px;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }

    .document {
      width: min(920px, 100%);
      margin: 0 auto;
      padding: 64px 72px;
    }

    h1, h2, h3, h4, h5, h6 {
      line-height: 1.2;
      color: var(--color-ink);
      font-weight: 500;
      font-family: var(--font-display);
      letter-spacing: -0.32px;
      margin: 1.5em 0 0.5em;
    }

    h1 { font-size: 2.5rem; letter-spacing: -0.96px; }
    h2 { font-size: 1.875rem; letter-spacing: -0.36px; }
    h3 { font-size: 1.5rem; letter-spacing: -0.24px; }
    h4 { font-size: 1.25rem; }
    h5 { font-size: 1.125rem; }
    h6 { font-size: 1rem; }

    p { margin: 1em 0; }

    a {
      color: #2563eb;
      text-decoration: none;
    }
    a:hover { text-decoration: underline; }

    ul, ol {
      margin: 1em 0;
      padding-left: 1.5em;
    }

    li { margin: 0.3em 0; }

    ul[data-type="taskList"] {
      padding-left: 1.65em !important;
      list-style: none !important;
    }

    ul[data-type="taskList"] > li {
      display: flex !important;
      flex-direction: row !important;
      flex-wrap: nowrap !important;
      align-items: flex-start !important;
      gap: 0.5em !important;
      margin: 0.25em 0 !important;
      list-style-type: none !important;
      list-style-position: outside !important;
    }

    ul[data-type="taskList"] > li > label {
      flex: 0 0 auto !important;
      order: -1 !important;
      margin: 0.25em 0 0 !important;
      user-select: none !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 1.2em !important;
      height: 1.2em !important;
    }

    ul[data-type="taskList"] > li > label > input[type="checkbox"] {
      width: 1em !important;
      height: 1em !important;
      margin: 0 !important;
      padding: 0 !important;
      accent-color: #3b82f6 !important;
      display: inline-block !important;
      vertical-align: middle !important;
    }

    ul[data-type="taskList"] > li > label > span {
      display: none !important;
    }

    ul[data-type="taskList"] > li::before {
      display: none !important;
      content: none !important;
    }

    ul[data-type="taskList"] > li > div {
      flex: 1 1 auto !important;
      min-width: 0 !important;
      display: block !important;
    }

    ul[data-type="taskList"] > li > div > p {
      margin: 0 !important;
    }

    sup, sub {
      font-size: 0.75em;
      line-height: 0;
      position: relative;
      vertical-align: baseline;
    }
    sup { top: -0.5em; }
    sub { top: 0.25em; }

    blockquote {
      margin: 1em 0;
      padding: 0.5em 1em;
      border-left: 3px solid var(--color-hairline-strong);
      background: var(--color-canvas-soft);
      color: var(--color-stone);
      border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
    }

    code {
      font-family: var(--font-mono);
      font-size: 0.875em;
      background: var(--color-surface-soft);
      padding: 0.15em 0.35em;
      border-radius: 4px;
    }

    pre {
      margin: 1em 0;
      padding: 1em;
      background: var(--color-surface-strong);
      border-radius: var(--radius-sm);
      overflow-x: auto;
    }

    pre code {
      background: none;
      padding: 0;
      font-size: 0.875rem;
      line-height: 1.6;
    }

    .hljs-comment,
    .hljs-quote {
      color: var(--color-stone);
      font-style: italic;
    }

    .hljs-keyword,
    .hljs-selector-tag,
    .hljs-subst {
      color: var(--color-code-keyword);
      font-weight: 600;
    }

    .hljs-number,
    .hljs-literal,
    .hljs-variable,
    .hljs-template-variable,
    .hljs-tag .hljs-attr {
      color: var(--color-code-number);
    }

    .hljs-string,
    .hljs-doctag {
      color: var(--color-code-string);
    }

    .hljs-title,
    .hljs-section,
    .hljs-selector-id {
      color: var(--color-code-title);
    }

    .hljs-type,
    .hljs-class .hljs-title {
      color: var(--color-code-type);
    }

    .hljs-tag,
    .hljs-name,
    .hljs-attribute {
      color: var(--color-code-tag);
    }

    .katex { font: normal 1.21em KaTeX_Main,Times New Roman,serif; line-height: 1.2; text-indent: 0; text-rendering: auto; }
    .katex * { border-color: currentColor; }
    .katex .katex-version:after { content:"0.16.9"; }
    .katex .katex-mathml { position:absolute; clip:rect(1px,1px,1px,1px); padding:0; border:0; height:1px; width:1px; overflow:hidden; }
    .katex .katex-html > .newline { display:block; }
    .katex .base { position:relative; display:inline-block; white-space:nowrap; width:min-content; }
    .katex .strut { display:inline-block; }
    .katex .textbf { font-weight:700; }
    .katex .textit { font-style:italic; }
    .katex .textrm { font-family:KaTeX_Main; }
    .katex .textsf { font-family:KaTeX_SansSerif; }
    .katex .texttt { font-family:KaTeX_Typewriter; }
    .katex .mathnormal { font-family:KaTeX_Math; font-style:italic; }
    .katex .mathit { font-family:KaTeX_Main; font-style:italic; }
    .katex .mathrm { font-style:normal; }
    .katex .mathbf { font-family:KaTeX_Main; font-weight:700; }
    .katex .boldsymbol { font-family:KaTeX_Math; font-weight:700; font-style:italic; }
    .katex .amsrm { font-family:KaTeX_AMS; }
    .katex .mathbb,
    .katex .textbb { font-family:KaTeX_AMS; }
    .katex .mathcal { font-family:KaTeX_Caligraphic; }
    .katex .mathfrak,
    .katex .textfrak { font-family:KaTeX_Fraktur; }
    .katex .mathboldfrak,
    .katex .textboldfrak { font-family:KaTeX_Fraktur; font-weight:700; }
    .katex .mathtt { font-family:KaTeX_Typewriter; }
    .katex .mathscr,
    .katex .textscr { font-family:KaTeX_Script; }
    .katex .mathsf { font-family:KaTeX_SansSerif; }
    .katex .mathboldsf,
    .katex .textboldsf { font-family:KaTeX_SansSerif; font-weight:700; }
    .katex .mathitsf,
    .katex .textitsf { font-family:KaTeX_SansSerif; font-style:italic; }
    .katex .mainrm { font-family:KaTeX_Main; font-style:normal; }
    .katex .vlist-t { display:inline-table; table-layout:fixed; border-collapse:collapse; }
    .katex .vlist-r { display:table-row; }
    .katex .vlist { display:table-cell; vertical-align:bottom; position:relative; }
    .katex .vlist > span { display:block; height:0; position:relative; }
    .katex .vlist > span > span { display:inline-block; position:relative; }
    .katex .vlist > span > .pstrut { overflow:hidden; width:2px; }
    .katex .vlist-t2 { margin-right:-2px; }
    .katex .vlist-s { display:table-cell; vertical-align:bottom; font-size:1px; width:2px; min-width:2px; }
    .katex .vlist a { position:absolute; }
    .katex .katex-html { width:100%; }
    .katex .katex-html .tag { position:absolute; right:0; }
    .katex .msupsub { text-align:left; }
    .katex .mfrac > span > span { text-align:center; }
    .katex .mfrac .frac-line { display:inline-block; width:100%; border-bottom:1px solid; }
    .katex .mfrac .frac-line,
    .katex .overline .overline-line,
    .katex .underline .underline-line,
    .katex .hline,
    .katex .hdashline,
    .katex .rule { min-height:1px; }
    .katex .mspace { display:inline-block; }
    .katex .llap,.katex .rlap,.katex .clap { width:0; position:relative; }
    .katex .llap > .inner,.katex .rlap > .inner,.katex .clap > .inner { position:absolute; }
    .katex .llap > .inner { right:0; }
    .katex .rlap > .inner { left:0; }
    .katex .clap > .inner { left:0; right:0; margin:auto; }
    .katex .llap > .fix,.katex .rlap > .fix,.katex .clap > .fix { display:inline-block; width:0; }
    .katex .katex-html .tag .tag { display:inline-block; }
    .katex .sizing { display:inline-block; }
    .katex .fontsize-ensurer { display:inline-block; }
    .katex .mclose { display:inline-block; }
    .katex .mopen { display:inline-block; }
    .katex .mord { display:inline-block; }
    .katex .mop { display:inline-block; }
    .katex .minner { display:inline-block; }
    .katex .mrel { display:inline-block; }
    .katex .mpunct { display:inline-block; }
    .katex .mspace { display:inline-block; }
    .katex .mbin { display:inline-block; }
    .katex .mord { display:inline-block; }
    .katex .mstyle { display:inline-block; }
    .katex .mfrac { display:inline-block; }
    .katex .msupsub { display:inline-block; }
    .katex .munderover { display:inline-block; }
    .katex .munder { display:inline-block; }
    .katex .mover { display:inline-block; }
    .katex .mtable { display:inline-block; }
    .katex .table { display:inline-table; }
    .katex .table > tbody { display:table-row-group; }
    .katex .table > tbody > tr { display:table-row; }
    .katex .table > tbody > tr > td { display:table-cell; text-align:center; }
    .katex .sqrt > .root { margin-left:.27777778em; margin-right:-.55555556em; }
    .katex .sizing.reset-size1.size1 { font-size:1em; }
    .katex .sizing.reset-size1.size2 { font-size:1.2em; }
    .katex .sizing.reset-size1.size3 { font-size:1.4em; }
    .katex .sizing.reset-size1.size4 { font-size:1.6em; }
    .katex .sizing.reset-size1.size5 { font-size:1.8em; }
    .katex .sizing.reset-size1.size6 { font-size:2em; }
    .katex .sizing.reset-size1.size7 { font-size:2.4em; }
    .katex .sizing.reset-size1.size8 { font-size:2.88em; }
    .katex .sizing.reset-size1.size9 { font-size:3.456em; }
    .katex .sizing.reset-size1.size10 { font-size:4.148em; }
    .katex .sizing.reset-size1.size11 { font-size:4.976em; }
    .katex .sizing.reset-size2.size1 { font-size:.83333333em; }
    .katex .sizing.reset-size2.size2 { font-size:1em; }
    .katex .sizing.reset-size2.size3 { font-size:1.16666667em; }
    .katex .sizing.reset-size2.size4 { font-size:1.33333333em; }
    .katex .sizing.reset-size2.size5 { font-size:1.5em; }
    .katex .sizing.reset-size2.size6 { font-size:1.66666667em; }
    .katex .sizing.reset-size2.size7 { font-size:2em; }
    .katex .sizing.reset-size2.size8 { font-size:2.4em; }
    .katex .sizing.reset-size2.size9 { font-size:2.88em; }
    .katex .sizing.reset-size2.size10 { font-size:3.456em; }
    .katex .sizing.reset-size2.size11 { font-size:4.147em; }
    .katex .sizing.reset-size3.size1 { font-size:.71428571em; }
    .katex .sizing.reset-size3.size2 { font-size:.85714286em; }
    .katex .sizing.reset-size3.size3 { font-size:1em; }
    .katex .sizing.reset-size3.size4 { font-size:1.14285714em; }
    .katex .sizing.reset-size3.size5 { font-size:1.28571429em; }
    .katex .sizing.reset-size3.size6 { font-size:1.42857143em; }
    .katex .sizing.reset-size3.size7 { font-size:1.71428571em; }
    .katex .sizing.reset-size3.size8 { font-size:2.05714286em; }
    .katex .sizing.reset-size3.size9 { font-size:2.46857143em; }
    .katex .sizing.reset-size3.size10 { font-size:2.96228571em; }
    .katex .sizing.reset-size3.size11 { font-size:3.55474286em; }
    .katex .sizing.reset-size4.size1 { font-size:.625em; }
    .katex .sizing.reset-size4.size2 { font-size:.75em; }
    .katex .sizing.reset-size4.size3 { font-size:.875em; }
    .katex .sizing.reset-size4.size4 { font-size:1em; }
    .katex .sizing.reset-size4.size5 { font-size:1.125em; }
    .katex .sizing.reset-size4.size6 { font-size:1.25em; }
    .katex .sizing.reset-size4.size7 { font-size:1.5em; }
    .katex .sizing.reset-size4.size8 { font-size:1.8em; }
    .katex .sizing.reset-size4.size9 { font-size:2.16em; }
    .katex .sizing.reset-size4.size10 { font-size:2.592em; }
    .katex .sizing.reset-size4.size11 { font-size:3.1104em; }
    .katex .sizing.reset-size5.size1 { font-size:.55555556em; }
    .katex .sizing.reset-size5.size2 { font-size:.66666667em; }
    .katex .sizing.reset-size5.size3 { font-size:.77777778em; }
    .katex .sizing.reset-size5.size4 { font-size:.88888889em; }
    .katex .sizing.reset-size5.size5 { font-size:1em; }
    .katex .sizing.reset-size5.size6 { font-size:1.11111111em; }
    .katex .sizing.reset-size5.size7 { font-size:1.33333333em; }
    .katex .sizing.reset-size5.size8 { font-size:1.6em; }
    .katex .sizing.reset-size5.size9 { font-size:1.92em; }
    .katex .sizing.reset-size5.size10 { font-size:2.304em; }
    .katex .sizing.reset-size5.size11 { font-size:2.7648em; }
    .katex .sizing.reset-size6.size1 { font-size:.5em; }
    .katex .sizing.reset-size6.size2 { font-size:.6em; }
    .katex .sizing.reset-size6.size3 { font-size:.7em; }
    .katex .sizing.reset-size6.size4 { font-size:.8em; }
    .katex .sizing.reset-size6.size5 { font-size:.9em; }
    .katex .sizing.reset-size6.size6 { font-size:1em; }
    .katex .sizing.reset-size6.size7 { font-size:1.2em; }
    .katex .sizing.reset-size6.size8 { font-size:1.44em; }
    .katex .sizing.reset-size6.size9 { font-size:1.728em; }
    .katex .sizing.reset-size6.size10 { font-size:2.074em; }
    .katex .sizing.reset-size6.size11 { font-size:2.488em; }
    .katex .sizing.reset-size7.size1 { font-size:.41666667em; }
    .katex .sizing.reset-size7.size2 { font-size:.5em; }
    .katex .sizing.reset-size7.size3 { font-size:.58333333em; }
    .katex .sizing.reset-size7.size4 { font-size:.66666667em; }
    .katex .sizing.reset-size7.size5 { font-size:.75em; }
    .katex .sizing.reset-size7.size6 { font-size:.83333333em; }
    .katex .sizing.reset-size7.size7 { font-size:1em; }
    .katex .sizing.reset-size7.size8 { font-size:1.2em; }
    .katex .sizing.reset-size7.size9 { font-size:1.44em; }
    .katex .sizing.reset-size7.size10 { font-size:1.728em; }
    .katex .sizing.reset-size7.size11 { font-size:2.074em; }
    .katex .sizing.reset-size8.size1 { font-size:.34722222em; }
    .katex .sizing.reset-size8.size2 { font-size:.41666667em; }
    .katex .sizing.reset-size8.size3 { font-size:.48611111em; }
    .katex .sizing.reset-size8.size4 { font-size:.55555556em; }
    .katex .sizing.reset-size8.size5 { font-size:.625em; }
    .katex .sizing.reset-size8.size6 { font-size:.69444444em; }
    .katex .sizing.reset-size8.size7 { font-size:.83333333em; }
    .katex .sizing.reset-size8.size8 { font-size:1em; }
    .katex .sizing.reset-size8.size9 { font-size:1.2em; }
    .katex .sizing.reset-size8.size10 { font-size:1.44em; }
    .katex .sizing.reset-size8.size11 { font-size:1.728em; }
    .katex .sizing.reset-size9.size1 { font-size:.28935185em; }
    .katex .sizing.reset-size9.size2 { font-size:.34722222em; }
    .katex .sizing.reset-size9.size3 { font-size:.40509259em; }
    .katex .sizing.reset-size9.size4 { font-size:.46296296em; }
    .katex .sizing.reset-size9.size5 { font-size:.52083333em; }
    .katex .sizing.reset-size9.size6 { font-size:.5787037em; }
    .katex .sizing.reset-size9.size7 { font-size:.69444444em; }
    .katex .sizing.reset-size9.size8 { font-size:.83333333em; }
    .katex .sizing.reset-size9.size9 { font-size:1em; }
    .katex .sizing.reset-size9.size10 { font-size:1.2em; }
    .katex .sizing.reset-size9.size11 { font-size:1.44em; }
    .katex .sizing.reset-size10.size1 { font-size:.24107143em; }
    .katex .sizing.reset-size10.size2 { font-size:.28928571em; }
    .katex .sizing.reset-size10.size3 { font-size:.3375em; }
    .katex .sizing.reset-size10.size4 { font-size:.38571429em; }
    .katex .sizing.reset-size10.size5 { font-size:.43392857em; }
    .katex .sizing.reset-size10.size6 { font-size:.48214286em; }
    .katex .sizing.reset-size10.size7 { font-size:.57857143em; }
    .katex .sizing.reset-size10.size8 { font-size:.69428571em; }
    .katex .sizing.reset-size10.size9 { font-size:.83314286em; }
    .katex .sizing.reset-size10.size10 { font-size:1em; }
    .katex .sizing.reset-size10.size11 { font-size:1.2em; }
    .katex .sizing.reset-size11.size1 { font-size:.20089286em; }
    .katex .sizing.reset-size11.size2 { font-size:.24107143em; }
    .katex .sizing.reset-size11.size3 { font-size:.28125em; }
    .katex .sizing.reset-size11.size4 { font-size:.32142857em; }
    .katex .sizing.reset-size11.size5 { font-size:.36160714em; }
    .katex .sizing.reset-size11.size6 { font-size:.40178571em; }
    .katex .sizing.reset-size11.size7 { font-size:.48214286em; }
    .katex .sizing.reset-size11.size8 { font-size:.57857143em; }
    .katex .sizing.reset-size11.size9 { font-size:.69428571em; }
    .katex .sizing.reset-size11.size10 { font-size:.83314286em; }
    .katex .sizing.reset-size11.size11 { font-size:1em; }
    .katex .delim-sizing { display:inline-block; }
    .katex .delim-sizing .delim { display:inline-block; }
    .katex .delim-sizing .delim1 { display:inline-block; }
    .katex .delim-sizing .delim2 { display:inline-block; }
    .katex .delim-sizing .delim3 { display:inline-block; }
    .katex .delim-sizing .delim4 { display:inline-block; }
    .katex .katex-html .tag { display:inline-block; }

    hr {
      margin: 2em 0;
      border: none;
      border-top: 1px solid var(--color-hairline);
    }

    table {
      width: max-content;
      min-width: 100%;
      border-collapse: collapse;
      margin: 1em 0;
      font-size: 0.875rem;
    }

    .tableWrapper {
      max-width: 100%;
      overflow-x: auto;
    }

    th, td {
      border: 1px solid var(--color-hairline);
      padding: 0.5em 0.75em;
      text-align: left;
    }

    th {
      background: var(--color-canvas-soft);
      font-weight: 600;
      color: var(--color-ink);
    }

    tr:nth-child(even) {
      background: var(--color-canvas-soft);
    }

    img {
      max-width: 100%;
      height: auto;
      border-radius: var(--radius-sm);
    }

    video {
      max-width: 100%;
      height: auto;
      border-radius: var(--radius-sm);
    }

    .video-node {
      max-width: 100%;
      margin: 16px auto;
    }

    .video-node video,
    .video-node img {
      display: block;
      max-width: 100%;
      height: auto;
      margin: 0 auto;
    }

    .mermaid-diagram {
      width: 100%;
      margin: 18px 0;
      overflow: visible;
    }

    .mermaid-diagram__viewport {
      min-height: 104px;
      padding: 16px;
      overflow: auto;
      border: 1px solid var(--color-hairline-strong);
      border-radius: 12px;
      background: var(--color-surface-soft);
    }

    .mermaid-diagram__content {
      width: 100% !important;
      min-width: 0 !important;
      display: flex !important;
      justify-content: center !important;
      align-items: flex-start !important;
    }

    .mermaid-diagram svg {
      display: block;
      width: auto !important;
      max-width: 100% !important;
      height: auto !important;
    }

    .mermaid-diagram img {
      display: block !important;
      max-width: 100% !important;
      height: auto !important;
      margin: 0 auto !important;
    }

    .mindmap-diagram {
      width: 100%;
      margin: 16px 0;
      overflow: visible;
    }

    .mindmap-diagram__viewport {
      height: auto !important;
      overflow: visible !important;
      border: 0 !important;
      border-radius: 0;
      padding: 10px 0;
    }

    .mindmap-diagram__content {
      width: 100% !important;
      min-width: 0 !important;
      display: flex !important;
      justify-content: center !important;
      align-items: flex-start !important;
    }

    .mindmap-diagram img {
      display: block !important;
      border: 0 !important;
      border-radius: 0 !important;
      max-width: 100% !important;
      height: auto !important;
      margin: 0 auto !important;
    }

    .svg-diagram {
      width: min(100%, var(--svg-scale-width, 100%));
      margin: 16px 0;
      overflow: visible;
    }

    .svg-diagram__viewport,
    .svg-diagram__content {
      width: 100% !important;
      overflow: visible !important;
    }

    .svg-diagram svg {
      display: block !important;
      max-width: 100% !important;
      height: auto !important;
      margin: 0 auto !important;
    }

    .callout {
      display: flex;
      flex-direction: row;
      align-items: flex-start;
      padding: 12px 16px;
      border-radius: 12px;
      margin: 16px 0;
      border-left: 4px solid currentColor;
      gap: 12px;
    }

    .callout__icon {
      flex-shrink: 0;
      margin-top: 2px;
      width: 18px;
      height: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .callout__icon svg {
      display: block;
      width: 18px;
      height: 18px;
      stroke-width: 2;
      stroke: currentColor;
      fill: none;
    }

    .callout__content {
      flex: 1;
      min-width: 0;
    }

    .callout__title {
      font-weight: 600;
      font-size: 14px;
      line-height: 1.4;
      margin-bottom: 4px;
    }

    .callout p {
      margin: 0;
      font-size: 14px;
      opacity: 0.8;
    }

    .callout--note { background: rgba(59, 130, 246, 0.1); border-color: #3b82f6; color: #3b82f6; }
    .callout--tip { background: rgba(34, 197, 94, 0.1); border-color: #22c55e; color: #22c55e; }
    .callout--important { background: rgba(168, 85, 247, 0.1); border-color: #a855f7; color: #a855f7; }
    .callout--warning { background: rgba(249, 115, 22, 0.1); border-color: #f97316; color: #f97316; }
    .callout--caution { background: rgba(239, 68, 68, 0.1); border-color: #ef4444; color: #ef4444; }

    [data-type="details"] {
      display: flex;
      align-items: flex-start;
      border: none;
      margin: 8px 0;
      overflow: visible;
    }

    [data-type="details"] > button {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      width: 28px;
      height: 1.7em;
      min-height: 0;
      padding: 0;
      border: none;
      background: transparent;
      cursor: pointer;
      font-size: inherit;
      font-weight: inherit;
      line-height: 1.7;
      text-align: left;
      color: var(--color-ink);
    }

    [data-type="details"] > button::before {
      content: "▶";
      display: inline-block;
      font-size: 0.7rem;
      transition: transform 0.2s;
      color: var(--color-slate);
    }

    [data-type="details"].is-open > button::before {
      transform: rotate(90deg);
    }

    [data-type="details"] > div {
      flex: 1;
      padding: 0;
    }

    [data-type="details"]:not(.is-open) > div > [data-type="detailsContent"] {
      display: none;
    }

    [data-type="details"] [data-type="detailsContent"][hidden] {
      display: none;
    }

    [data-type="details"] > div > summary {
      display: block;
      padding: 0;
      background: transparent;
      border: none;
      font-weight: 700;
      line-height: 1.7;
      min-height: 0;
      list-style: none;
      cursor: default;
    }

    [data-type="details"] > div > summary::marker,
    [data-type="details"] > div > summary::-webkit-details-marker {
      content: none;
      display: none;
    }

    [data-type="detailsContent"] {
      padding: 8px 0;
    }

    .table-of-contents {
      display: grid;
      gap: 8px;
      margin: 1em 0;
      padding: 12px;
      border: 1px solid var(--color-hairline);
      border-radius: var(--radius-sm);
      background: var(--color-canvas-soft);
    }

    .table-of-contents__title {
      color: var(--color-ink);
      font-size: 0.9rem;
      font-weight: 600;
    }

    .table-of-contents__list {
      display: grid;
      gap: 2px;
    }

    .table-of-contents__item {
      min-height: 28px;
      border: 0;
      background: transparent;
      color: var(--color-slate);
      padding: 4px 6px;
      text-align: left;
      white-space: normal;
      font-size: 0.875rem;
    }

    .table-of-contents__item:hover {
      background: var(--color-canvas);
      color: var(--color-ink);
    }

    @media (max-width: 768px) {
      .document {
        padding: 24px;
      }
    }
  </style>
</head>
<body>
  <main class="document">
    ${documentHtml}
  </main>
  <script>
    document.addEventListener("click", function(e) {
      var btn = e.target.closest('[data-type="details"] > button');
      if (btn) {
        var details = btn.parentElement;
        details.classList.toggle("is-open");
        var content = details.querySelector('[data-type="detailsContent"]');
        if (content) {
          content.toggleAttribute("hidden");
        }
      }
    });
  </script>
</body>
</html>`;
}

function escapeHtml(text) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
  return String(text).replace(/[&<>"']/g, (m) => map[m]);
}

