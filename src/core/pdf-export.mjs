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

export function sanitizePdfFileName(name) {
  return name.replace(/[\\/:*?"<>|]/g, "_").trim() || "PME";
}

export function buildPdfExportHtml({ title, documentHtml, options }) {
  const fonts = getCurrentFonts();
  const editorFontStack = buildEditorFontStack(fonts);
  const displayFontStack = buildDisplayFontStack(fonts);
  const pageSize = `${options.paper || "A4"} ${options.orientation || "portrait"}`;
  const titleHtml = options.includeTitle ? `<h1 class="pdf-title">${escapeHtml(title)}</h1>` : "";
  
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)} - PDF</title>
  <style>
    :root {
      --color-ink: #0c0a09;
      --color-slate: #4e4e4e;
      --color-stone: #777169;
      --color-canvas: #ffffff;
      --color-canvas-soft: #ffffff;
      --color-surface-soft: #ffffff;
      --color-surface-strong: #f8f8f8;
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
    
    @page {
      size: ${pageSize};
      margin: 2cm 2.5cm;
    }
    
    * { box-sizing: border-box; }

    /* WebView2 系统打印对话框默认不打印背景色（callout、高亮、表头底色会全部丢失），
       body 级 print-color-adjust 继承在该场景不可靠，必须强制到所有元素 */
    * {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    /* KaTeX 用 clip 隐藏 .katex-mathml（MathML 无障碍副本），
       打印分页渲染时 clip 失效会导致公式重复显示两次（左 HTML 右 MathML） */
    .katex-mathml {
      display: none !important;
    }
    
    body {
      margin: 0;
      color: var(--color-slate);
      background: var(--color-canvas);
      font: 1rem / 1.7 var(--font-editor);
      letter-spacing: 0.16px;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    
    .pdf-document {
      width: min(920px, 100%);
      margin: 0 auto;
      padding: 32px 0 32px;
      background: var(--color-canvas);
    }
    
    .pdf-title {
      font-size: 2.5rem;
      font-weight: 300;
      letter-spacing: -0.96px;
      line-height: 1.2;
      color: var(--color-ink);
      font-family: var(--font-display);
      margin: 0 0 22px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--color-hairline-strong);
    }
    
    h1, h2, h3, h4, h5, h6 {
      line-height: 1.2;
      color: var(--color-ink);
      font-weight: 500;
      font-family: var(--font-display);
      letter-spacing: -0.32px;
      break-after: avoid;
    }
    
    h1 {
      font-size: 2.5rem;
      letter-spacing: -0.96px;
    }
    
    h2 {
      font-size: 1.875rem;
      letter-spacing: -0.36px;
    }
    
    h3 {
      font-size: 1.5rem;
      letter-spacing: -0.24px;
    }

    h4 { font-size: 1.25rem; }
    h5 { font-size: 1.125rem; }
    h6 { font-size: 1rem; }
    
    p {
      margin: 0.6em 0;
    }
    
    p[data-indent="1"] { padding-left: 2em; }
    p[data-indent="2"] { padding-left: 4em; }
    p[data-indent="3"] { padding-left: 6em; }
    p[data-indent="4"] { padding-left: 8em; }
    p[data-indent="5"] { padding-left: 10em; }
    
    ul, ol {
      margin: 0.6em 0;
      padding-left: 1.65em;
      break-inside: avoid;
    }
    
    ol[data-type="roman"] { list-style-type: upper-roman; }
    ol[data-type="roman-lower"] { list-style-type: lower-roman; }
    ol[data-type="alpha"] { list-style-type: lower-alpha; }
    ol[data-type="alpha-upper"] { list-style-type: upper-alpha; }
    
    li {
      margin: 0.25em 0;
    }
    
    li > p {
      margin: 0;
    }
    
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
      margin-left: 0;
      border-left: 2px solid var(--color-hairline-strong);
      padding-left: 16px;
      color: var(--color-stone);
      font-style: italic;
      break-inside: avoid;
    }
    
    hr {
      margin: 32px 0;
      border: 0;
      border-top: 1px solid var(--color-hairline);
    }
    
    :not(pre) > code {
      border: 1px solid var(--color-hairline);
      border-radius: var(--radius-sm);
      background: var(--color-surface-soft);
      padding: 0.15em 0.4em;
      color: var(--color-ink);
      font-family: var(--font-mono);
      font-size: 0.9em;
    }
    
    a {
      color: var(--color-ink);
      text-decoration: underline;
      text-decoration-color: var(--color-hairline-strong);
      text-underline-offset: 0.2em;
    }
    
    .code-block-wrapper {
      border-radius: var(--radius-xl);
      border: 1px solid var(--color-hairline);
      overflow: hidden;
      margin: 16px 0;
      break-inside: avoid;
    }
    
    pre {
      padding: 20px 24px;
      background: var(--color-canvas-soft);
      color: var(--color-ink);
      overflow: auto;
      margin: 0;
      border-radius: 0;
      white-space: pre-wrap;
      break-inside: avoid;
    }
    
    pre code {
      font-family: var(--font-mono);
      font-size: 0.9rem;
      line-height: 1.6;
    }
    
    .hljs-comment, .hljs-quote {
      color: var(--color-stone);
      font-style: italic;
    }
    
    .hljs-keyword, .hljs-selector-tag, .hljs-subst {
      color: var(--color-code-keyword);
      font-weight: 600;
    }
    
    .hljs-number, .hljs-literal, .hljs-variable, .hljs-template-variable, .hljs-tag .hljs-attr {
      color: var(--color-code-number);
    }
    
    .hljs-string, .hljs-doctag {
      color: var(--color-code-string);
    }
    
    .hljs-title, .hljs-section, .hljs-selector-id {
      color: var(--color-code-title);
    }
    
    .hljs-type, .hljs-class .hljs-title {
      color: var(--color-code-type);
    }
    
    .hljs-tag, .hljs-name, .hljs-attribute {
      color: var(--color-code-tag);
    }
    
    img {
      max-width: 100%;
      height: auto;
      border: 1px solid var(--color-hairline);
      border-radius: var(--radius-xl);
      break-inside: avoid;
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

    .pdf-avoid-split {
      break-inside: avoid;
      page-break-inside: avoid;
    }

    img.pdf-fit-single-page {
      max-height: 760px;
      width: auto;
      object-fit: contain;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .pdf-allow-split {
      break-inside: auto;
      page-break-inside: auto;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
      margin: 24px 0;
      break-inside: avoid;
    }
    
    th, td {
      position: relative;
      min-width: 80px;
      border: 1px solid var(--color-hairline);
      padding: 8px 12px;
      line-height: 1.5;
      vertical-align: top;
      font-family: var(--font-editor);
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    
    th {
      background: var(--color-surface-strong);
      font-weight: 500;
      color: var(--color-ink);
    }
    
    .tableWrapper {
      max-width: 100%;
      overflow: hidden;
    }
    
    .mermaid-diagram {
      width: 100%;
      margin: 16px 0;
      overflow: visible;
    }
    
    .mermaid-diagram__viewport {
      height: auto !important;
      overflow: visible !important;
      border: 0 !important;
      border-radius: 0;
      padding: 10px 0;
    }
    
    .mermaid-diagram__content {
      width: 100% !important;
      min-width: 0 !important;
      display: flex !important;
      justify-content: center !important;
      align-items: flex-start !important;
    }
    
    .mermaid-diagram svg {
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
    }

    [data-type="details"] > div > summary::marker,
    [data-type="details"] > div > summary::-webkit-details-marker {
      content: none;
      display: none;
    }

    [data-type="detailsContent"] {
      padding: 8px 0;
    }
    
    ${katexCss}
    .katex-display { overflow: visible; }
    .katex { font-family: KaTeX_Main, ${fonts.english}; }
    .tiptap-mathematics-render { display: inline; }
    .tiptap-mathematics-render[data-type="block-math"] { 
      display: block; 
      margin: 18px 0;
      text-align: center;
      overflow-x: auto;
    }
    
    .table-of-contents {
      display: grid;
      gap: 8px;
      margin: 1em 0;
      padding: 12px;
      border: 1px solid var(--color-hairline);
      border-radius: var(--radius-xl);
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
    
    @media print {
      @page { margin: 2cm 2.5cm; }
      body {
        margin: 0;
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
      }
      .pdf-document {
        padding: 32px 0 32px;
        margin: 0 auto;
        width: min(920px, 100%);
      }
      header, footer { display: none !important; }
      .heading-collapse-toggle { display: none !important; }
      /* 浅灰 #e7e5e4 在物理打印机上几乎不可见，打印时加深表格线 */
      th, td { border-color: #9ca3af !important; }
      /* 防御性重申任务列表布局：勾选框与文字必须同行左右排列 */
      ul[data-type="taskList"] > li {
        display: flex !important;
        flex-direction: row !important;
        flex-wrap: nowrap !important;
        align-items: flex-start !important;
        gap: 0.5em !important;
      }
      ul[data-type="taskList"] > li > label {
        display: inline-flex !important;
        flex: 0 0 auto !important;
        width: 1.2em !important;
        height: 1.2em !important;
        margin: 0.25em 0 0 !important;
      }
      ul[data-type="taskList"] > li > label > input[type="checkbox"] {
        display: inline-block !important;
        width: 1em !important;
        height: 1em !important;
        margin: 0 !important;
      }
      ul[data-type="taskList"] > li > label > span { display: none !important; }
      ul[data-type="taskList"] > li > div {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        display: block !important;
      }
    }
  </style>
</head>
<body>
  <main class="pdf-document">
    ${titleHtml}
    ${documentHtml}
  </main>
</body>
</html>`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
