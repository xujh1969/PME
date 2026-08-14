import { buildMindMapStaticSvg, getStaticMindMapDimensions } from "../core/mindmap-data.mjs";

export async function loadLocalImageResource(source) {
  const { invoke } = await import("@tauri-apps/api/core");
  const result = await invoke("read_binary_file_path", { filePath: source });
  
  let mimeType = result.mimeType || "application/octet-stream";
  if (mimeType === "application/octet-stream") {
    const ext = source.split(".").pop().toLowerCase();
    const mimeTypes = {
      mp4: "video/mp4",
      webm: "video/webm",
      ogg: "video/ogg",
      mov: "video/quicktime",
      avi: "video/x-msvideo",
    };
    if (mimeTypes[ext]) {
      mimeType = mimeTypes[ext];
    }
  }
  
  return new Blob([new Uint8Array(result.bytes)], { type: mimeType });
}

export function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printPdfHtml(html, onPrintError) {
  document.querySelectorAll('.pdf-print-frame').forEach(f => f.remove());
  
  const frame = document.createElement("iframe");
  frame.className = "pdf-print-frame";
  frame.setAttribute("aria-hidden", "true");
  frame.style.position = "absolute";
  frame.style.top = "-9999px";
  frame.style.width = "100%";
  document.body.appendChild(frame);

  const frameWindow = frame.contentWindow;
  const frameDocument = frame.contentDocument || frameWindow?.document;
  if (!frameWindow || !frameDocument) {
    frame.remove();
    onPrintError?.();
    return;
  }

  let printed = false;
  const cleanup = () => {
    try {
      frame.remove();
    } catch (e) {}
  };

  const doPrint = () => {
    if (printed) return;
    printed = true;
    try {
      frameWindow.focus();
      frameWindow.print();
    } catch (e) {
      cleanup();
      onPrintError?.();
    }
  };

  frameWindow.onafterprint = cleanup;
  window.setTimeout(cleanup, 10000);
  
  frameDocument.open();
  frameDocument.write(html);
  frameDocument.close();
  
  frame.onload = () => {
    frameWindow.setTimeout(doPrint, 500);
  };
  
  frameWindow.setTimeout(doPrint, 1000);
}

export function waitForNextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

