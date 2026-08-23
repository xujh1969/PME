import { Node } from "@tiptap/core";
import { normalizeImageScale, normalizeImageWidth } from "../core/image-size.mjs";
import { normalizeTextAlign } from "../core/text-align.mjs";

export const Video = Node.create({
  name: "video",

  group: "block",

  atom: true,

  addAttributes() {
    return {
      src: {
        default: null,
        parseHTML: (element) => element.getAttribute("src"),
        renderHTML: (attributes) => ({ src: attributes.src }),
      },
      assetSrc: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-asset-src"),
        renderHTML: (attributes) => attributes.assetSrc ? { "data-asset-src": attributes.assetSrc } : {},
      },
      controls: {
        default: true,
        parseHTML: (element) => element.hasAttribute("controls"),
        renderHTML: () => ({ controls: "" }),
      },
      width: {
        default: null,
        parseHTML: (element) => {
          const width = Number.parseInt(element.getAttribute("width") || "", 10);
          return Number.isFinite(width) && width > 0 ? width : null;
        },
        renderHTML: (attributes) => attributes.scale ? {} : (attributes.width ? { width: attributes.width } : {}),
      },
      scale: {
        default: null,
        parseHTML: (element) => normalizeImageScale(element.getAttribute("data-pme-scale")),
        renderHTML: (attributes) => attributes.scale ? {
          "data-pme-scale": attributes.scale,
          style: `width: min(100%, ${attributes.scale}%)`,
        } : {},
      },
      originalWidth: {
        default: null,
        parseHTML: (element) => normalizeImageWidth(element.getAttribute("data-pme-original-width")),
        renderHTML: (attributes) => attributes.originalWidth ? { "data-pme-original-width": attributes.originalWidth } : {},
      },
      textAlign: {
        default: null,
        parseHTML: (element) => normalizeTextAlign(element.style.textAlign || element.getAttribute("data-text-align")),
        renderHTML: (attributes) => {
          const textAlign = normalizeTextAlign(attributes.textAlign);
          return textAlign ? { "data-text-align": textAlign } : {};
        },
      },
    };
  },

  parseHTML() {
    return [
      { tag: "video" },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ["video", { ...HTMLAttributes, controls: "" }];
  },

  addCommands() {
    return {
      setVideo: (attributes) => ({ commands }) => {
        return commands.insertContent({
          type: this.name,
          attrs: attributes,
        });
      },
    };
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      const wrapper = document.createElement("div");
      const video = document.createElement("video");
      let currentNode = node;

      wrapper.className = "video-node";
      video.controls = true;
      wrapper.append(video);

      const applyNodeAttributes = () => {
        const scale = normalizeVideoScale(currentNode.attrs.scale);
        wrapper.dataset.pmeScale = String(scale || 100);
        setOptionalAttribute(wrapper, "data-text-align", normalizeTextAlign(currentNode.attrs.textAlign));
        wrapper.style.width = scale
          ? `min(100%, ${scale}%)`
          : (currentNode.attrs.width ? `min(100%, ${currentNode.attrs.width}px)` : "100%");

        setOptionalAttribute(video, "src", currentNode.attrs.src);
        setOptionalAttribute(video, "data-asset-src", currentNode.attrs.assetSrc);
        setOptionalAttribute(video, "data-pme-scale", scale);
        setOptionalAttribute(video, "data-pme-original-width", currentNode.attrs.originalWidth);
        setOptionalAttribute(video, "data-text-align", normalizeTextAlign(currentNode.attrs.textAlign));
        if (!scale) {
          setOptionalAttribute(video, "width", currentNode.attrs.width);
        } else {
          video.removeAttribute("width");
        }
      };

      wrapper.addEventListener("mousedown", (event) => {
        const pos = getPos();
        if (Number.isInteger(pos)) {
          editor.commands.setNodeSelection(pos);
        }
      });

      applyNodeAttributes();
      return {
        dom: wrapper,
        update: (updatedNode) => {
          if (updatedNode.type.name !== this.name) {
            return false;
          }
          currentNode = updatedNode;
          applyNodeAttributes();
          return true;
        },
      };
    };
  },
});

function normalizeVideoScale(value) {
  const scale = normalizeImageScale(value);
  return scale === null ? null : Math.min(300, Math.max(10, scale));
}

function setOptionalAttribute(element, name, value) {
  if (value === null || value === undefined || value === "") {
    element.removeAttribute(name);
  } else {
    element.setAttribute(name, String(value));
  }
}
