import { NodeSelection } from "@tiptap/pm/state";

// 图片/视频四角抓手统一缩放。
// 复用现有 width/scale/originalWidth 属性模型：拖角算出新的显示宽度后，
// 持久化 scale/originalWidth/width（沿用 getScaledImageWidth 的换算关系），
// 保持与 Markdown/HTML 序列化及导出管线兼容。

const HANDLE_CORNERS = ["nw", "ne", "sw", "se"];
const RESIZE_MIN_WIDTH = 32;
const RESIZE_MAX_WIDTH = 3200;

export function clampImageScale(scale) {
  return Math.min(300, Math.max(10, Math.round(scale)));
}

export function computeResizedImageAttrs({ originalWidth, newWidth }) {
  if (originalWidth && originalWidth > 0) {
    const scale = clampImageScale((newWidth / originalWidth) * 100);
    return {
      width: Math.round(originalWidth * scale / 100),
      scale,
      originalWidth,
    };
  }
  return {
    width: Math.min(RESIZE_MAX_WIDTH, Math.max(RESIZE_MIN_WIDTH, Math.round(newWidth))),
    scale: null,
    originalWidth: null,
  };
}

export function createMediaResizeController({ editor }) {
  const overlay = document.createElement("div");
  overlay.className = "media-resize-overlay";
  overlay.setAttribute("aria-hidden", "true");
  HANDLE_CORNERS.forEach((corner) => {
    const handle = document.createElement("div");
    handle.className = `media-resize-handle media-resize-handle--${corner}`;
    handle.dataset.corner = corner;
    overlay.appendChild(handle);
  });
  document.body.appendChild(overlay);

  // active: { nodeType, pos, corner, startX, startWidth, originalWidth, element }
  let active = null;

  const selectedMediaNode = () => {
    const { selection } = editor.state;
    if (!(selection instanceof NodeSelection)) {
      return null;
    }
    const node = selection.node;
    if (!node || !["image", "video"].includes(node.type.name)) {
      return null;
    }
    return { node, pos: selection.from };
  };

  const targetElement = () => (active ? editor.view.nodeDOM(active.pos) : null);

  const positionOverlay = () => {
    const element = targetElement();
    const rect = element?.getBoundingClientRect?.();
    if (!rect || rect.width < 1 || rect.height < 1) {
      overlay.classList.remove("is-visible");
      return;
    }
    overlay.style.left = `${rect.left}px`;
    overlay.style.top = `${rect.top}px`;
    overlay.style.width = `${rect.width}px`;
    overlay.style.height = `${rect.height}px`;
    overlay.classList.add("is-visible");
  };

  const applyPreview = (newWidth) => {
    const element = targetElement();
    if (!element) {
      return;
    }
    if (active.nodeType === "image") {
      element.style.width = `${newWidth}px`;
      element.style.height = "auto";
    } else {
      element.style.width = `min(100%, ${newWidth}px)`;
    }
  };

  const clearPreview = (element) => {
    if (!element) {
      return;
    }
    // 恢复拖拽前的内联样式（视频宽度完全依赖内联 style，不能直接清空，否则回落为块级全宽）
    if (active?.originalStyle != null) {
      element.setAttribute("style", active.originalStyle);
    } else {
      element.removeAttribute("style");
    }
  };

  const clampPreviewWidth = (nextWidth) => {
    if (active.originalWidth) {
      const scale = clampImageScale((nextWidth / active.originalWidth) * 100);
      return Math.round(active.originalWidth * scale / 100);
    }
    return Math.min(RESIZE_MAX_WIDTH, Math.max(RESIZE_MIN_WIDTH, Math.round(nextWidth)));
  };

  const startDrag = (event, corner) => {
    if (!active || active.corner) {
      return;
    }
    const element = targetElement();
    const rect = element?.getBoundingClientRect?.();
    if (!rect) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const node = editor.state.doc.nodeAt(active.pos);
    const naturalWidth = active.nodeType === "image"
      ? Number(element?.naturalWidth) || 0
      : Number(element?.querySelector?.("video")?.videoWidth) || 0;
    active.corner = corner;
    active.startX = event.clientX;
    active.startWidth = rect.width;
    active.originalWidth = node.attrs.originalWidth || naturalWidth || node.attrs.width || null;
    active.element = element;
    active.originalStyle = element.getAttribute("style");
    event.target.setPointerCapture?.(event.pointerId);
    const cursorClass = corner === "nw" || corner === "se" ? "media-resizing--nwse" : "media-resizing--nesw";
    document.body.classList.add("media-resizing", cursorClass);
  };

  const moveDrag = (event) => {
    if (!active?.corner) {
      return;
    }
    const deltaX = event.clientX - active.startX;
    const isRight = active.corner.endsWith("e");
    const nextWidth = active.startWidth + (isRight ? deltaX : -deltaX);
    applyPreview(clampPreviewWidth(nextWidth));
    positionOverlay();
  };

  const endDrag = () => {
    if (!active?.corner) {
      return;
    }
    const element = active.element;
    const previewWidth = element?.getBoundingClientRect?.().width;
    const node = editor.state.doc.nodeAt(active.pos);
    // 先恢复预览样式，再提交节点更新：节点渲染会重新设置最终宽度，
    // 避免清空覆盖渲染结果导致视频回落为块级全宽。
    clearPreview(element);
    if (node && previewWidth) {
      // 视频的 scale 是相对父容器的百分比（旧控制条 100%=全宽），与拖拽像素语义不符，
      // 因此视频走像素 width；图片沿用 scale/originalWidth 模型。
      const attrs = active.nodeType === "video"
        ? { width: Math.round(previewWidth), scale: null }
        : computeResizedImageAttrs({ originalWidth: active.originalWidth, newWidth: previewWidth });
      editor.view.dispatch(editor.state.tr.setNodeMarkup(active.pos, undefined, {
        ...node.attrs,
        ...attrs,
      }));
    }
    document.body.classList.remove("media-resizing", "media-resizing--nwse", "media-resizing--nesw");
    active.corner = null;
    active.element = null;
    active.originalStyle = null;
    positionOverlay();
  };

  const cancelDrag = () => {
    if (!active?.corner) {
      return;
    }
    clearPreview(active.element);
    document.body.classList.remove("media-resizing", "media-resizing--nwse", "media-resizing--nesw");
    active.corner = null;
    active.element = null;
    active.originalStyle = null;
    positionOverlay();
  };

  overlay.addEventListener("pointerdown", (event) => {
    const corner = event.target.dataset?.corner;
    if (!corner) {
      return;
    }
    startDrag(event, corner);
  });
  overlay.addEventListener("pointermove", moveDrag);
  overlay.addEventListener("pointerup", endDrag);
  overlay.addEventListener("pointercancel", cancelDrag);

  const update = () => {
    const selected = selectedMediaNode();
    if (!selected) {
      active = null;
      overlay.classList.remove("is-visible");
      return;
    }
    active = {
      nodeType: selected.node.type.name,
      pos: selected.pos,
      corner: null,
      startX: 0,
      startWidth: 0,
      originalWidth: null,
      originalStyle: null,
      element: null,
    };
    positionOverlay();
  };

  const reposition = () => {
    if (active) {
      positionOverlay();
    }
  };

  const destroy = () => {
    cancelDrag();
    overlay.remove();
  };

  return { update, reposition, destroy };
}