export function waitForMilliseconds(milliseconds) {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

export async function getPrintableDocumentHtml(doc, { inlineImages = true } = {}) {
  const documentElement = document.querySelector("#tiptapEditor .ProseMirror");
  if (!documentElement) {
    return "";
  }

  const sourceTableWidths = getPrintableSourceTableWidths(documentElement);
  const clone = documentElement.cloneNode(true);
  clone.querySelectorAll(".mermaid-diagram__controls").forEach((element) => element.remove());
  clone.querySelectorAll(".video-node__controls").forEach((element) => element.remove());
  clone.querySelectorAll(".ProseMirror-selectednode").forEach((element) => {
    element.classList.remove("ProseMirror-selectednode");
  });
  await prepareMermaidDiagramsForPrint(clone);
  prepareSvgDiagramsForPrint(clone);
  await prepareMindMapsForPrint(clone);
  await prepareVideosForPrint(clone);
  cleanupMathElementsForPrint(clone);
  if (inlineImages) {
    await inlinePrintableImages(clone);
  }
  if (doc) {
    renderTableOfContentsForPrint(clone, doc);
  }
  if (inlineImages) {
    fitPrintableTableWidths(clone, 600, sourceTableWidths);
  }
  markPrintableImagesForPagination(clone);
  return clone.innerHTML;
}

export function fitPrintableTableWidths(root, availableWidth, sourceTableWidths = []) {
  if (!Number.isFinite(availableWidth) || availableWidth <= 0) return;

  root.querySelectorAll("table").forEach((table, tableIndex) => {
    const columns = [...table.querySelectorAll("colgroup col")];
    if (!columns.length) return;

    const sourceTableWidth = getPrintableTableSourceWidth(table, sourceTableWidths[tableIndex]);
    table.style.width = "";
    table.style.minWidth = "";

    const widths = columns.map((column) => parsePixelWidth(column.style.width));
    const hasPositiveWidth = widths.some((width) => width !== null);
    if (!hasPositiveWidth) return;

    columns.forEach((column, index) => {
      if (widths[index] === null) {
        column.style.width = "";
      }
    });

    const percentages = getPrintableColumnPercentages(widths, availableWidth, sourceTableWidth);
    if (!percentages) return;

    columns.forEach((column, index) => {
      column.style.width = `${formatPercentage(percentages[index])}%`;
    });
  });
}

function getPrintableColumnPercentages(widths, availableWidth, sourceTableWidth) {
  const autoColumnCount = widths.filter((width) => width === null).length;
  const positiveTotal = widths.reduce((sum, width) => sum + (width ?? 0), 0);
  if (autoColumnCount === 0) {
    return positiveTotal > availableWidth
      ? widths.map((width) => width / positiveTotal * 100)
      : null;
  }

  if (sourceTableWidth > positiveTotal) {
    const usedPercentage = positiveTotal / sourceTableWidth * 100;
    const autoPercentage = Math.max(0, 100 - usedPercentage) / autoColumnCount;
    return widths.map((width) => width === null ? autoPercentage : width / sourceTableWidth * 100);
  }

  const autoColumnWidth = Math.min(120, availableWidth / widths.length);
  const reservedAutoWidth = autoColumnWidth * autoColumnCount;
  if (positiveTotal + reservedAutoWidth <= availableWidth) {
    return null;
  }

  const availablePositiveWidth = Math.max(0, availableWidth - reservedAutoWidth);
  const positiveScale = positiveTotal > 0 ? availablePositiveWidth / positiveTotal : 0;
  const fittedWidths = widths.map((width) => width === null ? autoColumnWidth : width * positiveScale);
  const fittedTotal = fittedWidths.reduce((sum, width) => sum + width, 0);
  return fittedWidths.map((width) => width / fittedTotal * 100);
}

function parsePixelWidth(value) {
  const match = String(value).trim().match(/^(\d+(?:\.\d+)?)px$/i);
  const width = match ? Number(match[1]) : 0;
  return Number.isFinite(width) && width > 0 ? width : null;
}

function getPrintableSourceTableWidths(root) {
  return [...root.querySelectorAll("table")].map((table) => getPrintableTableSourceWidth(table));
}

function getPrintableTableSourceWidth(table, measuredWidth = 0) {
  return getPositiveNumber(measuredWidth)
    || parsePixelWidth(table.style.width)
    || getNumericElementWidth(table)
    || 0;
}

function getNumericElementWidth(element) {
  const width = element.offsetWidth || 0;
  return getPositiveNumber(width);
}

function getPositiveNumber(value) {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function formatPercentage(value) {
  return Number(value.toFixed(4));
}

function prepareSvgDiagramsForPrint(root) {
  root.querySelectorAll(".svg-diagram").forEach((diagram) => {
    const svg = diagram.querySelector("svg");
    if (!svg) return;
    const dimensions = getSvgPrintDimensions(svg, 600, 760);
    if (!svg.getAttribute("viewBox")) {
      svg.setAttribute("viewBox", `0 0 ${dimensions.sourceWidth} ${dimensions.sourceHeight}`);
    }
    svg.setAttribute("width", String(dimensions.targetWidth));
    svg.setAttribute("height", String(dimensions.targetHeight));
    const scale = normalizeSvgPrintScale(diagram.getAttribute("data-pme-scale") || diagram.dataset?.pmeScale);
    diagram.style.setProperty("--svg-scale-width", `${scale}%`);
    diagram.style.width = `min(100%, ${scale}%)`;
    svg.style.width = `${dimensions.targetWidth}px`;
    svg.style.maxWidth = "100%";
    svg.style.height = "auto";
    svg.style.display = "block";
    svg.style.margin = "0 auto";
    diagram.classList.add(dimensions.targetHeight <= 760 ? "pdf-avoid-split" : "pdf-allow-split");
  });
}

function normalizeSvgPrintScale(scale) {
  const value = Number.parseInt(scale, 10);
  return [25, 50, 75, 100, 125, 150].includes(value) ? value : 100;
}

async function prepareMermaidDiagramsForPrint(root) {
  const diagrams = root.querySelectorAll(".mermaid-diagram");
  const promises = [];

  diagrams.forEach((diagram) => {
    const viewport = diagram.querySelector(".mermaid-diagram__viewport");
    const content = diagram.querySelector(".mermaid-diagram__content");
    const svg = content?.querySelector("svg");

    if (viewport) {
      viewport.style.height = "auto";
      viewport.style.overflow = "visible";
      viewport.style.transform = "none";
    }

    if (content) {
      content.style.width = "100%";
      content.style.minWidth = "0";
      content.style.transform = "none";
    }

    if (svg) {
      const promise = new Promise((resolve) => {
        const pageMaxWidth = 600;
        const pageMaxHeight = 760;
        const displayScale = diagram.getAttribute("data-pme-scale") || diagram.dataset?.pmeScale;
        const {
          sourceWidth: svgWidth,
          sourceHeight: svgHeight,
          targetWidth,
          targetHeight,
        } = getMermaidPrintDimensions(svg, displayScale, pageMaxWidth, pageMaxHeight);

        if (!svg.getAttribute("viewBox")) {
          svg.setAttribute("viewBox", `0 0 ${svgWidth} ${svgHeight}`);
        }

        const dpr = 2;

        try {
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          canvas.width = targetWidth * dpr;
          canvas.height = targetHeight * dpr;
          ctx.scale(dpr, dpr);

          const svgData = new XMLSerializer().serializeToString(svg);
          const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
          const url = URL.createObjectURL(svgBlob);

          const img = new Image();
          const timeout = setTimeout(() => {
            URL.revokeObjectURL(url);
            fallbackToSvg(svg, content, svgWidth, svgHeight, targetWidth, targetHeight);
            resolve();
          }, 5000);

          img.onload = () => {
            clearTimeout(timeout);
            try {
              ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
              URL.revokeObjectURL(url);

              const dataUrl = canvas.toDataURL("image/png");
              const imgElement = document.createElement("img");
              imgElement.src = dataUrl;
              imgElement.setAttribute("width", targetWidth);
              imgElement.setAttribute("height", targetHeight);
              imgElement.style.width = `${targetWidth}px`;
              imgElement.style.maxWidth = "100%";
              imgElement.style.height = "auto";
              imgElement.style.borderRadius = "8px";

              content.innerHTML = "";
              content.appendChild(imgElement);
            } catch {
              fallbackToSvg(svg, content, svgWidth, svgHeight, targetWidth, targetHeight);
            }
            resolve();
          };
          img.onerror = () => {
            clearTimeout(timeout);
            URL.revokeObjectURL(url);
            fallbackToSvg(svg, content, svgWidth, svgHeight, targetWidth, targetHeight);
            resolve();
          };
          img.src = url;
        } catch {
          fallbackToSvg(svg, content, svgWidth, svgHeight, targetWidth, targetHeight);
          resolve();
        }
      });
      promises.push(promise);
    }
  });

  await Promise.all(promises);
}

export async function prepareVideosForPrint(root) {
  const videos = [...root.querySelectorAll("video")];
  await Promise.all(videos.map(async (video) => {
    const source = video.currentSrc || video.getAttribute("src") || video.querySelector("source")?.getAttribute("src");
    if (!source) {
      return;
    }

    try {
      const poster = await renderVideoPosterForPrint(source, video);
      const scale = video.getAttribute("data-pme-scale")
        || video.closest(".video-node")?.getAttribute("data-pme-scale");
      const dimensions = getVideoPrintDimensions(poster.width, poster.height, scale, 600);
      const image = document.createElement("img");
      image.src = poster.dataUrl;
      image.setAttribute("width", String(dimensions.width));
      image.setAttribute("height", String(dimensions.height));
      image.setAttribute("data-pme-scale", String(normalizeVideoPrintScale(scale)));
      image.style.width = `${dimensions.width}px`;
      image.style.maxWidth = "100%";
      image.style.height = "auto";
      image.style.display = "block";
      image.style.margin = "0 auto";
      image.style.borderRadius = "6px";
      video.replaceWith(image);
    } catch (error) {
      console.warn("Failed to export video poster", error);
    }
  }));
}

async function renderVideoPosterForPrint(source, originalVideo) {
  const video = await loadVideoForPoster(source);
  const sourceWidth = video.videoWidth || originalVideo.videoWidth || getNumericAttribute(originalVideo, "width") || 640;
  const sourceHeight = video.videoHeight || originalVideo.videoHeight || Math.round(sourceWidth * 9 / 16);
  const dimensions = getVideoPrintDimensions(sourceWidth, sourceHeight, 100, 600);
  const width = dimensions.width;
  const height = dimensions.height;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas is unavailable.");
  }
  canvas.width = width * 2;
  canvas.height = height * 2;
  context.scale(2, 2);
  context.fillStyle = "#111827";
  context.fillRect(0, 0, width, height);
  context.drawImage(video, 0, 0, width, height);
  return {
    dataUrl: canvas.toDataURL("image/png"),
    width,
    height,
  };
}

function loadVideoForPoster(source) {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const cleanup = () => {
      clearTimeout(timeout);
    };
    const finish = () => {
      cleanup();
      resolve(video);
    };
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("Video poster capture timed out."));
    }, 5000);

    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.crossOrigin = "anonymous";
    video.addEventListener("loadeddata", () => {
      try {
        video.currentTime = Math.min(0.1, video.duration || 0);
      } catch {
        finish();
      }
    }, { once: true });
    video.addEventListener("seeked", finish, { once: true });
    video.addEventListener("error", () => {
      cleanup();
      reject(new Error("Failed to load video poster."));
    }, { once: true });
    video.src = source;
    video.load();
  });
}

function getNumericAttribute(element, name) {
  const value = Number.parseFloat(element.getAttribute(name) || "");
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export async function prepareMindMapsForPrint(root) {
  const maps = root.querySelectorAll(".mindmap-diagram");
  maps.forEach((map) => {
    const dragToggle = map.querySelector(".mindmap-diagram__drag-toggle");
    if (dragToggle) {
      dragToggle.remove();
    }
    const content = map.querySelector(".mindmap-diagram__content");
    if (!content) return;

    try {
      const staticMap = buildMindMapStaticSvg(map.dataset.mindmap || "");
      const dimensions = getStaticMindMapDimensions(
        { width: staticMap.width, height: staticMap.height },
        600,
        760,
      );
      const encoded = encodeURIComponent(staticMap.svg)
        .replaceAll("'", "%27")
        .replaceAll('"', "%22");
      const image = document.createElement("img");
      image.src = `data:image/svg+xml;charset=utf-8,${encoded}`;
      image.setAttribute("width", String(dimensions.targetWidth));
      image.setAttribute("height", String(dimensions.targetHeight));
      image.style.width = `${dimensions.targetWidth}px`;
      image.style.maxWidth = "100%";
      image.style.height = "auto";
      image.style.margin = "0 auto";
      image.style.display = "block";
      content.innerHTML = "";
      content.appendChild(image);
    } catch (error) {
      console.warn("Failed to export mind map", error);
      const message = error instanceof Error ? error.message : "Mind map export failed";
      content.innerHTML = `<div class="mindmap-diagram__error">${escapeHtml(message)}</div>`;
    }
  });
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

export function getVideoPrintDimensions(sourceWidth, sourceHeight, scale = 100, maxWidth = 600) {
  const baseWidth = Math.min(sourceWidth, maxWidth);
  const width = Math.round(Math.min(maxWidth, baseWidth * normalizeVideoPrintScale(scale) / 100));
  return {
    width,
    height: Math.round(width * sourceHeight / sourceWidth),
  };
}

function normalizeVideoPrintScale(value) {
  const scale = Number.parseInt(value, 10);
  return Number.isFinite(scale) ? Math.min(300, Math.max(10, scale)) : 100;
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

function normalizeMermaidPrintScale(scale) {
  const value = Number.parseInt(scale, 10);
  return Number.isFinite(value) ? Math.min(250, Math.max(10, value)) : 100;
}

export function markPrintableImagesForPagination(root) {
  root.querySelectorAll("img").forEach((image) => {
    const height = getPrintableImageHeight(image);
    const block = getPrintableImageBlock(image);
    const pageHeight = 760;
    const nearPageHeight = pageHeight * 1.2;

    if (!height || height <= pageHeight) {
      image.classList.add("pdf-avoid-split");
      block?.classList.add("pdf-avoid-split");
      return;
    }

    if (height <= nearPageHeight) {
      image.classList.add("pdf-fit-single-page");
      block?.classList.add("pdf-avoid-split");
      return;
    }

    image.classList.add("pdf-allow-split");
    block?.classList.add("pdf-allow-split");
  });
}

function getPrintableImageBlock(image) {
  return image.closest(".mermaid-diagram, .mindmap-diagram, .svg-diagram, figure, p, div") || image.parentElement;
}

function getPrintableImageHeight(image) {
  const attributeHeight = getNumericAttribute(image, "height");
  if (attributeHeight) {
    return attributeHeight;
  }

  const styleHeight = getSvgLength(image.style.height);
  if (styleHeight) {
    return styleHeight;
  }

  return image.naturalHeight || 0;
}

function parseSvgViewBox(value) {
  if (!value) {
    return null;
  }

  const parts = value.trim().split(/[\s,]+/).map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isFinite(part))) {
    return null;
  }

  return {
    width: parts[2],
    height: parts[3],
  };
}

function getSvgLength(value) {
  if (!value || String(value).includes("%")) {
    return 0;
  }

  const length = Number.parseFloat(value);
  return Number.isFinite(length) && length > 0 ? length : 0;
}

function fallbackToSvg(svg, content, svgWidth, svgHeight, targetWidth, targetHeight) {
  if (!svg.getAttribute("viewBox")) {
    svg.setAttribute("viewBox", `0 0 ${svgWidth} ${svgHeight}`);
  }

  svg.setAttribute("width", targetWidth.toString());
  svg.setAttribute("height", targetHeight.toString());
  svg.style.width = `${targetWidth}px`;
  svg.style.maxWidth = "100%";
  svg.style.height = "auto";
  svg.style.transform = "none";

  content.innerHTML = "";
  content.appendChild(svg);
}

function cleanupMathElementsForPrint(root) {
  root.querySelectorAll(".tiptap-mathematics-render").forEach((mathElement) => {
    const katexDisplayElement = mathElement.querySelector(".katex-display");
    const katexElement = mathElement.querySelector(".katex");
    
    if (katexDisplayElement) {
      mathElement.innerHTML = "";
      mathElement.appendChild(katexDisplayElement.cloneNode(true));
    } else if (katexElement) {
      mathElement.innerHTML = "";
      mathElement.appendChild(katexElement.cloneNode(true));
    } else {
      const katexError = mathElement.querySelector(".katex-error");
      if (katexError) {
        mathElement.innerHTML = "";
        mathElement.appendChild(katexError.cloneNode(true));
      } else {
        mathElement.innerHTML = "";
      }
    }
    
    mathElement.setAttribute("data-type", mathElement.dataset.type || "inline-math");
  });
}

function renderTableOfContentsForPrint(root, doc) {
  const tocElements = root.querySelectorAll(".table-of-contents");
  if (tocElements.length === 0) return;

  const items = getTableOfContentsItems(doc);
  if (items.length === 0) return;

  const itemsHtml = items.map((item) => {
    const indent = (item.level - 1) * 18;
    return `<div class="table-of-contents__item" style="padding-left: ${indent + 6}px;">${escapeHtml(item.text)}</div>`;
  }).join("");

  const tocHtml = `<div class="table-of-contents__title">目录</div><div class="table-of-contents__list">${itemsHtml}</div>`;

  tocElements.forEach((toc) => {
    toc.innerHTML = tocHtml;
  });
}

function getTableOfContentsItems(doc) {
  const items = [];

  doc?.content?.forEach?.((node) => {
    if (node.type?.name !== "heading" && node.type !== "heading") {
      return;
    }

    const text = getNodeText(node).trim();
    if (!text) {
      return;
    }

    items.push({
      index: items.length,
      level: node.attrs?.level || 1,
      text,
    });
  });

  return items;
}

function getNodeText(node) {
  if (node.text) {
    return node.text;
  }

  if (typeof node.childCount === "number" && typeof node.child === "function") {
    let text = "";
    for (let index = 0; index < node.childCount; index += 1) {
      text += getNodeText(node.child(index));
    }
    return text;
  }

  return (node.content || []).map(getNodeText).join("");
}

function escapeHtml(text) {
  const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
  return String(text).replace(/[&<>"']/g, (m) => map[m]);
}

async function inlinePrintableImages(root) {
  await Promise.all([...root.querySelectorAll("img")].map(async (image) => {
    const src = image.getAttribute("src");
    if (!src || src.startsWith("data:")) {
      return;
    }
    try {
      const response = await fetch(src);
      const blob = await response.blob();
      image.setAttribute("src", await blobToDataUrl(blob));
    } catch (error) {
      console.warn("Failed to inline image for PDF export", error);
    }
  }));
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(blob);
  });
}
