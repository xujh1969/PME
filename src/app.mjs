import { Editor } from "@tiptap/core";
import Heading from "@tiptap/extension-heading";
import { migrateMathStrings } from "@tiptap/extension-mathematics";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import helpManualMarkdown from "./assets/PME使用说明书.md?raw";
import { Footnote } from "./core/footnote-extension.mjs";
import { TableOfContents } from "./core/toc-extension.mjs";
import { CustomBulletList, CustomOrderedList, CustomListItem } from "./core/ordered-list-extension.mjs";
import "katex/dist/katex.min.css";
import { common, createLowlight } from "lowlight";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Columns2,
  Columns3,
  File as FileIcon,
  FileCode,
  FileInput,
  FileText,
  Folder,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  Image as ImageIcon,
  Italic,
  Link,
  ListChecks,
  List,
  ListOrdered,
  MoreVertical,
  ChevronDown,
  ChevronUp,
  Minus,
  Pilcrow,
  Quote,
  Rows2,
  Rows3,
  Save,
  Sigma,
  Palette,
  Highlighter,
  ArrowUpCircle,
  ArrowDownCircle,
  Smile,
  Strikethrough,
  Underline as UnderlineIcon,
  Superscript as SuperscriptIcon,
  Subscript as SubscriptIcon,
  Table as TableIcon,
  PanelTop,
  Pencil,
  Trash2,
  Unlink,
  Workflow,
  Wand2,
  X,
  Plus,
  createIcons,
} from "lucide";

import {
  createImageAsset,
  getImageFilesFromFileList,
  getImageFilesFromItems,
  getNetworkImageName,
  hasImageFileItem,
  resolveInsertedImageAssetPath,
} from "./core/assets.mjs";
import { isTauriRuntime } from "./core/tauri-workspace.mjs";
import { createWorkspaceAdapter } from "./core/workspace-adapter.mjs";
import { hydrateImagePreviews, parseMarkdown, serializeMarkdown } from "./core/markdown.mjs";
import { parseMarkdownHeadingShortcut } from "./core/markdown-shortcuts.mjs";
import { collapseOutlineAtLevel, extractOutline } from "./core/outline.mjs";
import { findTextMatches, isIgnoredSearchElementName } from "./core/search.mjs";
import { getAppShortcutCommand } from "./core/shortcuts.mjs";
import {
  closeOpenTab,
  getNextUntitledPath,
  openTab,
  renameTabPath,
  setTabModified,
} from "./core/tabs.mjs";
import {
  addMarkdownFileSession,
  addUntitledMarkdownSession,
  adoptSavedMarkdownSession,
  canSaveMarkdownPathDirectly,
  createMarkdownFileSession,
  createOpenedWorkspaceSession,
  createStandaloneMarkdownSession,
  openMarkdownDocumentSession,
} from "./core/workspace-session.mjs";
import { readRecentWorkspaces, rememberRecentWorkspace } from "./core/recent-workspaces.mjs";
import { cssEscape, escapeHtml } from "./core/html-utils.mjs";
import {
  getScaledImageWidth,
  normalizeImageScale,
} from "./core/image-size.mjs";
import {
  collectImageNodes,
  collectVideoNodes,
  isLocalAbsolutePath,
} from "./core/package-resources.mjs";
import { buildPdfExportHtml, sanitizePdfFileName } from "./core/pdf-export.mjs";
import { findNearestAnchorIndex, restoreScrollRatioWhenReady } from "./core/scroll-position.mjs";
import {
  fileName,
  getSavedMarkdownWorkspacePath,
  getSelectedDocumentAbsolutePath as resolveSelectedDocumentAbsolutePath,
} from "./core/path-utils.mjs";
import { buildMarkdownPackage, getMarkdownPackageFileName } from "./core/markdown-package.mjs";
import { buildHtmlPackage, getHtmlPackageFileName } from "./core/html-package.mjs";
import { buildWordDocumentBlob, getWordExportFileName, renderMindMapToSvgImage } from "./core/word-export.mjs";
import { collectLocalMarkdownLinkTargets } from "./core/linked-markdown-package.mjs";
import { escapeSvgText, formatMathText } from "./core/math-export-text.mjs";
import { renderMathImageDescriptor } from "./core/math-word-image.mjs";
import { renderMathOmml } from "./core/math-omml.mjs";
import { hydrateDocumentMapLocalImages, hydrateLocalImagePreviews } from "./core/local-image-preview.mjs";
import {
  getSourceText as getSourceDocumentText,
  renameSourceDraftPath,
} from "./core/source-mode.mjs";
import { normalizeTextAlign } from "./core/text-align.mjs";
import { getDocumentStats } from "./core/document-stats.mjs";
import {
  buildWorkspaceTree,
  createMarkdownFilePath,
  createWorkspaceSnapshot,
  getDefaultMarkdownSaveFileName,
  getWorkspacePaths,
  removeWorkspacePath,
  replaceWorkspacePath,
} from "./core/workspace.mjs";
import { insertParagraphAroundSelection } from "./editor/paragraph-actions.mjs";
import { runEditorCommand as runEditorCommandWithContext } from "./editor/editor-command-runner.mjs";
import { getClipboardHtmlImageUrl, getImageIntrinsicWidth, getVideoIntrinsicWidth } from "./editor/image-input.mjs";
import { createEditorExtensions } from "./editor/editor-extensions.mjs";
import { clipboardContentToFragments, clipboardFragmentsToDocument } from "./editor/clipboard-table.mjs";
import { updateSourceTextForTab } from "./editor/editor-tab.mjs";
import { headingCollapsePlugin } from "./editor/heading-collapse.mjs";
import { AlignedTableCell, AlignedTableHeader, AssetImage, ParagraphWithIndent } from "./editor/custom-nodes.mjs";
import { MermaidDiagram, renderMermaidStaticSvg } from "./editor/mermaid-node.mjs";
import { flushMindMapEdits, MindMap } from "./editor/mindmap-node.mjs";
import { getSvgDiagramDimensions, normalizeSvgCode, SvgDiagram } from "./editor/svg-node.mjs";
import {
  InlineCodeLanguage,
  SmartCodeBlockLowlight,
} from "./editor/code-block-actions.mjs";
import { openImageInsertModal } from "./ui/image-insert-modal.mjs";
import { openVideoInsertModal } from "./ui/video-insert-modal.mjs";
import { openMarkdownLinkModal } from "./ui/markdown-link-modal.mjs";
import { openCodeLanguageModal } from "./ui/code-language-modal.mjs";
import { runAppCommand } from "./ui/app-command-runner.mjs";
import { bindPointerBlockDrag } from "./editor/block-drag-data.mjs";
import { resolveLocalMarkdownLink } from "./editor/document-link.mjs";
import { openPdfExportOptionsModal } from "./ui/pdf-export-modal.mjs";
import {
  blobToDataUrl,
  getPrintableDocumentHtml,
  loadLocalImageResource,
  printPdfHtml,
  waitForMilliseconds,
  waitForNextFrame,
} from "./export/export-runtime.mjs";
import {
  saveBlobExport as saveBlobExportWithAdapter,
  savePdfHtmlWithTauri as savePdfHtmlWithTauriDialog,
  printDocumentWithTauri,
  saveTextExport as saveTextExportWithAdapter,
} from "./export/export-savers.mjs";
import {
  confirmMissingPackageResources,
  showPackageSavedMessage,
} from "./export/export-package-ui.mjs";
import { createExportResourceLoader } from "./export/export-resource-loader.mjs";
import {
  openEmojiPicker,
  openHighlightColorPicker,
  openLinkModal,
  openTextColorPicker,
} from "./ui/editor-popovers.mjs";
import {
  openConfirmModal,
  openImagePropertiesModal,
  openImageSizeModal,
  openMessageModal,
  openMermaidAiModal,
  repairExistingMermaidCode as repairMermaidCodeWithAi,
  openSaveChangesModal,
  openSvgAiModal,
  repairExistingSvgCode as repairSvgCodeWithAi,
  openTableInsertModal,
  openTextEditorModal,
  openTextInputModal,
  openWaitModal,
} from "./ui/modals.mjs";
import { initConfig, isAiAvailable } from "./core/config.mjs";
import { openSettingsModal as openSettingsModalDialog } from "./ui/settings-modal.mjs";
import { openAiModal } from "./ui/ai-modal.mjs";

const initialFiles = [
  "README.md",
  "Design.md",
  "assets/",
  "assets/image001.png",
];
const RECENT_WORKSPACES_KEY = "pme.recentWorkspaces";
const MAX_RECENT_WORKSPACES = 6;

const lucideIcons = {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowDownCircle,
  ArrowUpCircle,
  Bold,
  Highlighter,
  Palette,
  Smile,
  Code,
  Columns2,
  Columns3,
  File: FileIcon,
  FileCode,
  FileInput,
  FileText,
  Folder,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  Image: ImageIcon,
  Italic,
  Link,
  ListChecks,
  List,
  ListOrdered,
  MoreVertical,
  ChevronDown,
  ChevronUp,
  Minus,
  Pilcrow,
  Quote,
  Rows2,
  Rows3,
  Save,
  Sigma,
  Strikethrough,
  Table: TableIcon,
  PanelTop,
  Pencil,
  Trash2,
  Unlink,
  Workflow,
  Wand2,
  X,
  Plus,
  Underline: UnderlineIcon,
  Superscript: SuperscriptIcon,
  Subscript: SubscriptIcon,
};

const lowlight = createLowlight(common);
const DelayedHeading = Heading.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      collapsed: {
        default: false,
        parseHTML: (element) => element.getAttribute("data-collapsed") === "true",
        renderHTML: (attributes) => attributes.collapsed ? { "data-collapsed": "true" } : {},
      },
    };
  },

  addInputRules() {
    return [];
  },

  addKeyboardShortcuts() {
    const parentShortcuts = this.parent?.() || {};
    return {
      ...parentShortcuts,
      Enter: ({ editor: currentEditor }) => (
        commitCurrentMarkdownHeadingShortcut(currentEditor, { insertParagraph: true }) || false
      ),
    };
  },

  addProseMirrorPlugins() {
    return [headingCollapsePlugin()];
  },
});

const state = {
  workspaceName: "",
  screen: "welcome",
  selectedPath: "",
  openTabs: [],
  tree: [],
  files: {},
  documents: {},
  sourceDrafts: {},
  editorMode: "visual",
  searchQuery: "",
  replaceQuery: "",
  searchMatches: [],
  activeSearchIndex: -1,
  searchCaseSensitive: false,
  searchWholeWord: false,
  showReplace: false,
  fileHandles: {},
  assetIndex: {},
  rootHandle: null,
  workspaceAdapter: null,
  paths: [],
  collapsedFolders: new Set(["assets"]),
  collapsedOutlineGroups: {},
  showSidebar: true,
  showFileTree: false,
  showOutline: true,
  showStatusbar: true,
  editorZoom: 1,
  documentScrollPositions: {},
  lastMediaSelection: null,
};

const app = document.querySelector("#app");
let editor = null;
let dragDepth = 0;
let isBlockDragInProgress = false;
let documentFileDropBound = false;
let tauriFileDropBound = false;
let blockDragNodePos = -1;
let isMigratingMath = false;
let objectDeselectBound = false;
let menuCloseBound = false;
let globalShortcutsBound = false;
let tableBubbleCloseBound = false;
let lastSelectionBlockPos = null;
let documentLinkPressTabState = null;
let pastePlainTextMode = false;

initConfig();
document.addEventListener("contextmenu", (event) => event.preventDefault());
startApp();

async function startApp() {
  await setupCommandLineFileHandler();
  setupTauriFileDropHandler();
  render();
}

async function setupCommandLineFileHandler() {
  if (!isTauriRuntime()) return;
  
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    const file_path = await invoke("get_command_line_file");
    if (file_path) {
      const adapter = createWorkspaceAdapter();
      const workspace = await adapter.openRecentMarkdownFile({ filePath: file_path });
      if (workspace) {
        Object.assign(state, createOpenedWorkspaceSession({
          projectName: workspace.projectName,
          paths: workspace.paths,
          files: workspace.files,
          workspaceAdapter: adapter,
          assetIndex: workspace.assetIndex,
          selectedPath: workspace.selectedPath,
          parseMarkdown,
          hydrateImagePreviews,
          buildWorkspaceTree,
          fileName,
        }));
        if (isTauriRuntime()) {
          state.documents = await hydrateDocumentMapLocalImages(state.documents, loadLocalImageResource);
        }
        rememberWorkspace(adapter?.getWorkspaceInfo?.());
      }
    }
  } catch (error) {
    console.error("Failed to open file from command line:", error);
  }
}

function setupTauriFileDropHandler() {
  if (!isTauriRuntime() || tauriFileDropBound) return;
  tauriFileDropBound = true;

  import("@tauri-apps/api/window")
    .then(({ getCurrentWindow }) => {
      getCurrentWindow().onDragDropEvent((event) => {
        const payload = event?.payload || event;
        if (payload?.type !== "drop") {
          return;
        }
        const markdownPaths = (payload.paths || []).filter(isMarkdownPath);
        markdownPaths.forEach((filePath) => {
          handleCliFileOpen(filePath);
        });
      });
    })
    .catch((error) => {
      console.error("Failed to register Tauri file drop handler:", error);
    });
}

function isMarkdownPath(path) {
  return /\.(md|markdown)$/i.test(path || "");
}

function render(options = {}) {
  if (options.saveScroll !== false) {
    saveSelectedDocumentScrollPosition();
  }
  destroyEditor();
  app.innerHTML = state.screen === "welcome" ? renderWelcome() : renderShell();
  requestAnimationFrame(() => document.body.classList.remove("is-booting"));
  renderIcons();
  bindEvents();
  mountEditor({ autoFocus: options.autoFocus !== false });
  refreshToolbarState();
  updateFindState(state.searchQuery, true);
  if (options.restoreScroll !== false) {
    restoreSelectedDocumentScrollPosition();
  }
  if (state.screen !== "welcome" && options.restoreScroll !== false) {
    setTimeout(() => {
      editor?.view?.dom?.focus();
      restoreSelectedDocumentScrollPosition();
    }, 300);
  }
}

function saveSelectedDocumentScrollPosition() {
  if (!state.selectedPath) {
    return;
  }

  const editorScroll = document.querySelector("article.editor");
  const sourceEditor = document.querySelector(".source-editor");
  const sourceScroll = getSourceScrollContainer(sourceEditor);
  state.documentScrollPositions[state.selectedPath] = {
    editorTop: editorScroll?.scrollTop || 0,
    editorLeft: editorScroll?.scrollLeft || 0,
    sourceTop: sourceScroll?.scrollTop || 0,
    sourceLeft: sourceScroll?.scrollLeft || 0,
  };
}

function getSourceScrollContainer(sourceEditor) {
  return sourceEditor;
}

function syncActiveSourceEditorDraft() {
  if (!state.selectedPath || state.editorMode !== "source") {
    return;
  }
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    state.sourceDrafts[state.selectedPath] = sourceEditor.value;
  }
}

function restoreSelectedDocumentScrollPosition() {
  if (!state.selectedPath) {
    return;
  }

  const position = state.documentScrollPositions[state.selectedPath];
  if (!position) {
    return;
  }

  requestAnimationFrame(() => {
    const editorScroll = document.querySelector("article.editor");
    if (editorScroll) {
      editorScroll.scrollTop = position.editorTop || 0;
      editorScroll.scrollLeft = position.editorLeft || 0;
    }

    const sourceEditor = document.querySelector(".source-editor");
    if (sourceEditor) {
      const sourceScroll = getSourceScrollContainer(sourceEditor);
      sourceScroll.scrollTop = position.sourceTop || 0;
      sourceScroll.scrollLeft = position.sourceLeft || 0;
    }
  });
}

function renderWelcome() {
  const recentFiles = getRecentWorkspaces();
  return `
    <main class="welcome">
      <video class="welcome__video" autoPlay loop muted playsInline preload="auto">
        <source src="/assets/hero.mp4" type="video/mp4" />
      </video>
      <section class="welcome-hero">
        <div class="welcome-hero__content">
          <p class="welcome-hero__kicker">Portable Markdown Editor <span class="welcome-hero__version">v0.2.7</span></p>
          <h1>PME</h1>
          <p class="welcome-hero__copy">为长文档、图表、公式和素材而生的本地 Markdown 工作台。</p>
          <div class="welcome-hero__actions">
            <button class="hero-button hero-button--primary" data-action="create-workspace">
              <span>新建文件</span>
            </button>
            <div class="hero-split-action">
              <button class="hero-button hero-button--secondary liquid-glass" data-action="open-markdown-file">
                <span>打开 Markdown</span>
              </button>
              <details class="recent-menu">
                <summary class="hero-arrow-button liquid-glass" aria-label="最近文件">${icon("ChevronDown")}</summary>
                <div class="recent-menu__panel">
                  <strong>最近文件</strong>
                  ${recentFiles.length ? recentFiles.map((workspace, index) => `
                    <button data-recent-workspace="${index}" title="${escapeHtml(workspace.displayPath || workspace.projectName)}">
                      <span>${escapeHtml(workspace.displayName || workspace.projectName)}</span>
                      <small>${escapeHtml(workspace.displayPath || "本地文件")}</small>
                    </button>
                  `).join("") : `<p>暂无最近文件</p>`}
                </div>
              </details>
            </div>
          </div>
        </div>
        
      </section>
    </main>
  `;
}

function renderShell() {
  const documentText = getDocumentText();
  const words = documentText.trim().split(/\s+/).filter(Boolean).length;
  const shellClasses = [
    "shell",
    state.showStatusbar ? "" : "shell--status-hidden",
  ].filter(Boolean).join(" ");
  const workspaceClasses = [
    "workspace",
    state.showSidebar ? "" : "workspace--sidebar-hidden",
  ].filter(Boolean).join(" ");

  return `
    <main class="${shellClasses}" style="--editor-zoom: ${state.editorZoom};">
      <header class="menubar">
        <strong>PME</strong>
        ${renderAppMenu()}
        <div class="find-box">
          <div class="find-input-wrapper">
            <input data-find-input aria-label="查找" placeholder="查找" value="${escapeHtml(state.searchQuery)}" />
            ${state.searchQuery ? `<button class="icon-button find-clear" data-find-action="clear-find" title="清除" aria-label="清除">${icon("X")}</button>` : ''}
          </div>
          <button class="icon-button" data-find-action="case-sensitive" title="区分大小写" aria-label="区分大小写" style="${state.searchCaseSensitive ? 'background:#3b82f6;color:#ffffff;border-radius:var(--radius-sm);' : ''}">
            <svg viewBox="0 0 1024 1024" width="16" height="16" fill="${state.searchCaseSensitive ? '#ffffff' : 'currentColor'}">
              <path d="M240.8704 250.31168H338.9952l217.6 552.41216H464.01024l-53.01248-142.35648H168.07424l-53.01248 142.35648H23.2704l217.6-552.41216z m-46.68416 340.42368h190.69952l-93.37344-249.9072h-3.16416l-94.1568 249.9072zM813.66016 391.89504c60.13952 0 104.448 14.69952 132.93568 44.10368 24.5248 25.52832 37.18656 62.6688 37.18656 111.4112v255.31392H906.24v-56.4736a169.58976 169.58976 0 0 1-59.3408 47.96416c-26.9056 12.38016-58.55744 19.34336-94.95552 19.34336-42.73152 0-75.96544-10.83392-99.70176-31.72352-26.112-20.8896-38.77376-47.96928-38.77376-81.23392 0-44.8768 18.2016-79.6928 54.59968-103.68 33.2288-23.20896 80.70656-34.816 140.84608-36.36224l91.78624-2.31936v-16.24576c0-55.7056-30.85824-83.5584-92.57984-83.5584-26.112 0-47.47264 4.63872-63.29856 13.9264-18.9952 10.8288-30.86336 27.07968-35.6096 49.5104l-83.08224-6.9632c8.704-43.32032 30.85824-75.81696 65.67424-95.93344 30.06976-18.57024 71.2192-27.07968 121.856-27.07968z m87.04 225.92l-86.2464 2.31936c-76.75392 1.54624-114.7392 27.8528-114.7392 77.36832 0 15.47264 6.33344 27.8528 19.78368 37.9136 12.66176 10.05568 30.06976 15.47264 51.43552 15.47264 35.60448 0 65.67424-10.83392 90.99264-31.72352 25.32352-20.8896 38.77376-47.19616 38.77376-78.14144v-23.20896z"/>
            </svg>
          </button>
          <button class="icon-button" data-find-action="whole-word" title="查找整个单词" aria-label="查找整个单词" style="${state.searchWholeWord ? 'background:#3b82f6;color:#ffffff;border-radius:var(--radius-sm);' : ''}">
            <svg viewBox="0 0 1024 1024" width="16" height="16" fill="${state.searchWholeWord ? '#ffffff' : 'currentColor'}">
              <path d="M243.7 385.6L142.8 642.9h51l21.8-58.7h100.2l22.5 58.7h54.1L288.3 385.6h-44.6z m-12.3 155l33.4-90.3 34.5 90.3h-67.9z m705.7-382.7H138c-25.7-1.1-44.3-2.6-69 4C34.8 173.8 0 211 0 243.8v542.3C0 825.8 51.6 867 91.4 867h844.3c39.7 0 88.4-42.2 88.4-81.9V240.8c-0.6-39.7-37.8-82.9-87-82.9z m43.7 605.8c0 39.7-25.3 54.8-65 54.8H111.2c-39.7 0-65.1-15-65.1-54.8l1.6-496.3c0-39.7 27.7-65 67.4-65h800.7c39.7 0 65 25.3 65 65v496.3zM579 509.3c19.2-11 28.8-28.4 28.8-52 0-22.7-8.6-40.4-25.8-52.9-17.2-12.5-39.5-18.8-67-18.8h-93.2v257.3h102.6c30.7 0 54.5-6.6 71.5-19.7s25.5-31.3 25.5-54.5c0.2-29.5-14-49.3-42.4-59.4z m-107.2-79.4h38.3c14.1 0 25.1 2.5 33 7.6 8 5 12 12.3 12 21.6 0 9.6-4 17.3-12.1 23-8.1 5.7-19 8.6-32.9 8.6h-38.3v-60.8zM556 590.2c-8.3 5.6-20.2 8.4-35.7 8.4h-48.5v-65.4H520c15.7 0 27.7 2.9 36 8.8s12.5 13.9 12.5 24.3c0 10.3-4.2 18.2-12.5 23.9z m179.8-151.9c10.3-7 22-10.5 35.2-10.5 12.4 0 23.1 3.3 32.2 9.8 9 6.6 16.2 15.7 21.6 27.4l42.5-24.6c-6.3-17.3-17.9-31.6-34.8-42.7-16.9-11.1-37-16.7-60.5-16.7-22.7 0-43.5 5.5-62.4 16.5s-33.7 26.6-44.6 46.8c-10.9 20.2-16.3 43.4-16.3 69.6s5.5 49.5 16.5 69.8c11 20.3 25.9 35.9 44.6 46.9 18.7 11 39.5 16.5 62.2 16.5 23.4 0 43.6-5.6 60.5-16.7s28.5-25.4 34.8-42.7l-42.5-24.6c-5.4 11.7-12.6 20.9-21.6 27.4-9 6.6-19.7 9.8-32.2 9.8-13.1 0-24.8-3.5-35.2-10.5-10.3-7-18.5-17.1-24.4-30.2s-9-28.4-9-45.7c0-17.3 3-32.5 9-45.5s14.1-23.1 24.4-30.1z"/>
            </svg>
          </button>
          <span data-find-count>${renderFindCount()}</span>
          <button class="icon-button" data-find-action="prev" title="上一个" aria-label="上一个">${icon("ChevronUp")}</button>
          <button class="icon-button" data-find-action="next" title="下一个" aria-label="下一个">${icon("ChevronDown")}</button>
          ${state.showReplace ? `
          <div class="find-input-wrapper">
            <input data-replace-input aria-label="替换" placeholder="替换" value="${escapeHtml(state.replaceQuery)}" />
            ${state.replaceQuery ? `<button class="icon-button find-clear" data-find-action="clear-replace" title="清除" aria-label="清除">${icon("X")}</button>` : ''}
          </div>
          <button class="icon-button" data-find-action="replace" title="替换当前" aria-label="替换当前">
            <svg viewBox="0 0 1024 1024" width="16" height="16" fill="currentColor">
              <path d="M289.109333 167.765333L149.333333 533.333333h64l33.28-91.648h153.088L432.981333 533.333333h64L357.205333 167.765333h-68.096zM264.533333 392.533333l57.856-160.256h2.048l57.344 160.256H264.533333zM590.506667 509.098667V874.666667h167.936c38.912 0 69.632-7.168 91.136-21.504C874.666667 835.754667 887.466667 808.618667 887.466667 771.754667c0-24.576-6.144-44.544-17.92-58.88-12.288-14.848-30.208-24.576-54.272-29.184 18.432-7.168 32.256-16.896 41.984-30.208 9.728-14.336 14.848-31.744 14.848-52.224 0-27.648-9.728-49.664-28.672-66.048-20.48-17.408-49.152-26.112-85.504-26.112H590.506667z m59.904 49.152h92.672c24.576 0 41.984 4.096 53.248 12.288 10.24 7.68 15.872 20.48 15.872 37.888 0 18.944-5.632 32.768-15.872 41.472-10.752 8.192-28.672 12.8-54.272 12.8h-91.648v-104.448z m0 153.6h100.864c26.624 0 46.08 4.608 58.368 13.824 11.776 9.216 17.92 24.064 17.92 45.056 0 20.48-8.192 34.816-24.576 44.032-12.8 7.168-30.72 10.752-53.248 10.752h-99.328v-113.664zM498.645333 798.613333a32 32 0 0 1-22.656 39.189334 213.226667 213.226667 0 0 1-206.101333-55.253334 213.226667 213.226667 0 0 1-55.402667-205.482666 32 32 0 0 1 61.866667 16.341333 149.226667 149.226667 0 0 0 38.784 143.893333 149.248 149.248 0 0 0 144.341333 38.677334 32 32 0 0 1 39.168 22.634666z"/>
              <path d="M576 800L384 896v-192z"/>
            </svg>
          </button>
          <button class="icon-button" data-find-action="replace-all" title="全部替换" aria-label="全部替换">
            <svg viewBox="0 0 32 32" width="16" height="16" fill="currentColor">
              <path d="M6.68,1 L1,15.86 L3.6,15.86 L4.95,12.13 L11.18,12.13 L12.53,15.86 L15.13,15.86 L9.45,1 L6.68,1 Z M5.68,10.14 L8.03,3.62 L8.12,3.62 L10.45,10.14 L5.68,10.14 Z M18.93,14.87 L18.93,29.73 L25.76,29.73 C27.34,29.73 28.59,29.44 29.46,28.86 C30.48,28.15 31,27.05 31,25.55 C31,24.55 30.75,23.74 30.27,23.15 C29.77,22.55 29.04,22.16 28.07,21.97 C28.82,21.68 29.38,21.28 29.77,20.74 C30.17,20.16 30.38,19.45 30.38,18.62 C30.38,17.49 29.98,16.6 29.21,15.93 C28.38,15.23 27.21,14.87 25.74,14.87 L18.93,14.87 Z M21.37,16.87 L25.13,16.87 C26.13,16.87 26.84,17.04 27.3,17.37 C27.71,17.68 27.94,18.2 27.94,18.91 C27.94,19.68 27.71,20.24 27.3,20.6 C26.86,20.93 26.13,21.12 25.09,21.12 L21.37,21.12 L21.37,16.87 Z M21.37,23.11 L25.46,23.11 C26.55,23.11 27.34,23.3 27.84,23.68 C28.32,24.05 28.57,24.65 28.57,25.51 C28.57,26.34 28.23,26.92 27.57,27.3 C27.05,27.59 26.32,27.73 25.4,27.73 L21.37,27.73 L21.37,23.11 Z M15.2,26.64 C15.38,27.33 14.97,28.05 14.28,28.23 C11.28,29.04 8.09,28.18 5.9,25.99 C3.71,23.8 2.86,20.62 3.65,17.64 C3.84,16.95 4.55,16.55 5.23,16.73 C5.92,16.91 6.33,17.61 6.16,18.3 C5.61,20.39 6.21,22.62 7.74,24.15 C9.27,25.68 11.51,26.28 13.61,25.72 C14.3,25.53 15.01,25.95 15.2,26.64 Z"/>
              <path d="M18.34,26.7L10.54,30.6L10.54,22.79z"/>
              <path d="M15.79,12.7 L19.14,3.3 L20.75,3.3 L24.1,12.7 L22.7,12.7 L21.81,10.08 L18.02,10.08 L17.12,12.7 Z M21.45,9.01 L19.92,4.58 L18.39,9.01 Z"/>
              <path d="M25.39,11.5 L27.69,4.6 L28.8,4.6 L31.1,11.5 L30.14,11.5 L29.53,9.58 L26.92,9.58 L26.3,11.5 Z M29.28,8.79 L28.23,5.54 L27.18,8.79 Z"/>
            </svg>
          </button>
          ` : ''}
        </div>
      </header>
      <section class="toolbar" aria-label="编辑工具栏">
        <div class="tool-group">
          <span>文本</span>
          ${toolButton("heading-1", "Heading1", "一级标题")}
          ${toolButton("heading-2", "Heading2", "二级标题")}
          ${toolButton("heading-3", "Heading3", "三级标题")}
          ${toolButton("heading-4", "Heading4", "四级标题")}
          ${toolButton("heading-5", "Heading5", "五级标题")}
          ${toolButton("heading-6", "Heading6", "六级标题")}
          ${toolButton("paragraph", "Pilcrow", "正文")}
          <button class="icon-button" data-command="heading-collapse" title="折叠标题" aria-label="折叠标题">
            <svg viewBox="0 0 1024 1024" width="18" height="18" fill="currentColor" aria-hidden="true">
              <path d="M112.064 896a48 48 0 1 1 0-96h800a48 48 0 0 1 0 96z m678.08-199.616l-224-143.872a47.936 47.936 0 0 1 0-80.896l224-143.872a47.04 47.04 0 0 1 25.92-7.616 48.704 48.704 0 0 1 22.976 5.824 48.064 48.064 0 0 1 25.024 42.112v288a47.872 47.872 0 0 1-25.024 42.048 48.512 48.512 0 0 1-23.104 5.888 46.784 46.784 0 0 1-25.792-7.68z m-109.312-184.256l87.104 56V456z m-495.808 185.984a47.936 47.936 0 0 1-24.96-42.048v-288a47.872 47.872 0 0 1 73.856-40.32l224 143.872a48.064 48.064 0 0 1 0 80.896l-224 143.872a47.936 47.936 0 0 1-48.96 1.728z m70.912-129.984l87.36-56-87.36-56.128zM112.064 224a48 48 0 1 1 0-96h800a48 48 0 0 1 0 96z" fill="currentColor"/>
            </svg>
          </button>
        </div>
        <div class="tool-group">
          <span>对齐</span>
          ${toolButton("align-left", "AlignLeft", "左对齐")}
          ${toolButton("align-center", "AlignCenter", "居中对齐")}
          ${toolButton("align-right", "AlignRight", "右对齐")}
          ${toolButton("align-justify", "AlignJustify", "两端对齐")}
        </div>
        <div class="tool-group tool-group--dropdown">
          <span class="tool-group-label">格式</span>
          <div class="tool-group-buttons">
            ${toolButton("bold", "Bold", "加粗")}
            ${toolButton("italic", "Italic", "斜体")}
            ${toolButton("underline", "Underline", "下划线")}
            ${toolButton("strike", "Strikethrough", "删除线")}
            <div class="format-panel" data-format-panel>
              <div class="format-panel__row">
                ${toolButton("text-color", "Palette", "文字颜色")}
                ${toolButton("highlight-color", "Highlighter", "高亮")}
                ${toolButton("superscript", "Superscript", "上标")}
                ${toolButton("subscript", "Subscript", "下标")}
              </div>
              <div class="format-panel__row">
                ${toolButton("bullet-list", "List", "无序列表")}
                ${toolButton("ordered-list", "ListOrdered", "有序列表")}
                ${toolButton("task-list", "ListChecks", "任务列表")}
                ${toolButton("blockquote", "Quote", "引用")}
              </div>
            </div>
          </div>
        </div>
        <div class="tool-group tool-group--dropdown">
          <span class="tool-group-label">插入</span>
          <div class="tool-group-buttons">
            ${toolButton("image", "Image", "图片")}
          <button class="icon-button" data-command="video" title="视频" aria-label="视频">
            <svg viewBox="0 0 1024 1024" width="18" height="18" fill="currentColor" aria-hidden="true">
              <path d="M624.32 484.48a32 32 0 0 1 0 55.04l-160 96A32 32 0 0 1 416 608V416a32 32 0 0 1 48.32-27.52zM480 472.64v78.72L545.92 512z"/>
              <path d="M896 768V256H128v512z m0 64H128a64 64 0 0 1-64-64V256a64 64 0 0 1 64-64h768a64 64 0 0 1 64 64v512a64 64 0 0 1-64 64z"/>
              <path d="M192 224a32 32 0 0 1 64 0v544a32 32 0 0 1-64 0z"/>
              <path d="M224 384a32 32 0 0 1 0 64H96a32 32 0 0 1 0-64z m0 192a32 32 0 0 1 0 64H96a32 32 0 0 1 0-64z m544-352a32 32 0 0 1 64 0v544a32 32 0 0 1-64 0z"/>
              <path d="M800 448a32 32 0 0 1 0-64h128a32 32 0 0 1 0 64z m0 192a32 32 0 0 1 0-64h128a32 32 0 0 1 0 64z"/>
            </svg>
          </button>
          ${toolButton("table", "Table", "表格")}
          ${toolButton("link", "Link", editor?.isActive("link") ? "取消链接" : "链接", editor?.isActive("link") || false)}
          <div class="insert-panel" data-insert-panel>
            <div class="insert-panel__row">
              ${toolButton("code", "Code", "行内代码")}
              ${toolButton("code-block", "FileCode", "代码块")}
              ${toolButton("formula", "Sigma", "块级公式")}
              <button class="icon-button" data-command="inline-formula" title="行内公式" aria-label="行内公式">
                <svg viewBox="0 0 1024 1024" width="18" height="18" fill="currentColor" aria-hidden="true">
                  <path d="M413.866667 189.44c36.650667 0 75.264 6.656 115.797333 19.968l-23.338667 85.418667-10.453333-3.413334c-23.893333-7.424-43.562667-11.178667-59.136-11.178666-13.610667 0-23.722667 4.309333-30.421333 12.928-4.437333 5.546667-9.002667 20.138667-13.738667 43.733333l-6.656 31.274667h84.565333l-18.346666 87.466666H367.616L293.418667 810.666667H173.824l74.197333-354.986667H181.333333l18.346667-87.509333h66.645333l9.6-45.44 2.304-10.794667c6.912-31.317333 13.525333-52.864 19.754667-64.597333 9.472-17.792 23.552-31.872 42.325333-42.282667 18.730667-10.410667 43.264-15.658667 73.514667-15.658667zM555.392 512l64.426667 95.957333L683.008 512h75.093333l-99.882666 145.066667L768 810.666667h-78.208l-71.253333-103.253334L547.114667 810.666667H469.333333l109.781334-155.861334L479.616 512h75.818667z"/>
                </svg>
              </button>
              ${toolButton("mermaid", "Workflow", "Mermaid")}
            </div>
            <div class="insert-panel__row">
              <button class="icon-button" data-command="mindmap" title="思维导图" aria-label="思维导图">
                <svg viewBox="0 0 1024 1024" width="18" height="18" fill="currentColor" aria-hidden="true">
                  <path d="M388.7 542.88c-16.57 0-30-13.43-30-30s13.43-30 30-30c52.3 0 94.85-42.55 94.85-94.85v-67.81c0-40.96 15.84-79.58 44.6-108.74 28.76-29.16 67.16-45.53 108.12-46.1l3.43-0.05c16.57-0.22 30.18 13.02 30.41 29.58 0.23 16.57-13.02 30.18-29.58 30.41l-3.43 0.05c-51.58 0.71-93.55 43.25-93.55 94.84v67.81c0 85.4-69.47 154.86-154.85 154.86z"/>
                  <path d="M640.12 860.42h-0.42l-3.43-0.05c-40.96-0.56-79.36-16.93-108.12-46.09s-44.6-67.78-44.6-108.74v-67.8c0-52.3-42.55-94.85-94.85-94.85-16.57 0-30-13.43-30-30s13.43-30 30-30c85.38 0 154.85 69.47 154.85 154.85v67.8c0 51.59 41.96 94.13 93.55 94.84l3.43 0.05c16.57 0.23 29.81 13.84 29.59 30.41-0.24 16.42-13.62 29.58-30 29.58z"/>
                  <path d="M640.11 542.88H388.7c-16.57 0-30-13.43-30-30s13.43-30 30-30h251.42c16.57 0 30 13.43 30 30-0.01 16.57-13.44 30-30.01 30z"/>
                  <path d="M343.89 638.95H137.78c-38.6 0-70-31.4-70-70V456.81c0-38.6 31.4-70 70-70h206.11c38.6 0 70 31.4 70 70v112.13c0 38.6-31.4 70.01-70 70.01zM137.78 446.81c-5.51 0-10 4.49-10 10v112.13c0 5.51 4.49 10 10 10h206.11c5.51 0 10-4.49 10-10V456.81c0-5.51-4.49-10-10-10H137.78zM830.16 316.96h-93.98c-69.51 0-126.07-56.55-126.07-126.07S666.66 64.83 736.18 64.83h93.98c69.51 0 126.07 56.55 126.07 126.07-0.01 69.5-56.56 126.06-126.07 126.06z m-93.98-192.13c-36.43 0-66.07 29.64-66.07 66.07s29.64 66.07 66.07 66.07h93.98c36.43 0 66.07-29.64 66.07-66.07s-29.64-66.07-66.07-66.07h-93.98zM830.16 638.95h-93.98c-69.51 0-126.07-56.55-126.07-126.07 0-69.51 56.55-126.07 126.07-126.07h93.98c69.51 0 126.07 56.55 126.07 126.07-0.01 69.51-56.56 126.07-126.07 126.07z m-93.98-192.14c-36.43 0-66.07 29.64-66.07 66.07 0 36.43 29.64 66.07 66.07 66.07h93.98c36.43 0 66.07-29.64 66.07-66.07 0-36.43-29.64-66.07-66.07-66.07h-93.98z"/>
                  <path d="M830.16 959.17h-93.98c-69.51 0-126.07-56.55-126.07-126.07s56.55-126.07 126.07-126.07h93.98c69.51 0 126.07 56.55 126.07 126.07s-56.56 126.07-126.07 126.07z m-93.98-192.13c-36.43 0-66.07 29.64-66.07 66.07s29.64 66.07 66.07 66.07h93.98c36.43 0 66.07-29.64 66.07-66.07s-29.64-66.07-66.07-66.07h-93.98z"/>
                </svg>
              </button>
              ${toolButton("emoji", "Smile", "表情")}
              ${toolButton("horizontal-rule", "Minus", "分割线")}
              ${toolButton("markdown-link", "FileInput", "插入 Markdown 文件")}
              ${toolButton("svg", "SvgBox", "SVG")}
            </div>
          </div>
          </div>
        </div>
        <span class="tool-group-label tool-group-label--divider">AI</span>
        <button class="icon-button ai-magic-button" data-action="open-ai-assistant" title="AI 助手" aria-label="AI 助手">
          ${icon("Wand2")}
        </button>
      </section>
      <section class="${workspaceClasses}">
        ${state.showSidebar ? `<aside class="tree">
          ${renderSidebar()}
        </aside>` : ""}
        <section class="editor-area">
          <div class="tabs">${renderTabs()}</div>
          <article class="editor">
            ${renderEditor()}
          </article>
          ${renderTableBubbleToolbar()}
          <div class="drop-overlay">
            <div>
              ${icon("Image")}
              <span>拖入图片，插入图片引用</span>
            </div>
          </div>
        </section>
      </section>
      ${state.showStatusbar ? `<footer class="statusbar">
        <span>${state.selectedPath || "未打开文档"}</span>
        <span>字数: ${words}</span>
        <span>字符: ${editor?.storage.characterCount?.characters() || documentText.length}</span>
        <span>字符(不含空格): ${editor?.storage.characterCount?.charactersWithoutSpaces() || documentText.replace(/\s/g, "").length}</span>
        <span>UTF-8</span>
        <span>${state.editorMode === "source" ? "Markdown 源码" : "所见即所得"}</span>
      </footer>` : ""}
    </main>
  `;
}

function renderFindCount() {
  if (!state.searchQuery.trim()) {
    return "";
  }
  if (!state.searchMatches.length) {
    return "0/0";
  }
  return `${state.activeSearchIndex + 1}/${state.searchMatches.length}`;
}

function renderAppMenu() {
  const recentFiles = getRecentWorkspaces();
  const recentMenuItems = recentFiles.slice(0, 6).map((workspace, index) => {
    const displayName = workspace.displayName || workspace.projectName;
    const displayPath = workspace.displayPath || "本地文件";
    return menuItem(`open-recent-${index}`, `${displayName}\n${displayPath}`);
  });

  const menus = [
    ["文件", [
      menuItem("new-markdown-file", "新建文件", "Ctrl+N"),
      menuSeparator(),
      menuItem("open-markdown-file", "打开文件", "Ctrl+O"),
      menuSeparator(),
      menuSubmenu("最近打开", recentMenuItems.length ? recentMenuItems : [menuItem(null, "暂无最近文件", null, false, true)]),
      menuSeparator(),
      menuItem("save-document", "保存", "Ctrl+S"),
      menuItem("save-as-document", "另存为", "Ctrl+Shift+S"),
      menuSeparator(),
      menuItem("package-document", "打包当前文档"),
      menuItem("package-html-document", "以HTML格式打包"),
      menuItem("export-word", "导出为Word文件"),
      menuItem("export-pdf", "导出 PDF"),
      menuItem("print-document", "打印", "Ctrl+P"),
      menuSeparator(),
      menuItem("settings", "配置"),
    ]],
    ["编辑", [
      menuItem("undo", "撤销", "Ctrl+Z"),
      menuItem("redo", "重做", "Ctrl+Y"),
      menuSeparator(),
      menuItem("cut", "剪切", "Ctrl+X"),
      menuItem("copy", "复制", "Ctrl+C"),
      menuItem("cut-plain", "无格式剪切", "Ctrl+Shift+X"),
      menuItem("copy-plain", "无格式复制", "Ctrl+Shift+C"),
      menuItem("paste", "粘贴", "Ctrl+V"),
      menuItem("paste-plain", "粘贴纯文本", "Ctrl+Shift+V"),
      menuSeparator(),
      menuItem("select-all", "全选", "Ctrl+A"),
      menuSubmenu("查找和替换", [
        menuItem("focus-search", "查找...", "Ctrl+F"),
        menuItem("find-next", "查找下一个", "F3"),
        menuItem("find-prev", "查找上一个", "Shift+F3"),
        menuItem("focus-replace", "替换", "Ctrl+H"),
      ]),
    ]],
    ["段落", [
      menuItem("paragraph", "正文", "Ctrl+0"),
      menuSeparator(),
      menuSubmenu("标题", [
        menuItem("heading-1", "一级标题", "Ctrl+1"),
        menuItem("heading-2", "二级标题", "Ctrl+2"),
        menuItem("heading-3", "三级标题", "Ctrl+3"),
        menuItem("heading-4", "四级标题", "Ctrl+4"),
        menuItem("heading-5", "五级标题", "Ctrl+5"),
        menuItem("heading-6", "六级标题", "Ctrl+6"),
        menuSeparator(),
        menuItem("heading-up", "提升标题级别", "Ctrl+="),
        menuItem("heading-down", "降低标题级别", "Ctrl+-"),
      ]),
      menuSubmenu("对齐", [
        menuItem("align-left", "左对齐"),
        menuItem("align-center", "居中对齐"),
        menuItem("align-right", "右对齐"),
        menuItem("align-justify", "两端对齐"),
      ]),
      menuSubmenu("列表", [
          menuSubmenu("有序列表", [
            menuItem("ordered-list", "数字编号"),
            menuItem("ordered-list-roman", "罗马数字"),
            menuItem("ordered-list-alpha", "小写字母"),
            menuItem("ordered-list-alpha-upper", "大写字母"),
          ]),
          menuItem("bullet-list", "无序列表"),
        ]),
      menuItem("blockquote", "引用"),
      menuSubmenu("警告框", [
        menuItem("callout-note", "提醒内容"),
        menuItem("callout-tip", "建议信息"),
        menuItem("callout-important", "重要信息"),
        menuItem("callout-warning", "警告内容"),
        menuItem("callout-caution", "注意内容"),
      ]),
      menuSubmenu("缩进", [
        menuItem("indent-more", "增加缩进", "Ctrl+]"),
        menuItem("indent-less", "减少缩进", "Ctrl+["),
      ]),
      menuSubmenu("折叠大纲", [
        menuItem("outline-collapse-1", "H1"),
        menuItem("outline-collapse-2", "H2"),
        menuItem("outline-collapse-3", "H3"),
        menuItem("outline-collapse-4", "H4"),
        menuItem("outline-collapse-5", "H5"),
        menuItem("outline-expand-all", "全部展开"),
      ]),
      menuSeparator(),
      menuItem("insert-paragraph-above", "在上方插入段落"),
      menuItem("insert-paragraph-below", "在下方插入段落"),
      menuItem("footnote", "脚注"),
      menuItem("table-of-contents", "内容目录"),
      menuSeparator(),
      menuItem("heading-collapse", "折叠标题", null, false, !editor?.isActive("heading")),
      menuItem("heading-expand-all", "展开所有折叠标题"),
    ]],
    ["格式", [
      menuItem("bold", "加粗", "Ctrl+B"),
      menuItem("italic", "斜体", "Ctrl+I"),
      menuItem("underline", "下划线", "Ctrl+U"),
      menuItem("strike", "删除线", "Ctrl+Shift+5"),
      menuSeparator(),
      menuItem("text-color", "文字颜色", "Ctrl+Shift+C"),
      menuItem("highlight-color", "背景高亮", "Ctrl+Shift+H"),
      menuItem("superscript", "上标", "Ctrl+Shift+Alt++"),
      menuItem("subscript", "下标", "Ctrl+Shift+Alt+-"),
      menuSeparator(),
      menuItem("task-list", "任务列表"),
      menuItem("details", "折叠详情块"),
      menuSeparator(),
      menuItem("clear-format", "清除格式", "Ctrl+\\"),
    ]],
    ["插入", [
      menuItem("link", "链接"),
      menuItem("image", "图片"),
      menuItem("video", "视频"),
      menuItem("markdown-link", "Markdown 文件"),
      menuItem("table", "表格"),
      menuItem("formula", "块级公式"),
      menuItem("inline-formula", "行内公式"),
      menuItem("mermaid", "Mermaid"),
      menuItem("svg", "SVG"),
      menuItem("mindmap", "思维导图"),
      menuItem("code-block", "代码块"),
      menuItem("code", "行内代码"),
      menuItem("emoji", "表情"),
      menuItem("horizontal-rule", "分割线"),
    ]],
    ["视图", [
      menuItem("toggle-sidebar", "显示侧边栏", null, state.showSidebar),
      menuItem("toggle-outline", "显示大纲", null, state.showOutline),
      menuItem("toggle-file-tree", "显示文件列表", null, state.showFileTree),
      menuSeparator(),
      menuItem("source-view", "源码模式", "Ctrl+/", state.editorMode === "source"),
      menuSeparator(),
      menuItem("toggle-statusbar", "显示状态栏", null, state.showStatusbar),
      menuSeparator(),
      menuItem("zoom-reset", "实际大小", "Ctrl+Shift+9", state.editorZoom === 1),
      menuItem("zoom-in", "放大", "Ctrl+Shift+="),
      menuItem("zoom-out", "缩小", "Ctrl+Shift+-"),
    ]],
    ["帮助", [
      menuItem("help", "使用说明"),
      menuItem("about", "关于"),
    ]],
  ];

  return `
    <nav class="app-menu" aria-label="应用菜单">
      ${menus.map(([label, items]) => `
        <div class="app-menu__item">
          <button type="button" data-menu-button>${label}</button>
          <div class="app-menu__panel">
            ${items.map(renderMenuEntry).join("")}
          </div>
        </div>
      `).join("")}
    </nav>
  `;
}

function menuItem(command, label, shortcut = "", checked = false, disabled = false) {
  return { command, label, shortcut, checked, disabled };
}

function menuSubmenu(label, items) {
  return { label, items, submenu: true };
}

function menuSeparator() {
  return { separator: true };
}

function renderMenuEntry(item) {
  if (item.separator) {
    return `<hr />`;
  }

  if (item.submenu) {
    return `
      <div class="app-menu__submenu">
        <button type="button" class="app-menu__submenu-trigger">
          <span class="app-menu__check"></span>
          <span class="app-menu__label">${escapeHtml(item.label)}</span>
          <span class="app-menu__arrow">›</span>
        </button>
        <div class="app-menu__submenu-panel">
          ${item.items.map(renderMenuEntry).join("")}
        </div>
      </div>
    `;
  }

  const labelParts = item.label.split("\n");
  const mainLabel = labelParts[0];
  const subLabel = labelParts[1];

  return `
    <button type="button" data-menu-command="${item.command}" class="${item.checked ? "is-checked" : ""}" ${item.disabled ? "disabled" : ""}>
      <span class="app-menu__check">${item.checked ? "✓" : ""}</span>
      <span class="app-menu__label">${escapeHtml(mainLabel)}</span>
      ${subLabel ? `<span class="app-menu__sublabel">${escapeHtml(subLabel)}</span>` : ""}
      ${item.shortcut ? `<span class="app-menu__shortcut">${escapeHtml(item.shortcut)}</span>` : ""}
    </button>
  `;
}

function toolButton(command, iconName, label) {
  return `
    <button class="icon-button" data-command="${command}" title="${label}" aria-label="${label}">
      ${icon(iconName)}
    </button>
  `;
}

function icon(name) {
  if (name === "SvgBox") {
    return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><text x="12" y="14.5" text-anchor="middle" font-size="5.6" font-weight="700" fill="currentColor" stroke="none" font-family="Arial, sans-serif">SVG</text></svg>`;
  }
  return `<i data-lucide="${name}" aria-hidden="true"></i>`;
}

function renderTableBubbleToolbar() {
  return `
    <div class="table-bubble" data-table-bubble aria-label="表格工具">
      <div class="table-bubble__main">
        <div class="table-bubble__group">
          ${tableBubbleButton("table-align-left", "AlignLeft", "左对齐")}
          ${tableBubbleButton("table-align-center", "AlignCenter", "居中对齐")}
          ${tableBubbleButton("table-align-right", "AlignRight", "右对齐")}
        </div>
        <div class="table-bubble__group">
          <button class="icon-button table-bubble__more" data-table-more title="更多操作" aria-label="更多操作">
            ${icon("MoreVertical")}
          </button>
          ${tableBubbleButton("table-delete", "Trash2", "删除表格")}
        </div>
      </div>
      <div class="table-bubble__menu" data-table-menu>
        <button data-command="table-row-before">上方插入行</button>
        <button data-command="table-row-after">下方插入行</button>
        <button data-command="table-column-before">左侧插入列</button>
        <button data-command="table-column-after">右侧插入列</button>
        <hr />
        <button data-command="table-merge-cells">合并单元格</button>
        <button data-command="table-split-cell">拆分单元格</button>
        <hr />
        <button data-command="table-delete-row">删除行</button>
        <button data-command="table-delete-column">删除列</button>
        <button data-command="table-toggle-header">切换表头</button>
      </div>
    </div>
  `;
}

function tableBubbleButton(command, iconName, label) {
  return `
    <button class="icon-button" data-command="${command}" title="${label}" aria-label="${label}">
      ${icon(iconName)}
    </button>
  `;
}

function renderSidebar() {
  return `
    ${state.showFileTree ? `<section class="file-tree-section">
      <div class="tree__title">FILES</div>
      ${renderTree(state.tree)}
    </section>` : ""}
    ${state.showOutline ? `<section class="outline-section">
      ${renderOutlineHeader()}
      ${renderOutline()}
    </section>` : ""}
  `;
}

function renderOutlineHeader() {
  const buttons = [1, 2, 3, 4, 5, 6].map((level) => `
    <button class="outline-collapse-button" type="button" data-outline-collapse-level="${level === 6 ? "all" : level}" title="${level === 6 ? "全部展开" : `折叠到 H${level}`}" aria-label="${level === 6 ? "全部展开" : `折叠到 H${level}`}">
      ${level}
    </button>
  `).join("");

  return `
    <div class="outline-header">
      <div class="tree__title">OUTLINE</div>
      <div class="outline-collapse-toolbar" aria-label="折叠大纲">
        ${buttons}
      </div>
    </div>
  `;
}

function renderTree(nodes) {
  if (!nodes.length) {
    return "";
  }

  const items = nodes.map((node) => {
    const isFolder = node.type === "folder";
    const isCollapsed = isFolder && state.collapsedFolders.has(node.path);
    const childTree = isFolder && !isCollapsed ? renderTree(node.children || []) : "";
    return `
      <li>
        <div class="tree-row ${isFolder ? "tree-row--folder" : ""}">
          <button class="tree-item" data-path="${node.path}" data-type="${node.type}" title="${node.path}">
            <span class="tree-icon">${icon(fileIcon(node.type))}</span>
            <span>${node.name}</span>
          </button>
          ${node.type === "markdown" ? `
            <button class="tree-file-action icon-button" data-file-action="rename" data-path="${node.path}" title="重命名" aria-label="重命名 ${escapeHtml(node.name)}">
              ${icon("Pencil")}
            </button>
            <button class="tree-file-action icon-button" data-file-action="delete" data-path="${node.path}" title="删除" aria-label="删除 ${escapeHtml(node.name)}">
              ${icon("Trash2")}
            </button>
          ` : ""}
        </div>
        ${childTree}
      </li>
    `;
  }).join("");

  return `<ul>${items}</ul>`;
}

function renderOutline() {
  const outline = getCurrentOutline();
  if (!outline.length) {
    return "";
  }
  const collapsedGroups = state.collapsedOutlineGroups[state.selectedPath] || new Set();

  function renderLevel(startIndex, parentLevel) {
    let result = "";
    let i = startIndex;
    while (i < outline.length) {
      const item = outline[i];
      if (item.level <= parentLevel) {
        break;
      }
      const level = Math.min(item.level, 6);
      const nextIndex = i + 1;
      const hasChildren = nextIndex < outline.length && outline[nextIndex].level > item.level;
      const groupId = `outline-group-${i}`;

      let children = "";
      let childCount = 0;
      const isCollapsed = collapsedGroups.has(groupId);
      if (hasChildren) {
        const childResult = renderLevel(nextIndex, item.level);
        children = `<ul id="${groupId}" class="outline-group${isCollapsed ? " outline-group--collapsed" : ""}">${childResult.html}</ul>`;
        childCount = childResult.count;
      }

      result += `
        <li>
          <div class="outline-item-row outline-item-row--level-${level}">
            ${hasChildren ? `<button class="outline-item-toggle" type="button" data-outline-group="${groupId}">${isCollapsed ? "▶" : "▼"}</button>` : `<button class="outline-item-toggle outline-item-toggle--placeholder" type="button" tabindex="-1" aria-hidden="true" disabled></button>`}
            <button class="outline-item outline-item--level-${level}" data-outline-index="${item.index}" title="${escapeHtml(item.text)}">
              ${escapeHtml(item.text)}
            </button>
          </div>
          ${children}
        </li>
      `;

      i += 1 + childCount;
    }
    return { html: result, count: i - startIndex };
  }

  const result = renderLevel(0, 0);

  return `
    <ol class="outline-list">
      ${result.html}
    </ol>
  `;
}

function renderTabs() {
  if (!state.openTabs.length) {
    return `<span class="tab tab--empty">没有打开的文档</span>`;
  }

  return state.openTabs.map((tab) => `
    <div class="tab ${tab.path === state.selectedPath ? "tab--active" : ""}">
      <button class="tab__select" data-tab="${tab.path}" title="${tab.path}">
        ${icon("FileText")}
        <span class="tab__label">${tab.name}${tab.modified ? " *" : ""}</span>
      </button>
      <button class="tab__close icon-button" data-tab-close="${tab.path}" title="关闭" aria-label="关闭 ${escapeHtml(tab.name)}">
        ${icon("X")}
      </button>
    </div>
  `).join("");
}

function renderEditor() {
  if (!state.selectedPath) {
    return `
      <div class="empty-editor">
        <h2>欢迎使用 PME Markdown 编辑器</h2>
        <p>支持 Markdown、Workspace 文件树和多文档标签页。</p>
      </div>
    `;
  }

  if (state.editorMode === "source") {
    return `
      <div class="source-document">
        <textarea class="source-editor" spellcheck="false">${escapeHtml(getSourceText(state.selectedPath))}</textarea>
      </div>
    `;
  }

  return `
    <div class="document">
      <div id="tiptapEditor" class="tiptap-editor"></div>
      <div id="bubble-menu" class="bubble-menu"></div>
    </div>
  `;
}

function bindEvents() {
  bindGlobalObjectDeselect();
  bindGlobalShortcuts();
  bindMenuEvents();
  document.querySelector("[data-action='create-workspace']")?.addEventListener("click", createStandaloneMarkdownDocument);
  document.querySelector("[data-action='open-markdown-file']")?.addEventListener("click", openMarkdownFile);
  document.querySelectorAll("[data-recent-workspace]").forEach((button) => {
    button.addEventListener("click", () => openRecentWorkspace(Number(button.dataset.recentWorkspace)));
  });
  document.querySelector("[data-action='save-document']")?.addEventListener("click", handleSaveDocumentRequest);
  document.querySelectorAll("[data-action='open-ai-assistant']").forEach((button) => {
    button.addEventListener("mousedown", (event) => {
      event.preventDefault();
    });
    button.addEventListener("click", () => openAiAssistant());
  });
  document.querySelector("[data-find-input]")?.addEventListener("input", handleFindInput);
  document.querySelector("[data-find-input]")?.addEventListener("keydown", handleFindKeydown);
  document.querySelector("[data-replace-input]")?.addEventListener("input", handleReplaceInput);
  document.querySelector("[data-replace-input]")?.addEventListener("keydown", handleReplaceKeydown);
  document.querySelectorAll("[data-find-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.findAction;
      console.log("find-action clicked:", action);
      if (action === "prev" || action === "next") {
        navigateFindResult(action === "prev" ? -1 : 1);
      } else if (action === "replace") {
        replaceCurrentMatch();
      } else if (action === "replace-all") {
        replaceAllMatches();
      } else if (action === "case-sensitive") {
        state.searchCaseSensitive = !state.searchCaseSensitive;
        updateFindState(state.searchQuery, true);
        render();
      } else if (action === "whole-word") {
        state.searchWholeWord = !state.searchWholeWord;
        updateFindState(state.searchQuery, true);
        render();
      } else if (action === "clear-find") {
        state.searchQuery = "";
        updateFindState("", true);
        render();
      } else if (action === "clear-replace") {
        state.replaceQuery = "";
        render();
      }
    });
  });
  document.addEventListener("keydown", handleGlobalEscape);
  bindDocumentFileDropEvents();
  document.querySelector(".editor-area")?.addEventListener("paste", handlePaste, { capture: true });
  document.querySelector(".editor-area")?.addEventListener("copy", handleCopy, { capture: true });
  document.querySelector(".editor-area")?.addEventListener("cut", handleCut, { capture: true });
  document.querySelector(".editor-area")?.addEventListener("keydown", handlePasteShortcut, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("click", handleEditorClick, { capture: true });
  document.querySelector(".editor")?.addEventListener("scroll", () => updateTableBubbleToolbar());
  document.querySelector(".source-editor")?.addEventListener("input", handleSourceInput);
  document.querySelector(".source-editor")?.addEventListener("keydown", handleSourceTab);
  document.querySelector("#tiptapEditor")?.addEventListener("click", handleMathClick, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("click", handleMermaidClick, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("click", handleSvgClick, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("click", handleImageClick, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("click", handleVideoClick, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("dblclick", handleMathDoubleClick, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("dblclick", handleMermaidDoubleClick, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("dblclick", handleSvgDoubleClick, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("dblclick", handleImageDoubleClick, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("dblclick", handleVideoDoubleClick, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("dblclick", handleCodeBlockDoubleClick, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("keydown", handleObjectKeydown, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("change", handleCodeBlockLanguageChange, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("click", handleCodeBlockCopy, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("mousedown", handleDocumentLinkPress, { capture: true });
  document.querySelector("#tiptapEditor")?.addEventListener("click", handleDocumentLinkClick, { capture: true });
  document.querySelectorAll("[data-command]").forEach((button) => {
    button.addEventListener("mousedown", (event) => {
      event.preventDefault();
    });
    button.addEventListener("click", () => {
      runEditorCommand(button.dataset.command);
      closeToolbarDropdownPanel(button);
      if (button.closest("[data-table-bubble]")) {
        closeTableBubbleMenu();
        requestAnimationFrame(() => updateTableBubbleToolbar());
      }
      });
  });
  bindTableBubbleEvents();

  bindSidebarEvents();

  document.querySelectorAll("[data-tab-close]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      closeDocumentTab(button.dataset.tabClose);
    });
  });

  document.querySelectorAll("[data-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      selectDocumentPath(button.dataset.tab);
    });
  });
}

function bindTableBubbleEvents() {
  const bubble = document.querySelector("[data-table-bubble]");
  if (!bubble) {
    return;
  }
  if (!tableBubbleCloseBound) {
    document.addEventListener("click", closeTableBubbleMenu);
    tableBubbleCloseBound = true;
  }
  bubble.addEventListener("mousedown", (event) => event.preventDefault());
  bubble.addEventListener("click", (event) => {
    event.stopPropagation();
    if (event.target.closest("[data-table-more]")) {
      bubble.classList.toggle("is-menu-open");
    }
  });
}

function bindMenuEvents() {
  if (!menuCloseBound) {
    document.addEventListener("click", closeAppMenus);
    menuCloseBound = true;
  }

  document.querySelectorAll("[data-menu-button]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const item = button.closest(".app-menu__item");
      const shouldOpen = !item.classList.contains("is-open");
      closeAppMenus();
      item.classList.toggle("is-open", shouldOpen);
    });
    
    button.addEventListener("mouseover", (event) => {
      const item = button.closest(".app-menu__item");
      if (!item.classList.contains("is-open")) {
        const anyMenuOpen = document.querySelector(".app-menu__item.is-open");
        if (anyMenuOpen) {
          closeAppMenus();
          item.classList.add("is-open");
        }
      }
    });
  });

  document.querySelectorAll("[data-menu-command]").forEach((button) => {
    button.addEventListener("mousedown", (event) => {
      event.preventDefault();
    });
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      closeAppMenus();
      runMenuCommand(button.dataset.menuCommand);
    });
  });
}

function bindGlobalShortcuts() {
  if (globalShortcutsBound) {
    return;
  }

  document.addEventListener("keydown", (event) => {
    if (isMindMapDiagramEvent(event)) {
      return;
    }
    const command = getAppShortcutCommand(event);
    if (!command || state.screen !== "shell") {
      return;
    }

    event.preventDefault();
    closeAppMenus();
    if (command === "ai-assistant") {
      openAiAssistant();
      return;
    }
    runMenuCommand(command);
  });
  globalShortcutsBound = true;
}

function closeAppMenus() {
  document.querySelectorAll(".app-menu__item.is-open").forEach((item) => {
    item.classList.remove("is-open");
  });
}

function closeToolbarDropdownPanel(button) {
  const group = button.closest?.(".tool-group--dropdown");
  if (!group) {
    return;
  }
  group.classList.add("is-panel-closed");
  const reopen = () => group.classList.remove("is-panel-closed");
  group.addEventListener("mouseleave", reopen, { once: true });
  window.setTimeout(reopen, 600);
}

async function runMenuCommand(command) {
  try {
    await runAppCommand(command, {
      state,
      editor,
      document,
      createStandaloneMarkdownDocument,
      openMarkdownFile,
      openRecentWorkspace,
      saveDocument,
      saveAsDocument,
      packageCurrentDocument,
      packageCurrentDocumentAsHtml,
      exportCurrentDocumentAsWord,
      openPdfExportModal,
      closeDocumentTab,
      runClipboardMenuCommand,
      selectCurrentDocument,
      render,
      setEditorZoom,
      applyOutlineCollapse,
      openMessageModal,
      runEditorCommand,
      openSettingsModal,
      printDocument,
      openHelpDocument,
    });
  } catch (error) {
    console.error(error);
    await openMessageModal({
      title: "操作失败",
      message: getErrorMessage(error, "命令执行失败，请稍后重试。"),
    });
  }
}

async function handleSaveDocumentRequest() {
  try {
    await saveDocument();
  } catch (error) {
    console.error(error);
    await openMessageModal({
      title: "保存失败",
      message: getErrorMessage(error, "无法保存当前 Markdown 文件。"),
    });
  }
}

function getLocalMarkdownLinkPathFromEvent(event) {
  const anchor = event.target.closest?.("a[href]");
  if (!anchor) return "";
  return resolveLocalMarkdownLink(anchor.getAttribute("href"), getSelectedDocumentAbsolutePath()) || "";
}

function claimDocumentLinkEvent(event) {
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation?.();
}

function claimDocumentLinkPressEvent(event) {
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation?.();
}

async function runClipboardMenuCommand(command) {
  focusCurrentEditable();

  if (command === "copy") {
    await copyEditorSelectionAsMarkdown();
    return;
  }

  if (command === "cut") {
    await cutEditorSelectionAsMarkdown();
    return;
  }

  if (command === "copy-plain") {
    await copyEditorSelectionAsPlainText();
    return;
  }

  if (command === "cut-plain") {
    await cutEditorSelectionAsPlainText();
    return;
  }

  if (command === "paste") {
    await pasteMarkdown();
    return;
  }

  if (command === "paste-plain") {
    await pastePlainText();
    return;
  }

  const succeeded = document.execCommand?.(command);
  if (!succeeded && command === "paste") {
    openMessageModal({
      title: "无法粘贴",
      message: "浏览器限制了菜单粘贴操作，请使用 Ctrl+V 粘贴内容。",
    });
  }
}

async function copyEditorSelectionAsMarkdown() {
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    const selectedText = sourceEditor.value.substring(sourceEditor.selectionStart, sourceEditor.selectionEnd);
    if (selectedText) {
      await navigator.clipboard.writeText(selectedText);
    }
    return;
  }

  if (!editor) return;

  const nativeSelection = getNativeEditorSelectionRange();
  const selection = nativeSelection
    ? TextSelection.create(editor.state.doc, nativeSelection.from, nativeSelection.to)
    : editor.state.selection;
  if (selection.empty) return;

  const markdown = serializeEditorSelection(selection, editor.state);
  try {
    await navigator.clipboard.writeText(markdown);
  } catch {
    document.execCommand?.("copy");
  }
}

async function cutEditorSelectionAsMarkdown() {
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    const selectedText = sourceEditor.value.substring(sourceEditor.selectionStart, sourceEditor.selectionEnd);
    if (selectedText) {
      await navigator.clipboard.writeText(selectedText);
      sourceEditor.value = sourceEditor.value.substring(0, sourceEditor.selectionStart) + sourceEditor.value.substring(sourceEditor.selectionEnd);
    }
    return;
  }

  if (!editor) return;

  const nativeSelection = getNativeEditorSelectionRange();
  const selection = nativeSelection
    ? TextSelection.create(editor.state.doc, nativeSelection.from, nativeSelection.to)
    : editor.state.selection;
  if (selection.empty) return;

  const markdown = serializeEditorSelection(selection, editor.state);
  await navigator.clipboard.writeText(markdown);
  if (nativeSelection) {
    deleteEditorSelectionRange(nativeSelection);
  } else {
    editor.chain().focus().deleteSelection().run();
  }
}

async function copyEditorSelectionAsPlainText() {
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    const selectedText = sourceEditor.value.substring(sourceEditor.selectionStart, sourceEditor.selectionEnd);
    if (selectedText) {
      await navigator.clipboard.writeText(stripMarkdownFormatting(selectedText));
    }
    return;
  }

  if (!editor) return;

  const nativeSelection = getNativeEditorSelectionRange();
  const selection = editor.state.selection;
  const plainText = nativeSelection?.text
    || (!selection.empty ? editor.state.doc.textBetween(selection.from, selection.to, "\n") : "");
  if (plainText) {
    await navigator.clipboard.writeText(plainText);
  }
}

async function cutEditorSelectionAsPlainText() {
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    const start = sourceEditor.selectionStart;
    const end = sourceEditor.selectionEnd;
    const selectedText = sourceEditor.value.substring(start, end);
    if (selectedText) {
      await navigator.clipboard.writeText(stripMarkdownFormatting(selectedText));
      sourceEditor.value = sourceEditor.value.substring(0, start) + sourceEditor.value.substring(end);
      sourceEditor.setSelectionRange(start, start);
      handleSourceInput({ target: sourceEditor });
    }
    return;
  }

  if (!editor) return;

  const nativeSelection = getNativeEditorSelectionRange();
  const selection = editor.state.selection;
  const plainText = nativeSelection?.text
    || (!selection.empty ? editor.state.doc.textBetween(selection.from, selection.to, "\n") : "");
  if (!plainText) return;

  await navigator.clipboard.writeText(plainText);
  if (nativeSelection) {
    deleteEditorSelectionRange(nativeSelection);
  } else {
    editor.chain().focus().deleteSelection().run();
  }
}

async function pasteMarkdown() {
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    const text = await navigator.clipboard.readText();
    sourceEditor.value = sourceEditor.value.substring(0, sourceEditor.selectionStart) + text + sourceEditor.value.substring(sourceEditor.selectionEnd);
    sourceEditor.focus();
    return;
  }

  if (!editor) return;

  try {
    const text = await navigator.clipboard.readText();
    if (editor.isActive("codeBlock") || editor.isActive("mermaidDiagram") || editor.isActive("svgDiagram") || editor.isActive("blockMath")) {
      editor.chain().focus().insertContent(text).run();
    } else {
      const parsed = parseMarkdown(text);
      if (parsed.content && parsed.content.length > 0) {
        editor.chain().focus().insertContent(parsed).run();
      } else {
        editor.chain().focus().insertContent(text).run();
      }
    }
  } catch {
    openMessageModal({
      title: "无法粘贴",
      message: "浏览器限制了粘贴操作，请使用 Ctrl+V 粘贴内容。",
    });
  }
}

async function pastePlainText() {
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    try {
      const text = await navigator.clipboard.readText();
      const plainText = stripMarkdownFormatting(text);
      sourceEditor.value = sourceEditor.value.substring(0, sourceEditor.selectionStart) + plainText + sourceEditor.value.substring(sourceEditor.selectionEnd);
      sourceEditor.focus();
    } catch {
      openMessageModal({
        title: "无法粘贴",
        message: "浏览器限制了粘贴操作，请使用 Ctrl+V 粘贴内容。",
      });
    }
    return;
  }

  if (!editor) return;

  try {
    const text = await navigator.clipboard.readText();
    if (text) {
      const plainText = stripMarkdownFormatting(text);
      editor.chain().focus().insertContent(plainText).run();
    }
  } catch (error) {
    console.error("pastePlainText error:", error);
    openMessageModal({
      title: "无法粘贴",
      message: "浏览器限制了粘贴操作，请使用 Ctrl+Shift+V 粘贴内容。",
    });
  }
}

function stripMarkdownFormatting(text) {
  let result = text;

  result = result.replace(/^#{1,6}\s+/gm, "");

  result = result.replace(/\*\*\*(.*?)\*\*\*/g, "$1");
  result = result.replace(/\*\*(.*?)\*\*/g, "$1");
  result = result.replace(/\*(.*?)\*/g, "$1");
  result = result.replace(/___(.*?)___/g, "$1");
  result = result.replace(/__(.*?)__/g, "$1");
  result = result.replace(/_(.*?)_/g, "$1");

  result = result.replace(/^>\s+/gm, "");

  result = result.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  result = result.replace(/\[([^\]]+)\]\[[^\]]+\]/g, "$1");

  result = result.replace(/`{3,}[^`]*`{3,}/g, "");
  result = result.replace(/`([^`]+)`/g, "$1");

  result = result.replace(/^[-*+]\s+/gm, "");
  result = result.replace(/^\d+\.\s+/gm, "");

  result = result.replace(/^\s*-{3,}\s*$/gm, "");
  result = result.replace(/^\s*={3,}\s*$/gm, "");

  result = result.replace(/^```\w*\s*$/gm, "");

  result = result.replace(/~~(.*?)~~/g, "$1");

  result = result.replace(/!\[[^\]]*\]\([^)]+\)/g, "");
  result = result.replace(/!\[[^\]]*\]\[[^\]]+\]/g, "");

  result = result.replace(/<[^>]+>/g, "");

  result = result.replace(/^\s*\|[\s:-]+\|\s*$/gm, "");

  result = result.replace(/^\|(.*)\|$/gm, "$1");

  result = result.replace(/\|/g, "\t");

  result = result.replace(/[^\S\n\r]{2,}/g, " ");

  result = result.replace(/^\s+$/gm, "");

  result = result.trim();

  return result;
}

function selectCurrentDocument() {
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    sourceEditor.focus();
    sourceEditor.select();
    return;
  }
  editor?.chain().focus().selectAll().run();
}

function focusCurrentEditable() {
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    sourceEditor.focus();
    return;
  }
  editor?.chain().focus().run();
}

function setEditorZoom(value) {
  const nextZoom = Math.min(1.6, Math.max(0.7, Number(value.toFixed(2))));
  if (state.editorZoom === nextZoom) {
    return;
  }
  state.editorZoom = nextZoom;
  document.querySelector(".shell")?.style.setProperty("--editor-zoom", String(nextZoom));
  refreshZoomMenuState();
}

function refreshZoomMenuState() {
  document.querySelectorAll('[data-menu-command="zoom-reset"]').forEach((button) => {
    const isActualSize = state.editorZoom === 1;
    button.classList.toggle("is-checked", isActualSize);
    const check = button.querySelector(".app-menu__check");
    if (check) {
      check.textContent = isActualSize ? "✓" : "";
    }
  });
}

function handleSourceInput(event) {
  if (!state.selectedPath) {
    return;
  }

  state.sourceDrafts[state.selectedPath] = event.target.value;
  markSelectedTabModified(true);
  refreshEditorMetadata();
  refreshOutlineView();
  updateFindState(state.searchQuery, true);
}

function handleSourceTab(event) {
  if (event.key !== "Tab" || event.ctrlKey || event.metaKey || event.altKey) {
    return;
  }

  event.preventDefault();
  const result = updateSourceTextForTab(
    event.target.value,
    event.target.selectionStart,
    event.target.selectionEnd,
    event.shiftKey,
  );
  event.target.value = result.value;
  event.target.setSelectionRange(result.selectionStart, result.selectionEnd);
  handleSourceInput(event);
}

function getSourceText(path) {
  if (path === state.selectedPath) {
    syncActiveSourceEditorDraft();
  }
  return getSourceDocumentText(path, {
    documents: state.documents,
    sourceDrafts: state.sourceDrafts,
  });
}

async function toggleSourceView() {
  if (!state.selectedPath) {
    return;
  }

  const rootPath = state.workspaceAdapter?.getWorkspaceInfo?.()?.rootPath || "";
  const fullBasePath = isLocalAbsolutePath(state.selectedPath) 
    ? state.selectedPath 
    : (rootPath ? `${rootPath.replace(/\\/g, "/").replace(/\/$/, "")}/${state.selectedPath}` : state.selectedPath);

  if (state.editorMode === "source") {
    const sourceHeadingIndex = getSourceHeadingIndexAtViewport();
    const sourceScrollRatio = getSourceScrollRatio();
    const markdown = getSourceText(state.selectedPath);
    const parsed = hydrateImagePreviews(parseMarkdown(markdown), state.files, {
      basePath: fullBasePath,
    });
    state.documents[state.selectedPath] = isTauriRuntime()
      ? await hydrateLocalImagePreviews(parsed, loadLocalImageResource, { basePath: fullBasePath })
      : parsed;
    state.editorMode = "visual";
    render({ saveScroll: false, restoreScroll: false, autoFocus: false });
    restoreVisualPositionAfterModeSwitch(sourceHeadingIndex, sourceScrollRatio);
    return;
  }

  saveSelectedDocumentScrollPosition();
  const visualHeadingIndex = getVisualHeadingIndexAtViewport() ?? getVisualHeadingIndexAtSelection();
  const visualScrollRatio = getVisualScrollRatio();
  if (editor) {
    flushMindMapEdits(editor.view.dom);
    state.documents[state.selectedPath] = editor.getJSON();
  }
  const currentDoc = getCurrentDocument();
  const serialized = serializeMarkdown(currentDoc, {
    basePath: fullBasePath,
  });
  state.sourceDrafts[state.selectedPath] = serialized;
  state.editorMode = "source";
  render({ saveScroll: false, restoreScroll: false, autoFocus: false });
  restoreSourcePositionAfterModeSwitch(visualHeadingIndex, visualScrollRatio);
}

function getVisualHeadingIndexAtSelection() {
  if (!editor) {
    return null;
  }
  const selectionPos = editor.state.selection?.from ?? 0;
  return getVisualHeadingIndexBeforePos(selectionPos);
}

function getVisualHeadingIndexAtViewport() {
  const editorScroll = document.querySelector("article.editor");
  if (!editor || !editorScroll) {
    return null;
  }
  const headingEls = [...editor.view.dom.querySelectorAll("h1, h2, h3, h4, h5, h6")];
  if (!headingEls.length) {
    return null;
  }
  const editorRect = editorScroll.getBoundingClientRect();
  const viewportAnchor = editorRect.top + editorScroll.clientHeight / 3;
  const headingAnchors = headingEls.map((heading) => {
    const rect = heading.getBoundingClientRect();
    return rect.top + rect.height / 2;
  });
  return findNearestAnchorIndex(headingAnchors, viewportAnchor);
}

function getVisualHeadingIndexBeforePos(selectionPos) {
  let headingIndex = -1;
  let currentHeadingIndex = null;
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name !== "heading") {
      return;
    }
    headingIndex += 1;
    if (pos <= selectionPos) {
      currentHeadingIndex = headingIndex;
    }
  });
  return currentHeadingIndex;
}

function getVisualScrollRatio() {
  const editorScroll = document.querySelector("article.editor");
  if (!editorScroll) {
    return 0;
  }
  const maxScroll = Math.max(1, editorScroll.scrollHeight - editorScroll.clientHeight);
  return editorScroll.scrollTop / maxScroll;
}

function getSourceHeadingIndexAtViewport() {
  const sourceEditor = document.querySelector(".source-editor");
  if (!sourceEditor) {
    return null;
  }
  const headingAnchors = measureSourceHeadingAnchors(sourceEditor);
  const viewportAnchor = sourceEditor.scrollTop + sourceEditor.clientHeight / 3;
  return findNearestAnchorIndex(
    headingAnchors.map((heading) => heading.top),
    viewportAnchor,
  );
}

function measureSourceHeadingAnchors(sourceEditor) {
  const headings = [];
  const headingPattern = /^(#{1,6})[ \t]+(.+)$/gm;
  let match = headingPattern.exec(sourceEditor.value);
  while (match) {
    headings.push({ from: match.index, to: match.index + match[0].length });
    match = headingPattern.exec(sourceEditor.value);
  }
  if (!headings.length) {
    return [];
  }

  const style = getComputedStyle(sourceEditor);
  const mirror = document.createElement("div");
  Object.assign(mirror.style, {
    position: "fixed",
    left: "-100000px",
    top: "0",
    width: `${sourceEditor.clientWidth}px`,
    minHeight: "0",
    margin: "0",
    padding: style.padding,
    border: "0",
    boxSizing: "border-box",
    visibility: "hidden",
    pointerEvents: "none",
    whiteSpace: "pre-wrap",
    overflowWrap: style.overflowWrap,
    wordBreak: style.wordBreak,
    tabSize: style.tabSize,
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontStyle: style.fontStyle,
    fontWeight: style.fontWeight,
    lineHeight: style.lineHeight,
    letterSpacing: style.letterSpacing,
  });

  const markers = [];
  let offset = 0;
  headings.forEach((heading) => {
    mirror.append(document.createTextNode(sourceEditor.value.slice(offset, heading.from)));
    const marker = document.createElement("span");
    marker.textContent = "\u200b";
    mirror.append(marker);
    markers.push(marker);
    offset = heading.from;
  });
  mirror.append(document.createTextNode(sourceEditor.value.slice(offset)));
  document.body.append(mirror);
  const measured = headings.map((heading, index) => ({
    ...heading,
    top: markers[index].offsetTop,
  }));
  mirror.remove();
  return measured;
}

function getSourceScrollRatio() {
  const sourceEditor = document.querySelector(".source-editor");
  if (!sourceEditor) {
    return 0;
  }
  const sourceScroll = getSourceScrollContainer(sourceEditor);
  const maxScroll = Math.max(1, sourceScroll.scrollHeight - sourceScroll.clientHeight);
  return sourceScroll.scrollTop / maxScroll;
}

function restoreSourcePositionAfterModeSwitch(headingIndex, fallbackRatio) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (headingIndex !== null) {
      navigateToSourceHeading(headingIndex);
      return;
    }
    const sourceEditor = document.querySelector(".source-editor");
    if (sourceEditor) {
      const sourceScroll = getSourceScrollContainer(sourceEditor);
      const maxScroll = Math.max(0, sourceScroll.scrollHeight - sourceScroll.clientHeight);
      sourceScroll.scrollTop = Math.round(maxScroll * (fallbackRatio || 0));
      saveSelectedDocumentScrollPosition();
    }
  }));
}

function restoreVisualPositionAfterModeSwitch(headingIndex, fallbackRatio) {
  const editorScroll = document.querySelector("article.editor");
  if (headingIndex !== null) {
    let attemptsLeft = 30;
    const restoreHeading = () => requestAnimationFrame(() => {
      if (scrollVisualEditorToHeading(headingIndex)) {
        saveSelectedDocumentScrollPosition();
        return;
      }
      attemptsLeft -= 1;
      if (attemptsLeft > 0) {
        restoreHeading();
        return;
      }
      restoreScrollRatioWhenReady(
        editorScroll,
        fallbackRatio,
        requestAnimationFrame,
        30,
        saveSelectedDocumentScrollPosition,
      );
    });
    restoreHeading();
    return;
  }
  restoreScrollRatioWhenReady(
    editorScroll,
    fallbackRatio,
    requestAnimationFrame,
    30,
    saveSelectedDocumentScrollPosition,
  );
}

function scrollVisualEditorToHeading(index) {
  const editorScroll = document.querySelector("article.editor");
  const heading = editor?.view.dom.querySelectorAll("h1, h2, h3, h4, h5, h6")[index];
  if (!editorScroll || !heading) {
    return false;
  }

  const editorRect = editorScroll.getBoundingClientRect();
  const headingRect = heading.getBoundingClientRect();
  editorScroll.scrollTop = Math.max(
    0,
    editorScroll.scrollTop
      + headingRect.top
      - editorRect.top
      - editorScroll.clientHeight / 3
      + headingRect.height / 2,
  );
  return true;
}

async function handleDocumentLinkClick(event) {
  const anchor = event.target.closest?.("a[href]");
  
  const path = getLocalMarkdownLinkPathFromEvent(event);

  if (anchor) {
    claimDocumentLinkEvent(event);
  }

  if (!path) return;

  restoreDocumentLinkPressTabState();
  if (state.openTabs.some((tab) => tab.path === path)) {
    selectDocumentPath(path);
    return;
  }

  const adapter = state.workspaceAdapter || createWorkspaceAdapter();
  try {
    const markdown = await adapter.readTextFilePath(path);
    const parsed = parseMarkdown(markdown);
    state.files[path] = markdown;
    state.documents[path] = isTauriRuntime()
      ? await hydrateLocalImagePreviews(parsed, loadLocalImageResource, { basePath: path })
      : parsed;
    state.paths = [...new Set([...state.paths, path])];
    state.openTabs.push({ name: fileName(path), path, modified: false });
    selectDocumentPath(path);
  } catch {
    await openMessageModal({ title: "无法打开链接", message: "无法读取 Markdown 文件：\n" + path });
  }
}

function handleDocumentLinkPress(event) {
  const anchor = event.target.closest?.("a[href]");
  const path = getLocalMarkdownLinkPathFromEvent(event);

  if (!path) return;
  
  if (anchor) {
    claimDocumentLinkPressEvent(event);
  }
  
  rememberDocumentLinkPressTabState();
}

function rememberDocumentLinkPressTabState() {
  const tab = state.openTabs.find((item) => item.path === state.selectedPath);
  documentLinkPressTabState = tab
    ? { path: tab.path, modified: tab.modified }
    : null;
}

function restoreDocumentLinkPressTabState() {
  if (!documentLinkPressTabState) return;
  const { path, modified } = documentLinkPressTabState;
  state.openTabs = setTabModified(state.openTabs, path, modified);
  documentLinkPressTabState = null;
}

function handleFindInput(event) {
  updateFindState(event.target.value);
}

function handleFindKeydown(event) {
  if (event.key === "Escape") {
    if (state.showReplace) {
      state.showReplace = false;
      render();
      document.querySelector("[data-find-input]")?.focus();
    }
    return;
  }
  if (event.key !== "Enter") {
    return;
  }

  event.preventDefault();
  navigateFindResult(event.shiftKey ? -1 : 1);
}

function handleReplaceInput(event) {
  state.replaceQuery = event.target.value;
}

function handleReplaceKeydown(event) {
}

function handleGlobalEscape(event) {
  if (isMindMapDiagramEvent(event)) {
    return;
  }
  if (event.key === "Escape" && state.showReplace) {
    state.showReplace = false;
    render();
    document.querySelector("[data-find-input]")?.focus();
  }
}

function replaceCurrentMatch() {
  if (!state.searchMatches.length || state.activeSearchIndex < 0) {
    return;
  }

  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    replaceSourceMatch(sourceEditor);
    return;
  }

  replaceVisualMatch();
}

function replaceSourceMatch(sourceEditor) {
  const match = state.searchMatches[state.activeSearchIndex];
  if (!match) {
    return;
  }

  const text = sourceEditor.value;
  const before = text.slice(0, match.from);
  const after = text.slice(match.to);
  sourceEditor.value = before + state.replaceQuery + after;

  const newCursorPos = match.from + state.replaceQuery.length;
  sourceEditor.setSelectionRange(newCursorPos, newCursorPos);
  sourceEditor.focus();

  updateFindState(state.searchQuery, true);
}

function replaceVisualMatch() {
  console.log("replaceVisualMatch called");
  if (!editor) {
    console.log("replaceVisualMatch: editor is null");
    return;
  }

  let matchIndex = state.activeSearchIndex;
  if (matchIndex < 0 && state.searchMatches.length > 0) {
    matchIndex = 0;
  }

  const match = state.searchMatches[matchIndex];
  if (!match) {
    console.log("replaceVisualMatch: no match found");
    return;
  }

  const replace = state.replaceQuery;

  const tr = editor.state.tr;
  tr.deleteRange(match.from, match.to);
  tr.insertText(replace, match.from);
  editor.view.dispatch(tr);

  updateFindState(state.searchQuery, true);
}

function replaceAllMatches() {
  if (!state.searchMatches.length) {
    return;
  }

  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    replaceAllSourceMatches(sourceEditor);
    return;
  }

  replaceAllVisualMatches();
}

function replaceAllSourceMatches(sourceEditor) {
  let text = sourceEditor.value;
  const query = state.searchQuery;
  const replace = state.replaceQuery;

  text = text.split(query).join(replace);
  sourceEditor.value = text;
  sourceEditor.focus();

  updateFindState(state.searchQuery, true);
}

function replaceAllVisualMatches() {
  console.log("replaceAllVisualMatches called");
  if (!editor || !state.searchMatches.length) {
    console.log("replaceAllVisualMatches: editor=", editor, "matches=", state.searchMatches.length);
    return;
  }

  const replace = state.replaceQuery;

  const changes = [...state.searchMatches];
  changes.sort((a, b) => b.from - a.from);
  
  console.log("replaceAllVisualMatches: found", changes.length, "changes");
  
  const tr = editor.state.tr;
  
  for (const change of changes) {
    tr.deleteRange(change.from, change.to);
    tr.insertText(replace, change.from);
  }
  
  editor.view.dispatch(tr);

  updateFindState(state.searchQuery, true);
}

function updateFindState(query, keepActive = false) {
  state.searchQuery = query;
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    state.searchMatches = findTextMatches(sourceEditor.value, query, {
      caseSensitive: state.searchCaseSensitive,
      wholeWord: state.searchWholeWord,
    });
  } else if (editor) {
    state.searchMatches = findMatchesInDoc(editor.state.doc, query, {
      caseSensitive: state.searchCaseSensitive,
      wholeWord: state.searchWholeWord,
    });
  } else {
    state.searchMatches = [];
  }
  if (!state.searchMatches.length) {
    state.activeSearchIndex = -1;
  } else if (!keepActive || state.activeSearchIndex < 0) {
    state.activeSearchIndex = 0;
  } else {
    state.activeSearchIndex = Math.min(state.activeSearchIndex, state.searchMatches.length - 1);
  }
  updateFindCount();
  applyFindHighlights();
}

function findMatchesInDoc(doc, query, options) {
  const { caseSensitive = false, wholeWord = false } = options;
  const needle = query.trim();
  if (!needle) {
    return [];
  }

  const matches = [];
  doc.descendants((node, pos) => {
    if (node.isText && node.text) {
      let text = node.text;
      let searchText = caseSensitive ? text : text.toLowerCase();
      let searchNeedle = caseSensitive ? needle : needle.toLowerCase();
      let index = searchText.indexOf(searchNeedle);

      while (index !== -1) {
        if (wholeWord) {
          const prevChar = index > 0 ? text[index - 1] : '';
          const nextChar = index + needle.length < text.length ? text[index + needle.length] : '';
          const isWordChar = (char) => /[a-zA-Z0-9_]/.test(char);
          if (!isWordChar(prevChar) && !isWordChar(nextChar)) {
            matches.push({ from: pos + index, to: pos + index + needle.length });
          }
        } else {
          matches.push({ from: pos + index, to: pos + index + needle.length });
        }
        index = searchText.indexOf(searchNeedle, index + needle.length);
      }
    }
    return true;
  });

  return matches;
}

function navigateFindResult(direction) {
  if (!state.searchMatches.length) {
    return;
  }

  state.activeSearchIndex = (
    state.activeSearchIndex + direction + state.searchMatches.length
  ) % state.searchMatches.length;
  updateFindCount();

  const match = state.searchMatches[state.activeSearchIndex];
  if (match && editor) {
    const tr = editor.state.tr.setSelection(
      new TextSelection(editor.state.doc.resolve(match.from), editor.state.doc.resolve(match.to))
    );
    editor.view.dispatch(tr);
    editor.view.focus();

    setTimeout(() => {
      applyFindHighlights();
    }, 100);
  } else {
    applyFindHighlights();
  }
}

window.navigateFindResult = navigateFindResult;

function updateFindCount() {
  const count = document.querySelector("[data-find-count]");
  if (count) {
    count.textContent = renderFindCount();
  }
}

function getSearchText() {
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    return sourceEditor.value;
  }

  const editorRoot = document.querySelector("#tiptapEditor .ProseMirror");
  if (!editorRoot) {
    return "";
  }
  return collectSearchText(editorRoot).text;
}

function applyFindHighlights() {
  clearFindHighlights();
  if (!state.searchMatches.length) {
    return;
  }

  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    selectSourceMatch(sourceEditor);
    return;
  }

  if (!editor || !("Highlight" in window) || !CSS.highlights) {
    return;
  }

  ensureFindHighlightStyles();
  const ranges = state.searchMatches
    .map((match) => createRangeFromPMPositions(match.from, match.to))
    .filter(Boolean);
  const activeRange = ranges[state.activeSearchIndex];

  if (ranges.length) {
    CSS.highlights.set("pme-find", new Highlight(...ranges));
  }
  if (activeRange) {
    CSS.highlights.set("pme-find-active", new Highlight(activeRange));
    scrollRangeIntoView(activeRange);
  }
}

function createRangeFromPMPositions(from, to) {
  try {
    const $from = editor.state.doc.resolve(from);
    const $to = editor.state.doc.resolve(to);
    
    const range = document.createRange();
    
    const fromNode = editor.view.domAtPos(from);
    const toNode = editor.view.domAtPos(to);
    
    range.setStart(fromNode.node, fromNode.offset);
    range.setEnd(toNode.node, toNode.offset);
    
    return range;
  } catch (e) {
    console.warn("createRangeFromPMPositions error:", e);
    return null;
  }
}

function ensureFindHighlightStyles() {
  if (document.querySelector("#pme-find-highlight-styles")) {
    return;
  }

  const style = document.createElement("style");
  style.id = "pme-find-highlight-styles";
  style.textContent = `
    ::highlight(pme-find) {
      background: rgba(255, 213, 102, 0.52);
    }
    ::highlight(pme-find-active) {
      background: rgba(255, 172, 64, 0.72);
    }
  `;
  document.head.appendChild(style);
}

function clearFindHighlights() {
  if (CSS.highlights) {
    CSS.highlights.delete("pme-find");
    CSS.highlights.delete("pme-find-active");
  }
}

function collectSearchText(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => (
      node.nodeValue.trim() && isSearchableTextNode(node)
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT
    ),
  });
  const textNodes = [];
  let text = "";
  let node = walker.nextNode();

  while (node) {
    textNodes.push({ node, start: text.length, end: text.length + node.nodeValue.length });
    text += node.nodeValue;
    node = walker.nextNode();
  }

  return { text, textNodes };
}

function isSearchableTextNode(node) {
  const parent = node.parentElement;
  if (!parent) {
    return false;
  }

  if (parent.closest("[aria-hidden='true'], .mermaid-diagram__controls")) {
    return false;
  }

  for (let element = parent; element; element = element.parentElement) {
    if (isIgnoredSearchElementName(element.localName || element.tagName)) {
      return false;
    }
  }

  return true;
}

function createRangeFromTextOffsets(textNodes, from, to) {
  const start = textNodes.find((item) => from >= item.start && from < item.end);
  const end = textNodes.find((item) => to > item.start && to <= item.end);
  if (!start || !end) {
    return null;
  }

  const range = document.createRange();
  range.setStart(start.node, from - start.start);
  range.setEnd(end.node, to - end.start);
  return range;
}

function scrollRangeIntoView(range) {
  const element = range.startContainer.parentElement;
  if (!element) return;

  const scrollContainer = document.querySelector("article.editor");
  if (scrollContainer) {
    const containerRect = scrollContainer.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();

    const paddingTop = 60;
    const paddingBottom = 60;
    const containerInnerTop = containerRect.top + paddingTop;
    const containerInnerBottom = containerRect.bottom - paddingBottom;

    if (elementRect.top < containerInnerTop || elementRect.bottom > containerInnerBottom) {
      const currentScrollTop = scrollContainer.scrollTop;
      const scrollOffset = elementRect.top - containerRect.top - paddingTop;
      const targetScrollTop = currentScrollTop + scrollOffset;

      scrollContainer.scrollTo({
        top: Math.max(0, targetScrollTop),
        behavior: "smooth",
      });
    }
  } else {
    element.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
  }
}

function selectSourceMatch(sourceEditor) {
  const match = state.searchMatches[state.activeSearchIndex];
  if (!match) {
    return;
  }

  sourceEditor.focus();
  sourceEditor.setSelectionRange(match.from, match.to);
}

function bindGlobalObjectDeselect() {
  if (objectDeselectBound) {
    return;
  }

  document.addEventListener("pointerdown", handleGlobalObjectDeselect, { capture: true });
  objectDeselectBound = true;
}

function handleGlobalObjectDeselect(event) {
  if (!editor || event.target.closest?.(".text-modal, .app-menu, .bubble-menu, [data-table-bubble], .drag-handle")) {
    return;
  }

  const { selection } = editor.state;
  if (!(selection instanceof NodeSelection) || !isEditableObjectNode(selection.node)) {
    return;
  }

  if (isObjectInteractionTarget(event.target)) {
    return;
  }

  clearObjectSelection(selection.from);
}

function isObjectInteractionTarget(target) {
  return Boolean(target.closest?.([
    ".ProseMirror-selectednode",
    ".tiptap-mathematics-render",
    ".mermaid-diagram",
    ".mermaid-diagram__controls",
    ".mindmap-diagram",
    ".mindmap-diagram__viewport",
    ".drag-handle",
    "#tiptapEditor .ProseMirror img",
  ].join(",")));
}

function clearObjectSelection() {
  const { state, view } = editor;
  view.dispatch(state.tr.setSelection(TextSelection.atEnd(state.doc)));
}

async function createWorkspace(options = {}) {
  const name = options.name || "MyProject";
  const adapter = options.adapter || createWorkspaceAdapter();

  try {
    const workspace = await adapter.createWorkspace(name, { parentPath: options.parentPath });
    if (workspace) {
      openWorkspace(
        workspace.projectName,
        getWorkspacePaths(workspace.files, workspace.paths),
        workspace.files,
        adapter,
        workspace.assetIndex,
        workspace.selectedPath,
      );
      return;
    }
  } catch (error) {
    if (error.name === "AbortError") {
      return;
    }
    console.error(error);
    if (adapter.canPersist) {
      await openMessageModal({ title: "创建失败", message: "无法创建项目，请检查目录权限后重试。" });
      return;
    }
  }
  if (adapter.canPersist) {
    return;
  }

  const snapshot = createWorkspaceSnapshot(name);
  const files = {
    ...snapshot.files,
    "Design.md": "# Design\n\nDocument your system here.\n",
  };
  const paths = getWorkspacePaths(files, initialFiles);
  openWorkspace(name, paths, files);
}

function createStandaloneMarkdownDocument() {
  if (state.screen === "shell" && state.selectedPath && state.openTabs.length > 0) {
    addNewUntitledTab();
    return;
  }

  const path = "Untitled.md";
  const markdown = "";
  Object.assign(state, createStandaloneMarkdownSession({ path, markdown, parseMarkdown }));
  state.workspaceAdapter = createWorkspaceAdapter();
  render();
}

function addNewUntitledTab() {
  saveSelectedDocumentScrollPosition();
  addUntitledMarkdownSession(state, { getNextUntitledPath, parseMarkdown });
  render({ saveScroll: false });
}

async function openRecentWorkspace(index) {
  const recentWorkspace = getRecentWorkspaces()[index];
  if (!recentWorkspace) {
    return;
  }

  const adapter = createWorkspaceAdapter();
  try {
    const workspace = recentWorkspace.kind === "tauri-file"
      ? await adapter.openRecentMarkdownFile?.(recentWorkspace)
      : await adapter.openRecentWorkspace(recentWorkspace);
    if (workspace) {
      if (state.screen === "shell" && state.openTabs.length > 0) {
        const targetPath = workspace.selectedPath || Object.keys(workspace.files)[0];
        if (targetPath && workspace.files[targetPath]) {
          state.files[targetPath] = workspace.files[targetPath];
          openMarkdownDocumentSession(state, targetPath, {
            openTab,
            parseMarkdown,
            hydrateImagePreviews,
            fileName,
          });
          render();
          return;
        }
      }
      openWorkspace(
        workspace.projectName,
        getWorkspacePaths(workspace.files, workspace.paths),
        workspace.files,
        adapter,
        workspace.assetIndex,
        workspace.selectedPath,
      );
      return;
    }
    await openMessageModal({
      title: "无法直接打开",
      message: "浏览器版无法记住真实文件路径，请点击打开 Markdown 重新选择文件。",
    });
  } catch (error) {
    console.error(error);
    await openMessageModal({
      title: "打开失败",
      message: "最近文件可能已经移动或删除，请重新选择 Markdown 文件。",
    });
  }
}

function openSampleWorkspace() {
  const snapshot = createWorkspaceSnapshot("MyProject");
  openWorkspace("MyProject", initialFiles, {
    "README.md": "# MyProject\n\nStart writing with PME.\n\n- Workspace\n- Markdown\n",
    "Design.md": "# Design\n\n> Keep files portable\n\n![Architecture](assets/image001.png)\n",
  });
}

async function openFolder() {
  const adapter = createWorkspaceAdapter();

  try {
    const workspace = await adapter.openWorkspace();
    if (workspace) {
      openWorkspace(
        workspace.projectName,
        getWorkspacePaths(workspace.files, workspace.paths),
        workspace.files,
        adapter,
        workspace.assetIndex,
        workspace.selectedPath,
      );
      return;
    }
    if (adapter.canPersist) {
      return;
    }
    openSampleWorkspace();
  } catch (error) {
    if (error.name !== "AbortError") {
      console.error(error);
    }
  }
}

async function openMarkdownFile() {
  const adapter = createWorkspaceAdapter();
  try {
    const workspace = await adapter.openMarkdownFile();
    if (!workspace) {
      return;
    }
    if (state.screen === "shell" && state.selectedPath && state.openTabs.length > 0) {
      await addMarkdownFileToWorkspace(workspace, adapter);
    } else {
      openWorkspace(
        workspace.projectName,
        getWorkspacePaths(workspace.files, workspace.paths),
        workspace.files,
        adapter,
        workspace.assetIndex,
        workspace.selectedPath,
      );
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      console.error(error);
      await openMessageModal({ title: "打开失败", message: "无法打开 Markdown 文件。" });
    }
  }
}

async function addMarkdownFileToWorkspace(workspace, adapter) {
  const added = await addMarkdownFileSession(state, workspace, {
    adapter,
    parseMarkdown,
    hydrateImagePreviews,
    hydrateDocument: isTauriRuntime() ? (doc, options) => hydrateLocalImagePreviews(doc, loadLocalImageResource, options) : null,
    buildWorkspaceTree,
    fileName,
  });
  if (!added) {
    return;
  }
  rememberWorkspace(adapter?.getWorkspaceInfo?.());
  render();
}

async function createMarkdownDocument() {
  if (state.screen !== "shell") {
    return;
  }

  const fileName = await openTextInputModal({
    title: "鏂板缓 Markdown",
    label: "文件名",
    value: "Untitled.md",
    placeholder: "Notes.md",
  });
  if (fileName === null) {
    return;
  }

  const path = createMarkdownFilePath(fileName);
  if (!path) {
    await openMessageModal({ title: "文件名无效", message: "请不要使用路径或特殊字符。" });
    return;
  }
  if (state.files[path] !== undefined) {
    await openMessageModal({ title: "无法创建", message: "已存在同名文件。" });
    return;
  }

  const { markdown } = createMarkdownFileSession(state, path, {
    parseMarkdown,
    getWorkspacePaths,
    buildWorkspaceTree,
  });
  if (state.workspaceAdapter?.canPersist) {
    await state.workspaceAdapter.writeTextFile(path, markdown);
  }
  openDocument(path);
}

async function saveAsDocument() {
  if (!state.selectedPath) {
    await openMessageModal({ title: "无法保存", message: "请先打开一个 Markdown 文件。" });
    return;
  }

  syncSelectedDocumentToState();
  const defaultFileName = getDefaultMarkdownSaveFileName(state.files[state.selectedPath], fileName(state.selectedPath));
  const savedPath = await saveTextExport(defaultFileName, state.files[state.selectedPath]);
  if (!savedPath) {
    return;
  }
  adoptSavedMarkdownPath(savedPath);
  render();
}

function syncSelectedDocumentToState() {
  if (!state.selectedPath) {
    return;
  }

  if (state.editorMode === "source") {
    state.files[state.selectedPath] = getSourceText(state.selectedPath);
    state.documents[state.selectedPath] = hydrateImagePreviews(parseMarkdown(state.files[state.selectedPath]), state.files, {
      basePath: state.selectedPath,
    });
  } else if (editor) {
    flushMindMapEdits(editor.view.dom);
    state.documents[state.selectedPath] = editor.getJSON();
    state.files[state.selectedPath] = serializeMarkdown(getCurrentDocument(), {
      basePath: state.selectedPath,
    });
  }
}

async function openWorkspace(projectName, paths, files, workspaceAdapter = null, assetIndex = {}, selectedPath = "") {
  Object.assign(state, createOpenedWorkspaceSession({
    projectName,
    paths,
    files,
    workspaceAdapter,
    assetIndex,
    selectedPath,
    parseMarkdown,
    hydrateImagePreviews,
    buildWorkspaceTree,
    fileName,
  }));
  if (isTauriRuntime()) {
    const rootPath = workspaceAdapter?.getWorkspaceInfo?.()?.rootPath || "";
    state.documents = await hydrateDocumentMapLocalImages(state.documents, loadLocalImageResource, rootPath);
  }
  rememberWorkspace(workspaceAdapter?.getWorkspaceInfo?.());
  render();
}

function getRecentWorkspaces() {
  return readRecentWorkspaces(localStorage, RECENT_WORKSPACES_KEY, MAX_RECENT_WORKSPACES);
}

function rememberWorkspace(workspaceInfo) {
  rememberRecentWorkspace(localStorage, RECENT_WORKSPACES_KEY, workspaceInfo, MAX_RECENT_WORKSPACES);
}

function openDocument(path) {
  saveSelectedDocumentScrollPosition();
  openMarkdownDocumentSession(state, path, {
    openTab,
    parseMarkdown,
    hydrateImagePreviews,
    fileName,
  });
  render({ saveScroll: false });
}

function selectDocumentPath(path) {
  if (!path || path === state.selectedPath) {
    return;
  }

  saveSelectedDocumentScrollPosition();
  state.selectedPath = path;
  render({ saveScroll: false });
}

async function closeDocumentTab(path) {
  console.log("DEBUG: closeDocumentTab called for path", path);
  const tab = state.openTabs.find((item) => item.path === path);
  console.log("DEBUG: found tab", tab);
  console.log("DEBUG: tab.modified", tab?.modified);
  if (!tab) {
    return;
  }
  if (tab.modified && !await openConfirmModal({
    title: "关闭标签页",
    message: `“${tab.name}”尚未保存，确定关闭这个标签页吗？`,
    confirmLabel: "关闭",
  })) {
    return;
  }

  if (state.selectedPath === path) {
    saveSelectedDocumentScrollPosition();
    syncSelectedDocumentToState();
  }

  const result = closeOpenTab(state.openTabs, state.selectedPath, path);
  state.openTabs = result.openTabs;
  state.selectedPath = result.selectedPath;
  render({ saveScroll: false });
}

async function saveDocument() {
  if (!state.selectedPath) {
    return;
  }

  syncSelectedDocumentToState();
  const savedDirectly = await trySaveMarkdownPath(state.selectedPath, state.files[state.selectedPath]);
  if (!savedDirectly) {
    const defaultFileName = getDefaultMarkdownSaveFileName(state.files[state.selectedPath], fileName(state.selectedPath));
    const savedPath = await saveTextExport(defaultFileName, state.files[state.selectedPath]);
    if (!savedPath) {
      return;
    }
    adoptSavedMarkdownPath(savedPath);
  }
  markSelectedTabModified(false);
  render();
}

function canSaveSelectedPathDirectly() {
  return canSaveMarkdownPathDirectly(state.selectedPath, state.workspaceAdapter);
}

async function trySaveMarkdownPath(path, content) {
  const attempts = [];
  const persistedFilePath = getPersistedMarkdownFilePath(path);
  if (persistedFilePath && state.workspaceAdapter?.writeTextFilePath) {
    attempts.push({
      label: `writeTextFilePath(${persistedFilePath})`,
      run: () => state.workspaceAdapter.writeTextFilePath(persistedFilePath, content),
    });
  }
  if (canSaveMarkdownPathDirectly(path, state.workspaceAdapter)) {
    attempts.push({
      label: `writeTextFile(${path})`,
      run: () => state.workspaceAdapter.writeTextFile(path, content),
    });
  }
  if (!attempts.length) {
    return false;
  }

  const failures = [];
  for (const attempt of attempts) {
    try {
      await attempt.run();
      return true;
    } catch (error) {
      failures.push({
        label: attempt.label,
        message: getErrorMessage(error, "unknown error"),
      });
      console.error("Markdown save attempt failed:", attempt.label, error);
    }
  }
  throw new Error(formatSaveFailureMessage(failures));
}

function formatSaveFailureMessage(failures) {
  const permissionFailure = failures.find((failure) => isPermissionDeniedError(failure.message));
  if (permissionFailure) {
    return [
      "没有权限写入这个 Markdown 文件。",
      "",
      extractSaveTarget(permissionFailure.label),
      "",
      `系统返回：${permissionFailure.message}`,
      "",
      "请使用“文件 > 另存为”保存到桌面、文档或其他可写目录；微信/临时缓存目录里的文件有时会被系统或应用锁定，PME 不能直接覆盖。",
    ].join("\n");
  }

  const missingFailure = failures.find((failure) => isMissingFileError(failure.message));
  if (missingFailure) {
    return [
      "原始 Markdown 文件已经不存在，无法覆盖保存。",
      "",
      extractSaveTarget(missingFailure.label),
      "",
      `系统返回：${missingFailure.message}`,
      "",
      "请使用“文件 > 另存为”重新选择保存位置。",
    ].join("\n");
  }

  return [
    "保存失败，所有可用保存方式都没有成功。",
    "",
    ...failures.map((failure) => `${failure.label}: ${failure.message}`),
  ].join("\n");
}

function isPermissionDeniedError(message) {
  return /拒绝访问|access is denied|permission denied|os error 5/i.test(message || "");
}

function isMissingFileError(message) {
  return /no such file|not found|不存在|no longer exists/i.test(message || "");
}

function extractSaveTarget(label) {
  const match = String(label || "").match(/\((.*)\)$/);
  return match?.[1] ? `目标文件：${match[1]}` : "";
}

function getPersistedMarkdownFilePath(path) {
  if (isLocalAbsolutePath(path)) {
    return path;
  }
  const workspaceInfo = state.workspaceAdapter?.getWorkspaceInfo?.();
  if (
    workspaceInfo?.kind === "tauri-file"
    && workspaceInfo.filePath
    && path === fileName(workspaceInfo.filePath)
  ) {
    return workspaceInfo.filePath;
  }
  return "";
}

function getErrorMessage(error, fallback) {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === "string" && error.trim()) {
    return error;
  }
  if (error && typeof error === "object") {
    try {
      return JSON.stringify(error);
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function adoptSavedMarkdownPath(savedPath) {
  saveSelectedDocumentScrollPosition();
  const oldPath = state.selectedPath;
  const oldPosition = state.documentScrollPositions[oldPath];
  const adopted = adoptSavedMarkdownSession(state, savedPath, {
    getSavedMarkdownWorkspacePath,
    replaceWorkspacePath,
    renameSourceDraftPath,
    renameTabPath,
    fileName,
  });
  if (adopted && oldPosition) {
    state.documentScrollPositions[state.selectedPath] = oldPosition;
    delete state.documentScrollPositions[oldPath];
  }
}

async function createDetailsBlock(editorInstance) {
  const currentEditor = editorInstance || editor;
  if (!currentEditor) return;

  const { selection } = currentEditor.state;

  let selectedContent = [];
  if (!selection.empty) {
    const slice = currentEditor.state.doc.slice(selection.from, selection.to);
    selectedContent = slice.toJSON()?.content || [];
  }

  const summaryText = await openTextInputModal({
    title: "创建折叠详情块",
    label: "总结文字",
    placeholder: "请输入折叠行的总结文字",
  });

  if (!summaryText) return;

  const detailsNode = {
    type: "details",
    content: [
      {
        type: "detailsSummary",
        content: [{ type: "text", text: summaryText }],
      },
      {
        type: "detailsContent",
        content: selectedContent.length > 0 ? selectedContent : [{ type: "paragraph" }],
      },
    ],
  };

  if (!selection.empty) {
    currentEditor.chain().focus().deleteSelection().run();
  }

  currentEditor.commands.insertContent(detailsNode);

  const raf = globalThis.requestAnimationFrame;
  raf?.(() => {
    const detailsEls = currentEditor.view.dom.querySelectorAll('[data-type="details"]');
    const lastDetails = detailsEls[detailsEls.length - 1];
    if (lastDetails && !lastDetails.classList.contains("is-open")) {
      lastDetails.querySelector("button")?.click();
    }
  });
}

function runEditorCommand(command) {
  runEditorCommandWithContext(command, {
    editor,
    toggleSourceView,
    openEmojiPicker,
    openTextColorPicker,
    openHighlightColorPicker,
    setLinkMark,
    setCodeBlockLanguage,
    openTableInsertModal,
    openImageInsertPanel,
    openVideoInsertPanel,
    insertMarkdownLink,
    insertParagraphAroundSelection,
    insertFootnote,
    getSelectedMediaNodePosition,
    requestAnimationFrame,
    createDetailsBlock,
  });
}

function getSelectedMediaNodePosition() {
  const selection = editor?.state.selection;
  if (selection instanceof NodeSelection && ["image", "video"].includes(selection.node.type.name)) {
    return selection.from;
  }
  const pos = state.lastMediaSelection?.pos;
  const node = Number.isInteger(pos) ? editor?.state.doc.nodeAt(pos) : null;
  return node && node.type.name === state.lastMediaSelection?.type ? pos : null;
}

async function insertMarkdownLink() {
  if (!editor) return;
  const adapter = state.workspaceAdapter || createWorkspaceAdapter();
  const result = await openMarkdownLinkModal(adapter);
  if (!result) return;
  editor.chain().focus().insertContent({
    type: "text",
    text: result.label,
    marks: [{ type: "link", attrs: { href: result.path } }],
  }).run();
}

async function insertFootnote() {
  if (!editor) {
    return;
  }

  const text = await openTextInputModal({
    title: "鎻掑叆鑴氭敞",
    label: "鑴氭敞鍐呭",
    placeholder: "琛ュ厖璇存槑銆佸嚭澶勬垨閾炬帴",
  });
  if (text === null) {
    return;
  }

  const id = getNextFootnoteId(editor);
  editor.commands.insertFootnote({ id, text: text.trim() });
}

function getNextFootnoteId(currentEditor) {
  let maxId = 0;
  currentEditor.state.doc.descendants((node) => {
    if (node.type.name !== "footnote") {
      return;
    }
    const id = Number.parseInt(node.attrs?.id, 10);
    if (Number.isFinite(id)) {
      maxId = Math.max(maxId, id);
    }
  });
  return String(maxId + 1);
}

function markSelectedTabModified(modified) {
  state.openTabs = setTabModified(state.openTabs, state.selectedPath, modified);
}

function getCurrentDocument() {
  return state.documents[state.selectedPath] || { type: "doc", content: [] };
}

function getCurrentOutline() {
  if (!state.selectedPath) {
    return [];
  }
  if (state.editorMode === "source") {
    return extractOutline(parseMarkdown(getSourceText(state.selectedPath)));
  }
  return extractOutline(getCurrentDocument());
}

function applyOutlineCollapse(level) {
  if (!state.selectedPath) return;

  state.collapsedOutlineGroups[state.selectedPath] = collapseOutlineAtLevel(
    getCurrentOutline(),
    state.collapsedOutlineGroups[state.selectedPath] || new Set(),
    level,
  );
  refreshOutlineView();
}

function getDocumentText() {
  if (!state.selectedPath) {
    return "";
  }
  if (state.editorMode === "source") {
    return getSourceText(state.selectedPath);
  }
  return serializeMarkdown(getCurrentDocument());
}

function navigateToOutlineItem(index) {
  if (!Number.isFinite(index)) {
    return;
  }

  if (state.editorMode === "source") {
    navigateToSourceHeading(index);
    return;
  }

  if (!editor) {
    return;
  }

  const headingEls = document.querySelectorAll("#tiptapEditor .ProseMirror h1, #tiptapEditor .ProseMirror h2, #tiptapEditor .ProseMirror h3, #tiptapEditor .ProseMirror h4, #tiptapEditor .ProseMirror h5, #tiptapEditor .ProseMirror h6");
  const targetHeading = headingEls[index];
  if (!targetHeading) {
    return;
  }

  const targetLevel = parseInt(targetHeading.tagName.charAt(1));
  let needsExpand = false;
  let tr = editor.state.tr;

  for (let i = 0; i < index; i++) {
    const h = headingEls[i];
    const level = parseInt(h.tagName.charAt(1));
    if (level < targetLevel) {
      const domPos = editor.view.posAtDOM(h, 0);
      if (domPos !== null && domPos !== undefined) {
        const $pos = editor.state.doc.resolve(domPos);
        const headingNode = $pos.parent;
        if (headingNode && headingNode.type.name === "heading" && headingNode.attrs.collapsed) {
          const headingPos = $pos.before($pos.depth);
          tr = tr.setNodeMarkup(headingPos, undefined, {
            ...headingNode.attrs,
            collapsed: false,
          });
          needsExpand = true;
        }
      }
    }
  }

  if (needsExpand && tr.docChanged) {
    editor.view.dispatch(tr);
  }

  const scrollToTarget = () => {
    const updatedHeadingEls = document.querySelectorAll("#tiptapEditor .ProseMirror h1, #tiptapEditor .ProseMirror h2, #tiptapEditor .ProseMirror h3, #tiptapEditor .ProseMirror h4, #tiptapEditor .ProseMirror h5, #tiptapEditor .ProseMirror h6");
    const updatedTarget = updatedHeadingEls[index];
    if (updatedTarget) {
      const scrollContainer = document.querySelector("article.editor");
      if (scrollContainer) {
        const scrollTarget = updatedTarget.offsetTop - scrollContainer.offsetTop - scrollContainer.clientHeight / 2 + updatedTarget.clientHeight / 2;
        scrollContainer.scrollTo({
          top: Math.max(0, scrollTarget),
          behavior: "smooth",
        });
      }
    }
  };

  if (needsExpand) {
    setTimeout(() => {
      scrollToTarget();
    }, 300);
  } else {
    scrollToTarget();
  }
}

function navigateToSourceHeading(index) {
  const sourceEditor = document.querySelector(".source-editor");
  if (!sourceEditor) {
    return;
  }

  const target = measureSourceHeadingAnchors(sourceEditor)[index];
  if (!target) {
    return;
  }

  sourceEditor.focus({ preventScroll: true });
  sourceEditor.setSelectionRange(target.from, target.to);
  scrollSourceEditorToHeading(sourceEditor, target);
  saveSelectedDocumentScrollPosition();
}

function scrollSourceEditorToHeading(sourceEditor, target) {
  const sourceScroll = getSourceScrollContainer(sourceEditor);
  sourceScroll.scrollTop = Math.max(0, target.top - sourceEditor.clientHeight / 3);
}

function mountEditor({ autoFocus = true } = {}) {
  const element = document.querySelector("#tiptapEditor");
  if (!element || !state.selectedPath || state.editorMode === "source") {
    return;
  }

  try {
    let isEditorInitializing = true;
    
    editor = new Editor({
    element,
    extensions: createEditorExtensions({
      paragraphWithIndent: ParagraphWithIndent,
      customBulletList: CustomBulletList,
      customOrderedList: CustomOrderedList,
      customListItem: CustomListItem,
      delayedHeading: DelayedHeading,
      smartCodeBlockLowlight: SmartCodeBlockLowlight,
      inlineCodeLanguage: InlineCodeLanguage,
      lowlight,
      alignedTableHeader: AlignedTableHeader,
      alignedTableCell: AlignedTableCell,
      footnote: Footnote,
      tableOfContents: TableOfContents,
      mermaidDiagram: MermaidDiagram,
      mindMap: MindMap,
      svgDiagram: SvgDiagram,
      assetImage: AssetImage,
      bubbleMenuElement: document.querySelector("#bubble-menu") || createBubbleMenuElement(),
      getEditor: () => editor,
      onBlockDragStart: () => { isBlockDragInProgress = true; },
      onBlockDragEnd: () => { isBlockDragInProgress = false; },
      onBlockDragNodeChange: (pos) => { blockDragNodePos = pos; },
    }),
    content: getCurrentDocument(),
    onUpdate: ({ editor: currentEditor, transaction }) => {
      const prevDoc = state.documents[state.selectedPath];
      const prevContent = prevDoc ? JSON.stringify(prevDoc) : "";
      
      migrateTypedMath(currentEditor);
      const newDoc = currentEditor.getJSON();
      state.documents[state.selectedPath] = newDoc;
      
      if (!isEditorInitializing && transaction && transaction.steps && transaction.steps.length > 0) {
        const newContent = JSON.stringify(newDoc);
        if (prevContent !== newContent) {
          markSelectedTabModified(true);
        }
      }
      
      refreshEditorMetadata();
      refreshOutlineView();
      updateFindState(state.searchQuery, true);
    },
    onSelectionUpdate: ({ editor: currentEditor }) => handleEditorSelectionUpdate(currentEditor),
  });
  
  setTimeout(() => { 
    isEditorInitializing = false; 
    console.log("DEBUG: isEditorInitializing set to false after setTimeout");
    console.log("DEBUG: editor document:", JSON.stringify(editor?.getJSON?.()));
  }, 0);
  
  bindPointerBlockDrag(document.querySelector(".drag-handle"), editor, () => blockDragNodePos);
  lastSelectionBlockPos = getCurrentTextBlockPos(editor);
  refreshToolbarState();
  updateTableBubbleToolbar(editor);
  renderBubbleMenu();
  renderIcons();
  setupFileDragAndDrop();
  if (autoFocus) {
    setTimeout(() => {
      editor?.view?.dom?.focus({ preventScroll: true });
    }, 200);
  }
  } catch (error) {
    element.innerHTML = '<div style="padding: 20px; color: red;">编辑器初始化失败: '
      + escapeHtml(error.message)
      + '</div>';
  }
}

function createBubbleMenuElement() {
  const element = document.createElement("div");
  element.id = "bubble-menu";
  element.className = "bubble-menu";
  document.querySelector(".document")?.appendChild(element);
  return element;
}

function setupFileDragAndDrop() {
  // File drops are handled once at document level so Markdown files, images, and source mode share one path.
}

function bindDocumentFileDropEvents() {
  if (documentFileDropBound) {
    return;
  }
  documentFileDropBound = true;
  document.addEventListener("dragenter", handleDragEnter, { capture: true });
  document.addEventListener("dragover", handleDragOver, { capture: true });
  document.addEventListener("dragleave", handleDragLeave, { capture: true });
  document.addEventListener("drop", handleDrop, { capture: true });
}

function openAiAssistant() {
  if (!isAiAvailable()) {
    openMessageModal({
      title: "AI 助手未启用",
      message: "请先在「文件 → 配置 → AI 助手」中开启 AI 功能并完成模型配置。",
    });
    return;
  }
  const { selection } = editor.state;
  console.log("DEBUG: openAiAssistant - selection.empty:", selection.empty, "from:", selection.from, "to:", selection.to);
  let selectedText = "";
  if (!selection.empty) {
    selectedText = editor.state.doc.textBetween(selection.from, selection.to, "\n") || "";
    console.log("DEBUG: openAiAssistant - selectedText:", selectedText.substring(0, 50), "...");
  }
  openAiModal({ title: "AI 助手", selectedText, editor });
}

function renderBubbleMenu() {
  const menu = document.querySelector("#bubble-menu");
  if (!menu) return;
  menu.innerHTML = [
    '<div class="bubble-menu__content">',
    toolButton("bold", "Bold", "加粗"),
    toolButton("italic", "Italic", "斜体"),
    toolButton("underline", "Underline", "下划线"),
    toolButton("strike", "Strikethrough", "删除线"),
    '<span class="bubble-menu__separator"></span>',
    toolButton("text-color", "Palette", "文字颜色"),
    toolButton("highlight-color", "Highlighter", "高亮"),
    '<span class="bubble-menu__separator"></span>',
    toolButton("link", "Link", "链接"),
    '<span class="bubble-menu__separator"></span>',
    toolButton("bullet-list", "List", "无序列表"),
    toolButton("ordered-list", "ListOrdered", "有序列表"),
    toolButton("task-list", "ListChecks", "任务列表"),
    toolButton("blockquote", "Quote", "引用"),
    '<span class="bubble-menu__separator"></span>',
    '<button class="icon-button ai-magic-button" data-action="open-ai-assistant" title="AI 助手" aria-label="AI 助手">',
    icon("Wand2"),
    '</button>',
    '</div>',
  ].join("");
  menu.querySelectorAll("[data-command]").forEach((button) => {
    button.addEventListener("mousedown", (event) => {
      event.preventDefault();
    });
    button.addEventListener("click", (event) => {
      event.preventDefault();
      runEditorCommand(button.dataset.command);
    });
  });
  menu.querySelectorAll("[data-action='open-ai-assistant']").forEach((button) => {
    button.addEventListener("mousedown", (event) => {
      event.preventDefault();
    });
    button.addEventListener("click", (event) => {
      event.preventDefault();
      openAiAssistant();
    });
  });
}

function handleEditorSelectionUpdate(currentEditor) {
  const currentBlockPos = getCurrentTextBlockPos(currentEditor);
  if (
    lastSelectionBlockPos !== null &&
    currentBlockPos !== lastSelectionBlockPos
  ) {
    commitMarkdownHeadingShortcutAt(currentEditor, lastSelectionBlockPos);
  }
  lastSelectionBlockPos = getCurrentTextBlockPos(currentEditor);
  refreshToolbarState();
  updateTableBubbleToolbar(currentEditor);
  const isHeading = currentEditor?.isActive("heading") || false;
  document.querySelectorAll('[data-menu-command="heading-collapse"]').forEach((btn) => {
    btn.disabled = !isHeading;
  });
}

function updateTableBubbleToolbar(currentEditor = editor) {
  const bubble = document.querySelector("[data-table-bubble]");
  const editorArea = document.querySelector(".editor-area");
  if (!bubble || !editorArea || !currentEditor?.isActive("table")) {
    closeTableBubbleMenu();
    bubble?.classList.remove("is-visible");
    return;
  }

  const cell = getSelectionTableCell(currentEditor);
  const table = cell?.closest("table");
  if (!table) {
    closeTableBubbleMenu();
    bubble.classList.remove("is-visible");
    return;
  }

  const tableRect = table.getBoundingClientRect();
  const areaRect = editorArea.getBoundingClientRect();
  const left = Math.max(8, tableRect.left - areaRect.left);
  const top = Math.max(42, tableRect.top - areaRect.top - 34);

  bubble.style.left = left + "px";
  bubble.style.top = top + "px";
  bubble.style.width = Math.max(180, tableRect.width) + "px";
  bubble.classList.add("is-visible");
}

function getSelectionTableCell(currentEditor) {
  const { node } = currentEditor.view.domAtPos(currentEditor.state.selection.from);
  const element = node?.nodeType === globalThis.Node.ELEMENT_NODE ? node : node?.parentElement;
  return element?.closest?.("td, th") || null;
}

function closeTableBubbleMenu() {
  document.querySelector("[data-table-bubble]")?.classList.remove("is-menu-open");
}

function commitCurrentMarkdownHeadingShortcut(currentEditor, options = {}) {
  const pos = getCurrentTextBlockPos(currentEditor);
  return pos !== null
    ? commitMarkdownHeadingShortcutAt(currentEditor, pos, options)
    : false;
}

function getCurrentTextBlockPos(currentEditor) {
  const { selection } = currentEditor.state;
  for (let depth = selection.$from.depth; depth > 0; depth -= 1) {
    const node = selection.$from.node(depth);
    if (node.isTextblock) {
      return selection.$from.before(depth);
    }
  }
  return null;
}

function commitMarkdownHeadingShortcutAt(currentEditor, pos, options = {}) {
  const { state: editorState, view } = currentEditor;
  const node = editorState.doc.nodeAt(pos);
  if (!node || node.type.name !== "paragraph") {
    return false;
  }

  const shortcut = parseMarkdownHeadingShortcut(node.textContent);
  if (!shortcut) {
    return false;
  }

  const prefix = node.textContent.match(/^#{1,6}\s+/)?.[0] || "";
  if (!prefix) {
    return false;
  }

  const { schema } = editorState;
  const headingType = schema.nodes.heading;
  const paragraphType = schema.nodes.paragraph;
  let tr = editorState.tr
    .delete(pos + 1, pos + 1 + prefix.length)
    .setNodeMarkup(pos, headingType, { level: shortcut.level });

  if (options.insertParagraph) {
    const heading = tr.doc.nodeAt(pos);
    const insertAt = pos + heading.nodeSize;
    tr = tr
      .insert(insertAt, paragraphType.create())
      .setSelection(TextSelection.create(tr.doc, insertAt + 1));
  }

  view.dispatch(tr.scrollIntoView());
  return true;
}

function migrateTypedMath(currentEditor) {
  if (isMigratingMath) {
    return;
  }

  isMigratingMath = true;
  migrateBlockMathStrings(currentEditor);
  if (documentHasTextMath(currentEditor)) {
    migrateMathStrings(currentEditor);
    migrateBlockMathStrings(currentEditor);
  }
  isMigratingMath = false;
}

function documentHasTextMath(currentEditor) {
  let hasTextMath = false;
  currentEditor.state.doc.descendants((node) => {
    if (hasTextMath || !node.isText || !node.text?.includes("$")) {
      return;
    }
    hasTextMath = /\$(?!\d+\$).+?\$(?!\d)/.test(node.text);
  });
  return hasTextMath;
}

function migrateBlockMathStrings(currentEditor) {
  const { blockMath } = currentEditor.schema.nodes;
  if (!blockMath) {
    return;
  }

  const tr = currentEditor.state.tr;
  const replacements = [];
  currentEditor.state.doc.descendants((node, pos) => {
    if (!node.isTextblock || node.type.name === "codeBlock") {
      return;
    }

    const text = textBlockMarkdown(node).trim();
    const match = text.match(/^\$\$(.+)\$\$$/);
    if (match) {
      replacements.push({
        pos,
        size: node.nodeSize,
        latex: match[1].trim(),
      });
    }
  });

  replacements.reverse().forEach(({ pos, size, latex }) => {
    tr.replaceWith(pos, pos + size, blockMath.create({ latex }));
  });

  if (replacements.length) {
    tr.setMeta("addToHistory", false);
    currentEditor.view.dispatch(tr);
  }
}

function textBlockMarkdown(node) {
  const parts = [];
  node.descendants((child) => {
    if (child.type.name === "text") {
      parts.push(child.text || "");
    } else if (child.type.name === "inlineMath") {
      parts.push("$" + (child.attrs.latex || "") + "$");
    }
  });
  return parts.join("");
}

async function setCodeBlockLanguage() {
  if (!editor) {
    return;
  }

  const activeCodeBlock = getActiveCodeBlock();
  const currentLanguage = activeCodeBlock?.node.attrs.language || "";
  const language = await openCodeLanguageModal(currentLanguage || "plaintext");
  if (language === null) {
    return;
  }

  const normalizedLanguage = language.trim();
  if (activeCodeBlock) {
    updateCodeBlockLanguage(activeCodeBlock.pos, normalizedLanguage);
    return;
  }

  editor.chain().focus().toggleCodeBlock({ language: normalizedLanguage }).run();
}

async function setLinkMark() {
  if (!editor) {
    return;
  }

  const { from, to, empty } = editor.state.selection;
  const selectedText = empty ? "" : editor.state.doc.textBetween(from, to, " ");
  const currentHref = editor.getAttributes("link").href || "";

  let defaultHref = currentHref;
  let defaultText = selectedText;

  const urlPattern = /^(https?:\/\/|mailto:|ftp:\/\/|file:\/\/).+/i;
  if (selectedText && !currentHref && urlPattern.test(selectedText.trim())) {
    defaultHref = selectedText.trim();
    defaultText = "";
  }

  const result = await openLinkModal({
    href: defaultHref,
    text: defaultText,
  });
  if (result === null) {
    return;
  }

  const normalizedHref = result.href.trim();
  if (!normalizedHref) {
    editor.chain().focus().setTextSelection({ from, to }).unsetLink().run();
    return;
  }

  const linkText = result.text.trim() || normalizedHref;
  editor.chain().focus().command(({ tr, state }) => {
    const linkMark = state.schema.marks.link.create({ href: normalizedHref });
    tr.replaceWith(from, to, state.schema.text(linkText, [linkMark]));
    return true;
  }).run();
}

async function handleCodeBlockDoubleClick(event) {
  if (!editor) {
    return;
  }

  const inlineCode = event.target.closest?.('.ProseMirror :not(pre) > code[data-inline-code="true"]');
  if (inlineCode) {
    const codeInfo = findInlineCodePosition(inlineCode);
    if (!codeInfo) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    const language = await openCodeLanguageModal(codeInfo.mark.attrs.language || "plaintext");
    if (language === null) {
      return;
    }
    updateInlineCodeLanguage(codeInfo.from, codeInfo.to, codeInfo.mark, language.trim());
    return;
  }

  const codeBlock = event.target.closest?.(".ProseMirror pre");
  if (!codeBlock) {
    return;
  }

  const codeInfo = findCodeBlockPosition(codeBlock);
  if (!codeInfo) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  const language = await openCodeLanguageModal(codeInfo.node.attrs.language || "plaintext");
  if (language === null) {
    return;
  }
  updateCodeBlockLanguage(codeInfo.pos, language.trim());
}

function handleCodeBlockLanguageChange(event) {
  const select = event.target?.closest?.(".code-block-language-select");
  if (!select || !editor) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  const codeBlockElement = select.closest(".code-block-wrapper")?.querySelector("pre");
  if (!codeBlockElement) {
    return;
  }
  const codeInfo = findCodeBlockPosition(codeBlockElement);
  if (!codeInfo) {
    return;
  }
  updateCodeBlockLanguage(codeInfo.pos, select.value);
}

function handleCodeBlockCopy(event) {
  const button = event.target?.closest?.(".code-block-copy-btn");
  if (!button) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  const codeBlockElement = button.closest(".code-block-wrapper")?.querySelector("pre");
  if (!codeBlockElement) {
    return;
  }
  const text = codeBlockElement.textContent || "";
  navigator.clipboard.writeText(text).then(() => {
    const originalText = button.textContent;
    button.textContent = "已复制";
    setTimeout(() => {
      button.textContent = originalText;
    }, 2000);
  });
}

function findCodeBlockPosition(codeBlockElement) {
  const blocks = [...document.querySelectorAll("#tiptapEditor .ProseMirror pre")];
  const targetIndex = blocks.indexOf(codeBlockElement);
  if (targetIndex < 0) {
    return null;
  }

  let currentIndex = -1;
  let result = null;
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name !== "codeBlock") {
      return;
    }

    currentIndex += 1;
    if (currentIndex === targetIndex) {
      result = { node, pos };
      return false;
    }
  });
  return result;
}

function findInlineCodePosition(codeElement) {
  const codes = [...document.querySelectorAll('#tiptapEditor .ProseMirror :not(pre) > code[data-inline-code="true"]')];
  const targetIndex = codes.indexOf(codeElement);
  if (targetIndex < 0) {
    return null;
  }

  let currentIndex = -1;
  let result = null;
  editor.state.doc.descendants((node, pos) => {
    if (!node.isText) {
      return;
    }

    const mark = node.marks.find((candidate) => candidate.type.name === "code");
    if (!mark) {
      return;
    }

    currentIndex += 1;
    if (currentIndex === targetIndex) {
      result = { mark, from: pos, to: pos + node.nodeSize };
      return false;
    }
  });
  return result;
}

function updateInlineCodeLanguage(from, to, mark, language) {
  const codeMark = editor.state.schema.marks.code;
  if (!codeMark) {
    return;
  }

  editor.chain().focus().command(({ tr }) => {
    tr.removeMark(from, to, mark.type);
    tr.addMark(from, to, codeMark.create({
      ...mark.attrs,
      language: language || "plaintext",
    }));
    return true;
  }).run();
}

function updateCodeBlockLanguage(pos, language) {
  const node = editor.state.doc.nodeAt(pos);
  if (!node || node.type.name !== "codeBlock") {
    return;
  }

  editor.chain().focus().command(({ tr }) => {
    tr.setNodeMarkup(pos, undefined, {
      ...node.attrs,
      language,
    });
    return true;
  }).run();
}

function getActiveCodeBlock() {
  if (!editor) {
    return null;
  }

  const { selection } = editor.state;
  if (selection instanceof NodeSelection && selection.node.type.name === "codeBlock") {
    return { node: selection.node, pos: selection.from };
  }

  for (let depth = selection.$from.depth; depth > 0; depth -= 1) {
    const node = selection.$from.node(depth);
    if (node.type.name === "codeBlock") {
      return { node, pos: selection.$from.before(depth) };
    }
  }
  return null;
}

function selectEditorNode(pos) {
  if (!editor) {
    return;
  }

  const { state, view } = editor;
  try {
    const selection = NodeSelection.create(state.doc, pos);
    view.dispatch(state.tr.setSelection(selection));
  } catch {
    const node = state.doc.nodeAt(pos);
    if (node) {
      editor.commands.setTextSelection({ from: pos, to: pos + node.nodeSize });
    }
  }
  view.focus();
}

function handleObjectKeydown(event) {
  if (isMindMapDiagramEvent(event)) {
    return;
  }
  if (!editor || (event.key !== "Enter" && event.key !== "F2")) {
    return;
  }

  const { selection } = editor.state;
  const node = selection instanceof NodeSelection ? selection.node : null;
  if (!node || !isEditableObjectNode(node)) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  editSelectedObject(node, selection.from);
}

function isEditableObjectNode(node) {
  return ["blockMath", "inlineMath", "mermaidDiagram", "svgDiagram", "image", "video"].includes(node.type.name);
}

function editSelectedObject(node, pos) {
  if (node.type.name === "blockMath" || node.type.name === "inlineMath") {
    editMathNode(node.type.name, node, pos);
  } else if (node.type.name === "mermaidDiagram") {
    editMermaidNode(node, pos);
  } else if (node.type.name === "svgDiagram") {
    editSvgNode(node, pos);
  } else if (node.type.name === "image") {
    editImageSize(node, pos, getSelectedImageElement());
  } else if (node.type.name === "video") {
    editVideoSize(node, pos, getSelectedVideoElement());
  }
}

function getSelectedImageElement() {
  return document.querySelector("#tiptapEditor .ProseMirror img.ProseMirror-selectednode");
}

function getSelectedVideoElement() {
  return document.querySelector("#tiptapEditor .ProseMirror .video-node.ProseMirror-selectednode video");
}

function handleMathClick(event) {
  if (!editor) {
    return;
  }

  const mathElement = getMathElementAtEvent(event);
  if (!mathElement) {
    return;
  }

  const type = mathElement.dataset.type === "block-math" ? "blockMath" : "inlineMath";
  const pos = findMathNodePosition(mathElement, type);
  const node = pos === null ? null : editor.state.doc.nodeAt(pos);
  if (!node) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  selectEditorNode(pos);
}

function handleMathDoubleClick(event) {
  if (!editor) {
    return;
  }

  const mathElement = getMathElementAtEvent(event);
  if (!mathElement) {
    return;
  }

  const type = mathElement.dataset.type === "block-math" ? "blockMath" : "inlineMath";
  const pos = findMathNodePosition(mathElement, type);
  const node = pos === null ? null : editor.state.doc.nodeAt(pos);
  if (!node) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  editMathNode(type, node, pos);
}

function getMathElementAtEvent(event) {
  const directTarget = event.target.closest?.(".tiptap-mathematics-render");
  if (directTarget && isMathTextHit(directTarget, event)) {
    return directTarget;
  }

  return [...document.querySelectorAll(".tiptap-mathematics-render")]
    .find((element) => isMathTextHit(element, event)) || null;
}

function isMathTextHit(mathElement, event) {
  const renderedMath = mathElement.querySelector(".katex, .katex-error") || mathElement;
  return [...renderedMath.getClientRects()].some((rect) => (
    event.clientX >= rect.left &&
    event.clientX <= rect.right &&
    event.clientY >= rect.top &&
    event.clientY <= rect.bottom
  ));
}

function findMathNodePosition(mathElement, type) {
  const orderedPos = findMathNodePositionByOrder(mathElement, type);
  if (orderedPos !== null) {
    return orderedPos;
  }

  const pos = editor.view.posAtDOM(mathElement, 0);
  for (let offset = -2; offset <= 2; offset += 1) {
    const candidate = pos + offset;
    if (candidate < 0 || candidate > editor.state.doc.content.size) {
      continue;
    }
    const node = editor.state.doc.nodeAt(candidate);
    if (node?.type.name === type) {
      return candidate;
    }
  }

  const latex = mathElement.getAttribute("data-latex") || "";
  const matches = [];
  editor.state.doc.descendants((node, candidate) => {
    if (node.type.name === type && node.attrs.latex === latex) {
      matches.push(candidate);
    }
  });

  return matches.sort((first, second) => (
    Math.abs(first - pos) - Math.abs(second - pos)
  ))[0] ?? null;
}

function findMathNodePositionByOrder(mathElement, type) {
  const dataType = type === "blockMath" ? "block-math" : "inline-math";
  const mathElements = [...document.querySelectorAll(
    '.tiptap-mathematics-render[data-type="' + dataType + '"]',
  )];
  const targetIndex = mathElements.indexOf(mathElement);
  if (targetIndex < 0) {
    return null;
  }

  let currentIndex = -1;
  let position = null;
  editor.state.doc.descendants((node, candidate) => {
    if (node.type.name !== type) {
      return;
    }

    currentIndex += 1;
    if (currentIndex === targetIndex) {
      position = candidate;
      return false;
    }
  });

  return position;
}

async function editMathNode(type, node, pos) {
  const latex = await openTextEditorModal({
    title: type === "blockMath" ? "编辑块公式" : "编辑行内公式",
    value: node.attrs.latex || "",
    rows: type === "blockMath" ? 8 : 4,
  });
  if (latex === null) {
    return;
  }

  const trimmedLatex = latex.trim();
  if (!trimmedLatex) {
    const deleteCommand = type === "blockMath" ? "deleteBlockMath" : "deleteInlineMath";
    editor.chain().focus()[deleteCommand]({ pos }).run();
    return;
  }

  const command = type === "blockMath" ? "updateBlockMath" : "updateInlineMath";
  editor.chain().focus()[command]({ latex: trimmedLatex, pos }).run();
}

function handleMermaidClick(event) {
  if (!editor) {
    return;
  }
  if (event.target.closest?.(".mermaid-diagram__controls")) {
    return;
  }

  const diagramElement = event.target.closest?.(".mermaid-diagram");
  if (!diagramElement) {
    return;
  }
  if (diagramElement.dataset.suppressEdit === "true") {
    event.preventDefault();
    event.stopPropagation();
    return;
  }

  const pos = findMermaidNodePosition(diagramElement);
  const node = pos === null ? null : editor.state.doc.nodeAt(pos);
  if (!node) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  selectEditorNode(pos);
}

function handleMermaidDoubleClick(event) {
  if (!editor || event.target.closest?.(".mermaid-diagram__controls")) {
    return;
  }

  const diagramElement = event.target.closest?.(".mermaid-diagram");
  if (!diagramElement || diagramElement.dataset.suppressEdit === "true") {
    return;
  }

  const pos = findMermaidNodePosition(diagramElement);
  const node = pos === null ? null : editor.state.doc.nodeAt(pos);
  if (!node) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  editMermaidNode(node, pos);
}

function findMermaidNodePosition(diagramElement) {
  const diagrams = [...document.querySelectorAll(".mermaid-diagram")];
  const targetIndex = diagrams.indexOf(diagramElement);
  if (targetIndex < 0) {
    return null;
  }

  let currentIndex = -1;
  let position = null;
  editor.state.doc.descendants((node, candidate) => {
    if (node.type.name !== "mermaidDiagram") {
      return;
    }

    currentIndex += 1;
    if (currentIndex === targetIndex) {
      position = candidate;
      return false;
    }
  });
  return position;
}

async function editMermaidNode(node, pos) {
  const canUseAi = isAiAvailable();
  const result = await openTextEditorModal({
    title: "编辑 Mermaid 图表",
    value: node.attrs.code || "",
    rows: 18,
    monospace: true,
    scale: node.attrs.scale || 100,
    onAiGenerate: canUseAi ? (onChunk, onStart) => openMermaidAiModal({ onChunk, onStart }) : null,
    onAiRepair: canUseAi ? repairMermaidCodeWithAi : null,
  });
  if (result === null) {
    return;
  }

  const code = typeof result === "object" ? result.code : result;
  const scale = typeof result === "object" ? result.scale : node.attrs.scale;
  if (!code.trim()) {
    editor.chain().focus().deleteMermaidDiagram({ pos }).run();
    return;
  }

  editor.chain().focus().updateMermaidDiagram({ code, scale, pos }).run();
}

function handleSvgClick(event) {
  if (!editor) {
    return;
  }

  const diagramElement = event.target.closest?.(".svg-diagram");
  if (!diagramElement) {
    return;
  }

  const pos = findSvgNodePosition(diagramElement);
  const node = pos === null ? null : editor.state.doc.nodeAt(pos);
  if (!node) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  selectEditorNode(pos);
}

function handleSvgDoubleClick(event) {
  if (!editor) {
    return;
  }

  const diagramElement = event.target.closest?.(".svg-diagram");
  if (!diagramElement) {
    return;
  }

  const pos = findSvgNodePosition(diagramElement);
  const node = pos === null ? null : editor.state.doc.nodeAt(pos);
  if (!node) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  editSvgNode(node, pos);
}

function findSvgNodePosition(diagramElement) {
  const diagrams = [...document.querySelectorAll(".svg-diagram")];
  const targetIndex = diagrams.indexOf(diagramElement);
  if (targetIndex < 0) {
    return null;
  }

  let currentIndex = -1;
  let position = null;
  editor.state.doc.descendants((node, candidate) => {
    if (node.type.name !== "svgDiagram") {
      return;
    }

    currentIndex += 1;
    if (currentIndex === targetIndex) {
      position = candidate;
      return false;
    }
  });
  return position;
}

async function editSvgNode(node, pos) {
  const canUseAi = isAiAvailable();
  const result = await openTextEditorModal({
    title: "编辑 SVG",
    value: node.attrs.code || "",
    rows: 18,
    monospace: true,
    scale: node.attrs.scale || 100,
    onAiGenerate: canUseAi ? (onChunk, onStart) => openSvgAiModal({ onChunk, onStart }) : null,
    onAiRepair: canUseAi ? repairSvgCodeWithAi : null,
  });
  if (result === null) {
    return;
  }

  const code = typeof result === "object" ? result.code : result;
  const scale = typeof result === "object" ? result.scale : node.attrs.scale;
  if (!code.trim()) {
    editor.chain().focus().deleteSvgDiagram({ pos }).run();
    return;
  }

  editor.chain().focus().updateSvgDiagram({ code: normalizeSvgCode(code) || code, scale, pos }).run();
}

function handleImageClick(event) {
  const imageElement = getImageElementAtEvent(event);
  if (!editor || !imageElement) {
    return;
  }

  const pos = findImageNodePosition(imageElement);
  const node = pos === null ? null : editor.state.doc.nodeAt(pos);
  if (!node || node.type.name !== "image") {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  state.lastMediaSelection = { type: "image", pos };
  selectEditorNode(pos);
}

function handleVideoClick(event) {
  if (!editor || event.target?.tagName !== "VIDEO") {
    return;
  }

  const pos = findVideoNodePosition(event.target);
  const node = pos === null ? null : editor.state.doc.nodeAt(pos);
  if (!node || node.type.name !== "video") {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  state.lastMediaSelection = { type: "video", pos };
  selectEditorNode(pos);
}

function handleImageDoubleClick(event) {
  const imageElement = getImageElementAtEvent(event);
  if (!editor || !imageElement) {
    return;
  }

  const pos = findImageNodePosition(imageElement);
  const node = pos === null ? null : editor.state.doc.nodeAt(pos);
  if (!node || node.type.name !== "image") {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  editImageSize(node, pos, imageElement);
}

function handleVideoDoubleClick(event) {
  if (!editor || event.target.tagName !== "VIDEO") {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  if (event.target.requestFullscreen) {
    event.target.requestFullscreen();
  }
}

function findImageNodePosition(imageElement) {
  const domPosition = findImageNodePositionFromDom(imageElement);
  if (domPosition !== null) {
    return domPosition;
  }

  const images = [...document.querySelectorAll("#tiptapEditor .ProseMirror img")];
  const targetIndex = images.indexOf(imageElement);
  if (targetIndex < 0) {
    return null;
  }

  let currentIndex = -1;
  let position = null;
  editor.state.doc.descendants((node, candidate) => {
    if (node.type.name !== "image") {
      return;
    }

    currentIndex += 1;
    if (currentIndex === targetIndex) {
      position = candidate;
      return false;
    }
  });
  return position;
}

function findVideoNodePosition(videoElement) {
  const domPosition = findVideoNodePositionFromDom(videoElement);
  if (domPosition !== null) {
    return domPosition;
  }

  const videos = [...document.querySelectorAll("#tiptapEditor .ProseMirror .video-node video")];
  const targetIndex = videos.indexOf(videoElement);
  if (targetIndex < 0) {
    return null;
  }

  let currentIndex = -1;
  let position = null;
  editor.state.doc.descendants((node, candidate) => {
    if (node.type.name !== "video") {
      return;
    }

    currentIndex += 1;
    if (currentIndex === targetIndex) {
      position = candidate;
      return false;
    }
  });
  return position;
}

function findVideoNodePositionFromDom(videoElement) {
  if (!editor?.view || !videoElement) {
    return null;
  }
  try {
    const wrapper = videoElement.closest?.(".video-node") || videoElement;
    const pos = editor.view.posAtDOM(wrapper, 0);
    const candidates = [pos, pos - 1, pos + 1, pos - 2, pos + 2].filter((candidate) => candidate >= 0);
    for (const candidate of candidates) {
      const node = editor.state.doc.nodeAt(candidate);
      if (node?.type?.name === "video") {
        return candidate;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function findImageNodePositionFromDom(imageElement) {
  if (!editor?.view || !imageElement) {
    return null;
  }
  try {
    const pos = editor.view.posAtDOM(imageElement, 0);
    const candidates = [pos, pos - 1, pos + 1].filter((candidate) => candidate >= 0);
    for (const candidate of candidates) {
      const node = editor.state.doc.nodeAt(candidate);
      if (node?.type?.name === "image") {
        return candidate;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function getImageElementAtEvent(event) {
  if (event.target?.tagName === "IMG") {
    return event.target;
  }
  const closestImage = event.target?.closest?.("img");
  if (closestImage) {
    return closestImage;
  }
  const pointedElement = document.elementFromPoint?.(event.clientX, event.clientY);
  if (pointedElement?.tagName === "IMG") {
    return pointedElement;
  }
  return pointedElement?.closest?.("img") || null;
}

async function editImageSize(node, pos, imageElement = null) {
  const originalWidth = node.attrs.originalWidth || imageElement?.naturalWidth || node.attrs.width || null;
  const currentScale = node.attrs.scale || (
    node.attrs.width && originalWidth ? Math.round(node.attrs.width / originalWidth * 100) : null
  );
  const currentSource = node.attrs.assetSrc || node.attrs.src || "";
  const result = await openImagePropertiesModal({
    src: currentSource,
    scale: currentScale || "",
  });
  if (result === undefined) {
    return;
  }

  const nextSource = result.src || currentSource;
  editor.chain().focus().command(({ tr }) => {
    const nextAttrs = {
      ...node.attrs,
      width: null,
      scale: null,
      originalWidth: null,
    };
    if (nextSource !== currentSource) {
      nextAttrs.src = nextSource;
      nextAttrs.assetSrc = null;
    }
    if (result.scale && originalWidth) {
      nextAttrs.scale = result.scale;
      nextAttrs.originalWidth = originalWidth;
      nextAttrs.width = getScaledImageWidth(result.scale, originalWidth);
    }
    tr.setNodeMarkup(pos, undefined, {
      ...nextAttrs,
    });
    return true;
  }).run();
}

async function editVideoSize(node, pos, videoElement = null) {
  const originalWidth = node.attrs.originalWidth || videoElement?.videoWidth || node.attrs.width || null;
  const currentScale = node.attrs.scale || (
    node.attrs.width && originalWidth ? Math.round(node.attrs.width / originalWidth * 100) : null
  );
  const scale = await openImageSizeModal(currentScale || "");
  if (scale === undefined) {
    return;
  }

  editor.chain().focus().command(({ tr }) => {
    const nextAttrs = {
      ...node.attrs,
      width: null,
      scale: null,
      originalWidth: null,
    };
    if (scale && originalWidth) {
      nextAttrs.scale = scale;
      nextAttrs.originalWidth = originalWidth;
      nextAttrs.width = getScaledImageWidth(scale, originalWidth);
    }
    tr.setNodeMarkup(pos, undefined, {
      ...nextAttrs,
    });
    return true;
  }).run();
}

function openCreateWorkspaceModal() {
  const adapter = createWorkspaceAdapter();
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "text-modal";
    overlay.innerHTML = [
      '<div class="text-modal__dialog create-workspace-modal" role="dialog" aria-modal="true" aria-label="新建项目">',
      '<header class="text-modal__header">',
      '<strong>新建项目</strong>',
      '<button class="icon-button" data-modal-action="cancel" title="取消" aria-label="取消">&times;</button>',
      '</header>',
      '<section class="create-workspace-modal__body">',
      '<label class="field"><span>项目名称</span><input data-project-name value="MyProject" placeholder="例如 学习笔记" autocomplete="off" /></label>',
      '<label class="field"><span>存放目录</span><div class="directory-picker-row"><input data-project-directory placeholder="选择父目录" readonly /><button data-pick-directory type="button">选择目录</button></div></label>',
      '<p class="create-workspace-modal__hint">PME 会在所选目录下创建同名项目文件夹，并在其中保存 Markdown 文件和 assets 图片目录。</p>',
      '</section>',
      '<footer class="text-modal__footer">',
      '<span data-create-workspace-status>请选择项目名称和存放目录</span>',
      '<button data-modal-action="cancel">取消</button>',
      '<button class="primary" data-modal-action="apply">创建项目</button>',
      '</footer>',
      '</div>',
    ].join("");

    const nameInput = overlay.querySelector("[data-project-name]");
    const directoryInput = overlay.querySelector("[data-project-directory]");
    const status = overlay.querySelector("[data-create-workspace-status]");
    const close = (result) => {
      overlay.remove();
      document.querySelector("[data-table-bubble]")?.classList.add("is-visible");
      resolve(result);
    };

    overlay.querySelector("[data-pick-directory]").addEventListener("click", async () => {
      try {
        const directory = await adapter.pickDirectory();
        if (directory) {
          directoryInput.value = directory;
          status.textContent = "目录已选择";
        }
      } catch (error) {
        console.error(error);
        status.textContent = "目录选择失败";
      }
    });

    overlay.addEventListener("click", async (event) => {
      if (event.target.dataset.modalAction === "cancel") {
        close(null);
      }
      if (event.target.dataset.modalAction === "apply") {
        const name = nameInput.value.trim();
        if (!name) {
          status.textContent = "请输入项目名称";
          nameInput.focus();
          return;
        }
        close({ name, parentPath: directoryInput.value.trim(), adapter });
      }
    });
    overlay.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close(null);
      }
      if (event.key === "Enter" && event.ctrlKey) {
        event.preventDefault();
        overlay.querySelector("[data-modal-action='apply']").click();
      }
    });

    document.querySelector("[data-table-bubble]")?.classList.remove("is-visible");
    document.body.appendChild(overlay);
    nameInput.focus();
    nameInput.select();
  }).then((result) => {
    if (result) {
      return createWorkspace(result);
    }
    return null;
  });
}

function openPdfExportModal() {
  if (!state.selectedPath) {
    openMessageModal({ title: "无法导出", message: "请先打开一个 Markdown 文档。" });
    return;
  }

  openPdfExportOptionsModal().then((options) => {
    if (options) {
      exportCurrentDocumentToPdf(options).catch((error) => {
        console.error(error);
        const detail = error?.message || String(error || "");
        openMessageModal({
          title: "导出失败",
          message: detail
            ? "无法生成 PDF 文件。\n\n" + detail
            : "无法生成 PDF 文件，请检查保存位置后重试。",
        });
      });
    }
  });
}

function openSettingsModal() {
  openSettingsModalDialog().then((saved) => {
    if (saved) {
      render();
    }
  });
}

async function openHelpDocument() {
  const helpPath = "pme://help";
  
  if (state.openTabs.some((tab) => tab.path === helpPath)) {
    state.selectedPath = helpPath;
    render();
    return;
  }

  const markdown = helpManualMarkdown.trim()
    ? helpManualMarkdown
    : "# PME - Portable Markdown Editor\n\n使用说明书未找到。";

  const parsed = parseMarkdown(markdown);
  state.files[helpPath] = markdown;
  state.documents[helpPath] = parsed;
  state.paths = [...new Set([...state.paths, helpPath])];
  state.openTabs.push({ name: "帮助", path: helpPath, modified: false });
  state.selectedPath = helpPath;
  render();
}

async function printDocument() {
  if (!state.selectedPath) {
    openMessageModal({ title: "无法打印", message: "请先打开一个 Markdown 文档。" });
    return;
  }

  syncSelectedDocumentToState();
  if (state.editorMode === "source") {
    state.editorMode = "visual";
    render();
    await waitForNextFrame();
    await waitForMilliseconds(250);
  }

  const doc = structuredClone(getCurrentDocument());
  const documentHtml = await getPrintableDocumentHtml(doc, { documentElement: editor?.view?.dom });
  if (!documentHtml) {
    openMessageModal({ title: "无法打印", message: "请先打开一个 Markdown 文档。" });
    return;
  }

  const title = fileName(state.selectedPath).replace(/\.md$/i, "");
  const html = buildPdfExportHtml({
    title,
    documentHtml,
    options: { includeTitle: false, paper: "A4", orientation: "portrait" },
  });

  // Tauri 下打印走 Edge headless 生成 PDF（PDF 样式已烘焙），生成期间显示等待提示
  if (isTauriRuntime()) {
    const closeWait = openWaitModal({ title: "正在生成打印预览", message: "正在生成 PDF 打印预览，请稍候..." });
    try {
      await printDocumentWithTauri(html, openMessageModal);
    } finally {
      closeWait();
    }
    return;
  }

  printPdfHtml(html, () => {
    openMessageModal({ title: "打印失败", message: "无法打印文档。" });
  });
}

async function exportCurrentDocumentToPdf(options) {
  syncSelectedDocumentToState();
  if (state.editorMode === "source") {
    state.editorMode = "visual";
    render();
    await waitForNextFrame();
    await waitForMilliseconds(250);
  }
  await waitForNextFrame();

  const doc = structuredClone(getCurrentDocument());
  const documentHtml = await getPrintableDocumentHtml(doc, { documentElement: editor?.view?.dom });
  if (!documentHtml) {
    openMessageModal({ title: "无法导出", message: "请先打开一个 Markdown 文档。" });
    return;
  }

  const title = fileName(state.selectedPath).replace(/\.md$/i, "");
  const html = buildPdfExportHtml({
    title,
    documentHtml,
    options: { ...options, includeTitle: false },
  });

  if (isTauriRuntime()) {
    await savePdfHtmlWithTauri(html, sanitizePdfFileName(title || "PME") + ".pdf");
    return;
  }

  printPdfHtml(html, () => {
    openMessageModal({ title: "无法导出", message: "请先打开一个 Markdown 文档。" });
  });
}

async function packageCurrentDocument() {
  if (!state.selectedPath) {
    openMessageModal({ title: "无法打包", message: "请先打开一个 Markdown 文档。" });
    return;
  }

  syncSelectedDocumentToState();
  const doc = structuredClone(getCurrentDocument());
  const imageNodes = collectImageNodes(doc);
  const videoNodes = collectVideoNodes(doc);
  const markdownLinks = collectLocalMarkdownLinkTargets(doc);
  const markdownName = fileName(state.selectedPath);
  const originalMarkdown = serializeMarkdown(doc, { basePath: state.selectedPath });

  if (!imageNodes.length && !videoNodes.length && !markdownLinks.length) {
    const savedPath = await saveTextExport(markdownName, originalMarkdown);
    if (savedPath) {
      await openMessageModal({ title: "导出完成", message: "Markdown 已保存到：\n" + savedPath });
    }
    return;
  }

  const confirmed = await openConfirmModal({
    title: "打包当前文档",
    message: "当前文档包含 " + imageNodes.length + " 个图片引用、" + videoNodes.length + " 个视频引用和 " + markdownLinks.length + " 个本地 Markdown 链接。PME 将递归收集关联文档、图片和视频并重写包内链接。原始文件不会被修改。",
    confirmLabel: "开始打包",
    cancelLabel: "取消",
  });
  if (!confirmed) {
    return;
  }

  const closeWait = openWaitModal({ title: "打包中", message: "正在收集资源并打包，请稍候..." });
  const exportResourceLoader = createCurrentExportResourceLoader();
  try {
    const packageResult = await buildMarkdownPackage({
    doc,
    imageNodes,
    videoNodes,
    markdownName,
    rootSourcePath: getSelectedDocumentAbsolutePath(),
    loadText: async (path) => {
      const adapter = state.workspaceAdapter || createWorkspaceAdapter();
      if (!adapter.readTextFilePath) throw new Error("Local Markdown loading is unavailable.");
      return adapter.readTextFilePath(path);
    },
    loadImageResource: exportResourceLoader,
  });
  if (packageResult.missing.length) {
    const shouldContinue = await confirmMissingPackageResources(
      openConfirmModal,
      packageResult.missing,
      "文档或图片资源",
    );
    if (!shouldContinue) {
      return;
    }
  }

    const savedPath = await saveBlobExport(
      getMarkdownPackageFileName(markdownName),
      packageResult.blob,
    );
    await showPackageSavedMessage(openMessageModal, "ZIP", savedPath);
  } finally {
    closeWait();
  }
}

async function exportCurrentDocumentAsWord() {
  if (!state.selectedPath) {
    openMessageModal({ title: "无法导出", message: "请先打开一个 Markdown 文档。" });
    return;
  }

  syncSelectedDocumentToState();
  const doc = structuredClone(getCurrentDocument());
  const markdownName = fileName(state.selectedPath);
  const closeWait = openWaitModal({ title: "导出中", message: "正在生成 Word 文件，请稍候..." });
  const exportResourceLoader = createCurrentExportResourceLoader();

  try {
    const blob = await buildWordDocumentBlob({
      doc,
      title: "",
      loadImageResource: exportResourceLoader,
      getImageDimensions: getWordImageDimensions,
      renderMath: renderMathWordImage,
      renderVideo: renderVideoWordPoster,
      renderMermaidDiagram: renderMermaidWordImage,
      renderMindMap: renderMindMapWordImage,
      renderSvg: renderSvgWordImage,
    });
    const savedPath = await saveBlobExport(getWordExportFileName(markdownName), blob);
    if (savedPath) {
      await openMessageModal({ title: "导出完成", message: "Word 文件已保存到：\n" + savedPath });
    }
  } catch (error) {
    console.error("Word export error:", error);
    await openMessageModal({ title: "导出失败", message: "Word 导出失败：\n" + (error.message || error) });
  } finally {
    closeWait();
  }
}

async function renderSvgWordImage(code) {
  const svg = normalizeSvgCode(code);
  if (!svg) {
    throw new Error("Invalid SVG.");
  }
  const dimensions = getSvgDiagramDimensions(svg);
  return svgToPngImage(svg, dimensions.width, dimensions.height).catch(() => ({
    data: new TextEncoder().encode(svg),
    width: dimensions.width,
    height: dimensions.height,
    type: "svg",
  }));
}

async function renderMermaidWordImage(code, options = {}) {
  const rendered = findRenderedMermaidSvg(code) || await renderMermaidStaticSvg(code);
  const svg = normalizeMermaidSvgForWord(rendered.svg);
  const scale = Math.min(250, Math.max(10, Number.parseInt(options.scale, 10) || 100)) / 100;
  const width = Math.round(rendered.width * scale);
  const height = Math.round(rendered.height * scale);
  return svgToPngImage(svg, width, height).catch(() => ({
    data: new TextEncoder().encode(svg),
    width,
    height,
    type: "svg",
  }));
}

function findRenderedMermaidSvg(code) {
  const diagrams = document.querySelectorAll("#tiptapEditor .mermaid-diagram");
  for (const diagram of diagrams) {
    if (diagram.dataset.code !== code) {
      continue;
    }
    const svg = diagram.querySelector(".mermaid-diagram__content svg");
    if (!svg) {
      continue;
    }
    const width = svg.viewBox?.baseVal?.width || Number.parseFloat(svg.getAttribute("width") || "") || svg.getBoundingClientRect().width || 800;
    const height = svg.viewBox?.baseVal?.height || Number.parseFloat(svg.getAttribute("height") || "") || svg.getBoundingClientRect().height || 600;
    if (!svg.getAttribute("viewBox")) {
      svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    }
    return {
      svg: new XMLSerializer().serializeToString(svg),
      width,
      height,
    };
  }
  return null;
}

async function renderVideoWordPoster(source, node = {}) {
  const blob = await createCurrentExportResourceLoader()(source);
  const url = URL.createObjectURL(blob);
  try {
    const video = await loadVideoElement(url);
    const sourceWidth = video.videoWidth || 640;
    const sourceHeight = video.videoHeight || 360;
    const displayScale = Math.min(300, Math.max(10, Number.parseInt(node.attrs?.scale, 10) || 100));
    const width = Math.round(Math.min(520, Math.min(sourceWidth, 520) * displayScale / 100));
    const height = Math.round(width * sourceHeight / sourceWidth);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas is unavailable.");
    }
    canvas.width = width;
    canvas.height = height;
    context.fillStyle = "#111827";
    context.fillRect(0, 0, width, height);
    context.drawImage(video, 0, 0, width, height);
    const pngBlob = await canvasToBlob(canvas);
    return {
      data: new Uint8Array(await pngBlob.arrayBuffer()),
      width,
      height,
      type: "png",
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadVideoElement(src) {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.addEventListener("loadeddata", () => {
      try {
        video.currentTime = Math.min(0.1, video.duration || 0);
      } catch {
        resolve(video);
      }
    }, { once: true });
    video.addEventListener("seeked", () => resolve(video), { once: true });
    video.addEventListener("error", () => reject(new Error("Failed to load video poster.")), { once: true });
    video.src = src;
    video.load();
  });
}

export function normalizeMermaidSvgForWord(svgText) {
  if (typeof DOMParser === "undefined") {
    return svgText;
  }
  const parser = new DOMParser();
  const documentNode = parser.parseFromString(svgText, "image/svg+xml");
  const svg = documentNode.querySelector("svg");
  if (!svg) {
    return svgText;
  }

  documentNode.querySelectorAll("foreignObject").forEach((foreignObject) => {
    const label = foreignObject.textContent?.trim();
    if (!label) {
      foreignObject.remove();
      return;
    }
    const x = Number.parseFloat(foreignObject.getAttribute("x") || "0");
    const y = Number.parseFloat(foreignObject.getAttribute("y") || "0");
    const width = Number.parseFloat(foreignObject.getAttribute("width") || "0");
    const height = Number.parseFloat(foreignObject.getAttribute("height") || "0");
    const text = documentNode.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", String(x + width / 2));
    text.setAttribute("y", String(y + height / 2));
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("dominant-baseline", "middle");
    text.setAttribute("font-family", "Microsoft YaHei, Arial, sans-serif");
    text.setAttribute("font-size", "14");
    text.setAttribute("fill", "#111827");
    text.textContent = label;
    foreignObject.replaceWith(text);
  });

  return new XMLSerializer().serializeToString(svg);
}

async function renderMindMapWordImage(data) {
  const rendered = await renderMindMapToSvgImage(data);
  const svg = new TextDecoder().decode(rendered.data);
  return svgToPngImage(svg, rendered.width, rendered.height).catch(() => rendered);
}

async function renderMathWordImage(latex, options = {}) {
  try {
    return renderMathOmml(latex, options);
  } catch {
    try {
      return await renderMathImageDescriptor(latex, options, svgToPngImage);
    } catch {
      return renderMathTextImage(latex, options);
    }
  }
}

function renderMathTextImage(latex, options = {}) {
  const fontSize = options.displayMode ? 22 : 18;
  const width = Math.max(120, Math.min(520, String(latex || "").length * fontSize * 0.7 + 48));
  const height = options.displayMode ? 64 : 36;
  const text = escapeSvgText(formatMathText(latex || ""));
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width)}" height="${height}" viewBox="0 0 ${Math.round(width)} ${height}">`,
    `<rect width="100%" height="100%" fill="#ffffff"/>`,
    `<text x="18" y="${Math.round(height / 2 + fontSize / 3)}" font-family="Cambria Math, Times New Roman, serif" font-size="${fontSize}" fill="#111827">${text}</text>`,
    `</svg>`,
  ].join("");
  return svgToPngImage(svg, width, height).catch(() => ({
    data: new TextEncoder().encode(svg),
    width,
    height,
    type: "svg",
  }));
}

async function getWordImageDimensions(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const image = await loadImageElement(url);
    return {
      width: image.naturalWidth || image.width || 520,
      height: image.naturalHeight || image.height || 322,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function svgToPngImage(svg, width, height) {
  const sourceWidth = Number(width) || 800;
  const sourceHeight = Number(height) || 600;
  const maxWidth = 520;
  const maxHeight = 720;
  const scale = Math.min(1, maxWidth / sourceWidth, maxHeight / sourceHeight);
  const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
  const targetHeight = Math.max(1, Math.round(sourceHeight * scale));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas is unavailable.");
  }
  canvas.width = targetWidth * dpr;
  canvas.height = targetHeight * dpr;
  context.scale(dpr, dpr);

  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  try {
    const image = await loadImageElement(url);
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, targetWidth, targetHeight);
    context.drawImage(image, 0, 0, targetWidth, targetHeight);
    const pngBlob = await canvasToBlob(canvas);
    return {
      data: new Uint8Array(await pngBlob.arrayBuffer()),
      width: targetWidth,
      height: targetHeight,
      type: "png",
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to render SVG image."));
    image.src = src;
  });
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to encode PNG image."));
    }, "image/png");
  });
}

async function packageCurrentDocumentAsHtml() {
  if (!state.selectedPath) {
    openMessageModal({ title: "无法打包", message: "请先打开一个 Markdown 文档。" });
    return;
  }

  syncSelectedDocumentToState();
  const doc = structuredClone(getCurrentDocument());
  const imageNodes = collectImageNodes(doc);
  const videoNodes = collectVideoNodes(doc);
  const markdownName = fileName(state.selectedPath);
  const htmlName = markdownName.replace(/\.(md|markdown)$/i, ".html") || "index.html";

  const confirmed = await openConfirmModal({
    title: "以HTML格式打包",
    message: "当前文档包含 " + imageNodes.length + " 个图片引用和 " + videoNodes.length + " 个视频引用。PME 将把文档转换为 HTML 格式，并将所有资源打包到 assets 目录中。解压后可直接用浏览器打开 HTML 文件查看。",
    confirmLabel: "开始打包",
    cancelLabel: "取消",
  });
  if (!confirmed) {
    return;
  }

  const collapsedHeadings = [];
  if (editor) {
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === "heading" && node.attrs.collapsed) {
        collapsedHeadings.push(pos);
      }
    });
    for (const pos of collapsedHeadings) {
      const node = editor.state.doc.nodeAt(pos);
      if (node && node.type.name === "heading") {
        const tr = editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, collapsed: false });
        editor.view.dispatch(tr);
      }
    }
  }

  const documentHtml = await getPrintableDocumentHtml(doc, { documentElement: editor?.view?.dom, inlineImages: false, staticVideos: false });

  if (editor) {
    for (const pos of collapsedHeadings) {
      const node = editor.state.doc.nodeAt(pos);
      if (node && node.type.name === "heading") {
        const tr = editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, collapsed: true });
        editor.view.dispatch(tr);
      }
    }
  }

  const closeWait = openWaitModal({ title: "打包中", message: "正在转换为 HTML 并打包资源，请稍候..." });
  const exportResourceLoader = createCurrentExportResourceLoader();
  try {
    const packageResult = await buildHtmlPackage({
      doc,
      documentHtml,
      documentTitle: markdownName.replace(/\.(md|markdown)$/i, ""),
      imageNodes,
      videoNodes,
      htmlName,
      rootSourcePath: getSelectedDocumentAbsolutePath(),
      loadImageResource: exportResourceLoader,
    });
  if (packageResult.missing.length) {
    const shouldContinue = await confirmMissingPackageResources(
      openConfirmModal,
      packageResult.missing,
      "图片或视频资源",
    );
    if (!shouldContinue) {
      return;
    }
  }

    const savedPath = await saveBlobExport(
      getHtmlPackageFileName(markdownName),
      packageResult.blob,
    );
    await showPackageSavedMessage(openMessageModal, "HTML ZIP", savedPath);
  } finally {
    closeWait();
  }
}

function getSelectedDocumentAbsolutePath() {
  return resolveSelectedDocumentAbsolutePath(
    state.selectedPath,
    state.workspaceAdapter?.getWorkspaceInfo?.(),
  );
}

function createCurrentExportResourceLoader() {
  return createExportResourceLoader({
    files: state.files,
    isTauri: isTauriRuntime(),
    loadLocalImageResource,
    selectedPath: state.selectedPath,
  });
}

async function saveTextExport(defaultFileName, content) {
  const adapter = state.workspaceAdapter || createWorkspaceAdapter();
  return saveTextExportWithAdapter(adapter, defaultFileName, content);
}

async function saveBlobExport(defaultFileName, blob) {
  const adapter = state.workspaceAdapter || createWorkspaceAdapter();
  return saveBlobExportWithAdapter(adapter, defaultFileName, blob);
}

async function savePdfHtmlWithTauri(html, defaultFileName) {
  return savePdfHtmlWithTauriDialog(html, defaultFileName, openMessageModal);
}

function openImageInsertPanel() {
  if (!editor) {
    return;
  }

  openImageInsertModal().then(async (result) => {
    if (!result) {
      return;
    }

    if (result.kind === "files") {
      await insertImageFiles(result.files, { scale: result.scale });
    } else if (result.kind === "url") {
      await insertNetworkImage(result.url, { scale: result.scale });
    } else if (result.kind === "asset") {
      await insertImageAsset(result.asset, { scale: result.scale });
    } else if (result.kind === "assets") {
      for (const asset of result.assets) {
        await insertImageAsset(asset, { scale: result.scale });
      }
    }
  });
}

function openVideoInsertPanel() {
  if (!editor) {
    return;
  }

  openVideoInsertModal().then(async (result) => {
    if (!result) {
      return;
    }

    if (result.kind === "files") {
      await insertVideoFiles(result.files, { scale: result.scale });
    } else if (result.kind === "url") {
      await insertNetworkVideo(result.url, { scale: result.scale });
    } else if (result.kind === "asset") {
      await insertVideoAsset(result.asset, { scale: result.scale });
    } else if (result.kind === "assets") {
      for (const asset of result.assets) {
        await insertVideoAsset(asset, { scale: result.scale });
      }
    }
  });
}

async function insertNetworkVideo(url, options = {}) {
  if (!editor) {
    return;
  }

  const scale = normalizeImageScale(options.scale);
  const originalWidth = await getVideoIntrinsicWidth(url);
  const containerWidth = editor.view.dom.clientWidth - 40;
  let width = null;
  
  if (scale && originalWidth) {
    width = getScaledImageWidth(scale, originalWidth);
  } else if (originalWidth && originalWidth > containerWidth) {
    width = containerWidth;
  } else if (originalWidth) {
    width = originalWidth;
  }
  
  editor.chain().focus().setVideo({
    src: url,
    controls: true,
    ...(width ? { width, scale, originalWidth } : {}),
  }).run();
}

async function insertVideoFiles(videoFiles, options = {}) {
  for (const file of videoFiles) {
    const previewUrl = URL.createObjectURL(file);
    const assetPath = file.path ? file.path.replace(/\\/g, "/") : (file.name || "video.mp4");
    const scale = normalizeImageScale(options.scale);
    const originalWidth = await getVideoIntrinsicWidth(previewUrl);
    const containerWidth = editor.view.dom.clientWidth - 40;
    let width = null;
    
    if (scale && originalWidth) {
      width = getScaledImageWidth(scale, originalWidth);
    } else if (originalWidth && originalWidth > containerWidth) {
      width = containerWidth;
    } else if (originalWidth) {
      width = originalWidth;
    }
    
    editor.chain().focus().setVideo({
      src: previewUrl,
      assetSrc: assetPath,
      controls: true,
      ...(width ? { width, scale, originalWidth } : {}),
    }).run();
  }
}

async function insertVideoAsset(asset, options = {}) {
  if (!editor) {
    return;
  }

  const scale = normalizeImageScale(options.scale);
  const originalWidth = await getVideoIntrinsicWidth(asset.previewUrl);
  const containerWidth = editor.view.dom.clientWidth - 40;
  let width = null;
  
  if (scale && originalWidth) {
    width = getScaledImageWidth(scale, originalWidth);
  } else if (originalWidth && originalWidth > containerWidth) {
    width = containerWidth;
  } else if (originalWidth) {
    width = originalWidth;
  }
  
  editor.chain().focus().setVideo({
    src: asset.previewUrl,
    assetSrc: asset.assetPath,
    controls: true,
    ...(width ? { width, scale, originalWidth } : {}),
  }).run();
}

async function insertNetworkImage(url, options = {}) {
  if (!editor) {
    return;
  }

  const scale = normalizeImageScale(options.scale);
  const originalWidth = scale ? await getImageIntrinsicWidth(url) : null;
  const width = getScaledImageWidth(scale, originalWidth);
  editor.chain().focus().setImage({
    src: url,
    alt: getNetworkImageName(url, "image/png").replace(/\.[^.]+$/, ""),
    ...(width ? { width, scale, originalWidth } : {}),
  }).run();
}

function handleDragEnter(event) {
  if (isBlockDragInProgress) {
    return;
  }
  if (!hasImageFileItem(event.dataTransfer?.items) && !hasMarkdownFileItem(event.dataTransfer?.items)) {
    return;
  }
  dragDepth += 1;
  document.querySelector(".editor-area")?.classList.add("is-dragging-image");
}

function handleDragOver(event) {
  if (isBlockDragInProgress) {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }
    return;
  }
  if (!hasImageFileItem(event.dataTransfer?.items) && !hasMarkdownFileItem(event.dataTransfer?.items)) {
    return;
  }
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = "copy";
  }
}

function handleDragLeave() {
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) {
    document.querySelector(".editor-area")?.classList.remove("is-dragging-image");
  }
}

async function handleDrop(event) {
  if (isBlockDragInProgress) {
    isBlockDragInProgress = false;
    return;
  }

  const markdownFiles = getMarkdownFilesFromFileList(event.dataTransfer?.files);
  if (markdownFiles.length) {
    event.preventDefault();
    event.stopPropagation();
    dragDepth = 0;
    document.querySelector(".editor-area")?.classList.remove("is-dragging-image");
    await openDroppedMarkdownFiles(markdownFiles);
    return;
  }

  if (!editor && state.editorMode !== "source") {
    return;
  }

  const imageFiles = getImageFilesFromFileList(event.dataTransfer?.files);
  if (!imageFiles.length) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  dragDepth = 0;
  document.querySelector(".editor-area")?.classList.remove("is-dragging-image");
  insertImageFiles(imageFiles);
}

function hasMarkdownFileItem(items) {
  return [...(items || [])].some((item) => {
    const file = item.kind === "file" ? item.getAsFile?.() : null;
    return file ? isMarkdownFile(file) : item.kind === "file" || /markdown|plain/i.test(item.type || "");
  });
}

function getMarkdownFilesFromFileList(files) {
  return [...(files || [])].filter(isMarkdownFile);
}

function isMarkdownFile(file) {
  return /\.(md|markdown)$/i.test(file?.name || "");
}

async function openDroppedMarkdownFiles(files) {
  for (const file of files) {
    if (isTauriRuntime() && file.path) {
      const adapter = createWorkspaceAdapter();
      const workspace = await adapter.openRecentMarkdownFile?.({ filePath: file.path });
      if (workspace) {
        await addMarkdownFileToWorkspace(workspace, adapter);
        continue;
      }
    }

    const path = getDroppedMarkdownPath(file.name);
    const markdown = await file.text();
    state.screen = "shell";
    state.workspaceName ||= "Dropped Markdown";
    state.files[path] = markdown;
    state.documents[path] = hydrateImagePreviews(parseMarkdown(markdown), state.files, { basePath: path });
    state.paths = [...new Set([...state.paths, path])];
    state.tree = buildWorkspaceTree(state.paths);
    if (!state.openTabs.some((tab) => tab.path === path)) {
      state.openTabs.push({ name: fileName(path), path, modified: false });
    }
    selectDocumentPath(path);
  }
}

function getDroppedMarkdownPath(name) {
  const baseName = name || "Dropped.md";
  if (!state.files[baseName]) {
    return baseName;
  }
  const extension = baseName.match(/\.(md|markdown)$/i)?.[0] || ".md";
  const stem = baseName.slice(0, -extension.length);
  let index = 2;
  while (state.files[`${stem}-${index}${extension}`]) {
    index += 1;
  }
  return `${stem}-${index}${extension}`;
}

async function handlePaste(event) {
  if (isMindMapDiagramEvent(event)) {
    return;
  }
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    event.preventDefault();
    const text = await navigator.clipboard.readText();
    const finalText = pastePlainTextMode ? stripMarkdownFormatting(text) : text;
    pastePlainTextMode = false;
    sourceEditor.value = sourceEditor.value.substring(0, sourceEditor.selectionStart) + finalText + sourceEditor.value.substring(sourceEditor.selectionEnd);
    sourceEditor.focus();
    handleSourceInput({ target: sourceEditor });
    return;
  }

  if (!editor) {
    return;
  }

  const htmlImageUrl = getClipboardHtmlImageUrl(event.clipboardData);
  if (htmlImageUrl) {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    insertNetworkImage(htmlImageUrl);
    return;
  }

  const imageFiles = getImageFilesFromItems(event.clipboardData?.items);
  if (imageFiles.length) {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    insertImageFiles(imageFiles, { embedDataUrl: true });
    return;
  }

  const text = event.clipboardData?.getData("text/plain");
  const isStructuredTextTarget = !editor.isActive("table")
    && !editor.isActive("codeBlock")
    && !editor.isActive("mermaidDiagram")
    && !editor.isActive("svgDiagram")
    && !editor.isActive("blockMath");
  const clipboardFragments = !pastePlainTextMode && isStructuredTextTarget
    ? clipboardContentToFragments({
      html: event.clipboardData?.getData("text/html") || "",
      text: text || "",
    })
    : [];
  const clipboardDocument = clipboardFragmentsToDocument(clipboardFragments, parseMarkdown);
  if (clipboardDocument.length) {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    pastePlainTextMode = false;
    editor.chain().focus().insertContent(clipboardDocument).run();
    return;
  }

  if (text) {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    const isPlainText = pastePlainTextMode;
    pastePlainTextMode = false;

    if (isPlainText) {
      const plainText = stripMarkdownFormatting(text);
      const parsed = parseMarkdown(plainText);
      if (parsed.content && parsed.content.length > 0) {
        editor.chain().focus().insertContent(parsed).run();
      } else {
        editor.chain().focus().insertContent(plainText).run();
      }
    } else if (editor.isActive("codeBlock") || editor.isActive("mermaidDiagram") || editor.isActive("svgDiagram") || editor.isActive("blockMath")) {
      editor.chain().focus().insertContent(text).run();
    } else {
      const parsed = parseMarkdown(text);
      if (parsed.content && parsed.content.length > 0) {
        editor.chain().focus().insertContent(parsed).run();
      } else {
        editor.chain().focus().insertContent(text).run();
      }
    }
  }
}

async function handleCopy(event) {
  if (isMindMapDiagramEvent(event)) {
    return;
  }
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    return;
  }

  if (!editor) return;

  const nativeSelection = getNativeEditorSelectionRange();
  const selection = nativeSelection
    ? TextSelection.create(editor.state.doc, nativeSelection.from, nativeSelection.to)
    : editor.state.selection;
  if (selection.empty) return;

  const markdown = serializeEditorSelection(selection, editor.state);

  if (event.clipboardData) {
    event.preventDefault();
    event.clipboardData.setData("text/plain", markdown);
    return;
  }

  try {
    await navigator.clipboard.writeText(markdown);
  } catch (error) {
    console.warn("Failed to copy editor selection", error);
  }
}

function serializeEditorSelection(selection, state) {
  const slice = state.doc.slice(selection.from, selection.to);
  const json = slice.toJSON();
  const content = json.content || [];
  const isInlineOnly = content.length > 0 && content.every((node) => node.type === "text" || node.type === "hardBreak");
  const parent = selection.$from?.parent;

  if (isInlineOnly && parent?.type?.inlineContent && parent.type.name !== "doc") {
    return serializeMarkdown({
      type: "doc",
      content: [{
        type: parent.type.name,
        attrs: parent.attrs,
        content,
      }],
    });
  }

  return serializeMarkdown(json);
}

function getNativeEditorSelectedText() {
  const editorElement = document.querySelector("#tiptapEditor");
  const selection = window.getSelection?.();
  if (!editorElement || !selection || selection.isCollapsed) {
    return "";
  }

  const anchorNode = selection.anchorNode;
  const focusNode = selection.focusNode;
  if (!anchorNode || !focusNode) {
    return "";
  }

  if (!editorElement.contains(anchorNode) || !editorElement.contains(focusNode)) {
    return "";
  }

  return selection.toString();
}

function getNativeEditorSelectionRange() {
  const selection = window.getSelection?.();
  const text = getNativeEditorSelectedText();
  const anchorNode = selection?.anchorNode;
  const focusNode = selection?.focusNode;
  if (!text || !anchorNode || !focusNode) {
    return null;
  }

  try {
    const anchor = editor.view.posAtDOM(anchorNode, selection.anchorOffset);
    const focus = editor.view.posAtDOM(focusNode, selection.focusOffset);
    const from = Math.min(anchor, focus);
    const to = Math.max(anchor, focus);
    return from < to ? { text, from, to } : null;
  } catch {
    return null;
  }
}

function deleteEditorSelectionRange(range) {
  const textSelection = TextSelection.create(editor.state.doc, range.from, range.to);
  const transaction = editor.state.tr.setSelection(textSelection).deleteSelection();
  editor.view.dispatch(transaction.scrollIntoView());
  editor.view.focus();
}

async function handleEditorClick(event) {
  let target = event.target;
  while (target && target.nodeName !== "A") {
    target = target.parentElement;
    if (!target || target.classList?.contains("ProseMirror")) break;
  }
  
  if (!target || target.nodeName !== "A") return;
  
  const url = target.getAttribute("href");
  if (!url || !url.startsWith("http")) return;
  
  event.preventDefault();
  event.stopPropagation();
  
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("open_external_url", { url });
  } catch {
    window.open(url, "_blank");
  }
}

async function handleCut(event) {
  if (isMindMapDiagramEvent(event)) {
    return;
  }
  const sourceEditor = document.querySelector(".source-editor");
  if (sourceEditor) {
    const selectedText = sourceEditor.value.substring(sourceEditor.selectionStart, sourceEditor.selectionEnd);
    if (selectedText) {
      event.preventDefault();
      await navigator.clipboard.writeText(selectedText);
      sourceEditor.value = sourceEditor.value.substring(0, sourceEditor.selectionStart) + sourceEditor.value.substring(sourceEditor.selectionEnd);
      handleSourceInput({ target: sourceEditor });
    }
    return;
  }

  if (!editor) return;

  const nativeSelection = getNativeEditorSelectionRange();
  const selection = nativeSelection
    ? TextSelection.create(editor.state.doc, nativeSelection.from, nativeSelection.to)
    : editor.state.selection;
  if (selection.empty) return;

  event.preventDefault();
  const markdown = serializeEditorSelection(selection, editor.state);
  if (event.clipboardData) {
    event.clipboardData.setData("text/plain", markdown);
  } else {
    await navigator.clipboard.writeText(markdown);
  }
  if (nativeSelection) {
    deleteEditorSelectionRange(nativeSelection);
  } else {
    editor.chain().focus().deleteSelection().run();
  }
}

function handlePasteShortcut(event) {
  if (isMindMapDiagramEvent(event)) {
    return;
  }
  const primary = Boolean(event.ctrlKey || event.metaKey);
  if (primary && event.shiftKey && event.key.toLowerCase() === "v") {
    pastePlainTextMode = true;
  }
}

function isMindMapDiagramEvent(event) {
  return Boolean(event.target.closest?.(".mindmap-diagram"));
}

async function insertImageFiles(imageFiles, options = {}) {
  for (const file of imageFiles) {
    const source = options.embedDataUrl ? await blobToDataUrl(file) : URL.createObjectURL(file);
    const asset = createImageAsset({ originalName: file.name || "clipboard.png" });
    const assetPath = resolveInsertedImageAssetPath({
      file,
      generatedAsset: asset,
      embedDataUrl: options.embedDataUrl,
    });

    await insertImageAsset({
      src: source,
      alt: asset.alt,
      assetPath,
      originalWidth: await getImageIntrinsicWidth(source),
    }, { ...options, revokeSrcAfterLoad: !options.embedDataUrl });
  }
}

async function insertImageAsset(asset, options = {}) {
  if (!editor) {
    return;
  }

  const originalWidth = asset.originalWidth || await getImageIntrinsicWidth(asset.previewUrl || asset.src);
  const scale = normalizeImageScale(options.scale);
  const width = getScaledImageWidth(scale, originalWidth);
  editor.chain().focus().setImage({
    src: asset.previewUrl || asset.src,
    alt: asset.alt || (asset.assetPath ? fileName(asset.assetPath).replace(/\.[^.]+$/, "") : "image"),
    ...(asset.assetPath ? { assetSrc: asset.assetPath } : {}),
    ...(width ? { width, scale, originalWidth } : {}),
  }).run();
}

function destroyEditor() {
  if (editor) {
    flushMindMapEdits(editor.view.dom);
    editor.destroy();
    editor = null;
  }
  lastSelectionBlockPos = null;
}

function refreshEditorMetadata() {
  const activeTab = document.querySelector('.tab--active [data-tab="' + cssEscape(state.selectedPath) + '"] .tab__label');
  if (activeTab) {
    const tab = state.openTabs.find((item) => item.path === state.selectedPath);
    activeTab.textContent = tab.name + (tab.modified ? " *" : "");
  }

  const statusItems = document.querySelectorAll(".statusbar span");
  const stats = getDocumentStats(getDocumentText());
  if (statusItems[1]) {
    statusItems[1].textContent = "字数: " + stats.words;
  }
  if (statusItems[2]) {
    statusItems[2].textContent = "字符: " + stats.characters;
  }
  refreshToolbarState();
}

function refreshTreeView() {
  const tree = document.querySelector(".tree");
  if (!tree) {
    return;
  }

  tree.innerHTML = renderSidebar();
  renderIcons();
  bindSidebarEvents();
}

function refreshOutlineView() {
  const outline = document.querySelector(".outline-section");
  if (!outline) {
    return;
  }

  outline.innerHTML = renderOutlineHeader() + renderOutline();
  bindOutlineEvents();
}

function bindSidebarEvents() {
  document.querySelectorAll("[data-file-action]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      if (button.dataset.fileAction === "rename") {
        renameCurrentMarkdownDocument(button.dataset.path);
      } else if (button.dataset.fileAction === "delete") {
        deleteCurrentMarkdownDocument(button.dataset.path);
      }
    });
  });
  document.querySelectorAll(".tree-item").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.type === "markdown") {
        openDocument(button.dataset.path);
      } else if (button.dataset.type === "folder") {
        toggleFolder(button.dataset.path);
      }
    });
  });
  bindOutlineEvents();
}

function toggleFolder(path) {
  if (state.collapsedFolders.has(path)) {
    state.collapsedFolders.delete(path);
  } else {
    state.collapsedFolders.add(path);
  }
  refreshTreeView();
}

function bindOutlineEvents() {
  document.querySelectorAll("[data-outline-collapse-level]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const level = button.dataset.outlineCollapseLevel;
      applyOutlineCollapse(level === "all" ? null : Number(level));
    });
  });

  document.querySelectorAll("[data-outline-index]").forEach((button) => {
    button.addEventListener("click", () => {
      navigateToOutlineItem(Number(button.dataset.outlineIndex));
    });
  });

  document.querySelectorAll("[data-outline-group]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const groupId = button.dataset.outlineGroup;
      const group = document.getElementById(groupId);
      if (group) {
        group.classList.toggle("outline-group--collapsed");
        if (!state.collapsedOutlineGroups[state.selectedPath]) {
          state.collapsedOutlineGroups[state.selectedPath] = new Set();
        }
        const collapsedGroups = state.collapsedOutlineGroups[state.selectedPath];
        const isCollapsed = group.classList.contains("outline-group--collapsed");
        if (isCollapsed) {
          collapsedGroups.add(groupId);
        } else {
          collapsedGroups.delete(groupId);
        }
        button.textContent = isCollapsed ? "▶" : "▼";
      }
    });
  });
}

function refreshToolbarState() {
  document.querySelectorAll("[data-command='source-view']").forEach((button) => {
    button.classList.toggle("is-active", state.editorMode === "source");
  });

  if (!editor) {
    return;
  }

  const inTable = editor.isActive("table");
  const activeTableAlign = normalizeTextAlign(
    editor.getAttributes("tableCell").textAlign || editor.getAttributes("tableHeader").textAlign,
  );
  const selectedMediaAlign = normalizeTextAlign(
    ["image", "video"].includes(editor.state.selection?.node?.type?.name)
      ? editor.state.selection.node.attrs?.textAlign
      : null,
  );
  const activeCommands = {
    "source-view": state.editorMode === "source",
    paragraph: editor.isActive("paragraph"),
    "heading-1": editor.isActive("heading", { level: 1 }),
    "heading-2": editor.isActive("heading", { level: 2 }),
    "heading-3": editor.isActive("heading", { level: 3 }),
    "heading-4": editor.isActive("heading", { level: 4 }),
    "heading-5": editor.isActive("heading", { level: 5 }),
    "heading-6": editor.isActive("heading", { level: 6 }),
    bold: editor.isActive("bold"),
    italic: editor.isActive("italic"),
    underline: editor.isActive("underline"),
    strike: editor.isActive("strike"),
    code: editor.isActive("code"),
    "align-left": selectedMediaAlign === "left" || editor.isActive({ textAlign: "left" }),
    "align-center": selectedMediaAlign === "center" || editor.isActive({ textAlign: "center" }),
    "align-right": selectedMediaAlign === "right" || editor.isActive({ textAlign: "right" }),
    "align-justify": editor.isActive({ textAlign: "justify" }),
    link: editor.isActive("link"),
    "bullet-list": editor.isActive("bulletList"),
    "ordered-list": editor.isActive("orderedList"),
    "task-list": editor.isActive("taskList"),
    blockquote: editor.isActive("blockquote"),
    "code-block": editor.isActive("codeBlock"),
    table: inTable,
    "table-align-left": activeTableAlign === "left",
    "table-align-center": activeTableAlign === "center",
    "table-align-right": activeTableAlign === "right",
  };
  const tableCommands = new Set([
    "table-row-after",
    "table-row-before",
    "table-column-after",
    "table-column-before",
    "table-toggle-header",
    "table-align-left",
    "table-align-center",
    "table-align-right",
    "table-delete-row",
    "table-delete-column",
    "table-delete",
    "table-merge-cells",
    "table-split-cell",
  ]);

  document.querySelectorAll("[data-command]").forEach((button) => {
    button.classList.toggle("is-active", Boolean(activeCommands[button.dataset.command]));
    if (button.dataset.command === "unlink") {
      button.disabled = !editor.isActive("link");
    }
    if (button.dataset.command === "heading-collapse") {
      button.disabled = !editor.isActive("heading");
    }
    if (tableCommands.has(button.dataset.command)) {
      button.disabled = !inTable;
    }
  });
}

function renderIcons() {
  createIcons({ icons: lucideIcons });
}

function fileIcon(type) {
  if (type === "folder") {
    return "Folder";
  }
  if (type === "markdown") {
    return "FileText";
  }
  if (type === "image") {
    return "Image";
  }
  return "File";
}

window.addEventListener("beforeunload", (event) => {
  const modifiedTabs = state.openTabs.filter((tab) => tab.modified);
  if (modifiedTabs.length > 0) {
    event.preventDefault();
    event.returnValue = "";
  }
});

async function saveAllModifiedTabs() {
  syncSelectedDocumentToState();
  const modifiedTabs = state.openTabs.filter((tab) => tab.modified);
  for (const tab of modifiedTabs) {
    try {
      if (await trySaveMarkdownPath(tab.path, state.files[tab.path])) {
        tab.modified = false;
      } else {
        if (tab.path === state.selectedPath) {
          const savedPath = await saveTextExport(fileName(tab.path), state.files[tab.path]);
          if (savedPath) {
            tab.modified = false;
          } else {
            return false;
          }
        }
      }
    } catch (e) {
      console.error("Failed to save modified tab:", e);
      await openMessageModal({
        title: "保存失败",
        message: getErrorMessage(e, "无法保存当前 Markdown 文件。"),
      });
      return false;
    }
  }
  return true;
}

if (isTauriRuntime()) {
  let isHandlingClose = false;
  import("@tauri-apps/api/window")
    .then(({ getCurrentWindow }) => {
      const win = getCurrentWindow();
      win.onCloseRequested(async (event) => {
        if (isHandlingClose) {
          return;
        }
        syncSelectedDocumentToState();
        const modifiedTabs = state.openTabs.filter((tab) => tab.modified);
        if (modifiedTabs.length === 0) {
          return;
        }
        event.preventDefault();
        isHandlingClose = true;
        const names = modifiedTabs.map((t) => t.name).join("、");
        const result = await openSaveChangesModal({
          title: "保存更改",
          message: "以下文件尚未保存：" + names + "。是否保存更改？",
        });
        if (result === "save") {
          const success = await saveAllModifiedTabs();
          if (success) {
            await win.destroy();
          } else {
            isHandlingClose = false;
          }
        } else if (result === "discard") {
          await win.destroy();
        } else {
          isHandlingClose = false;
        }
      });
    })
    .catch((error) => {
      console.error("Failed to register close handler:", error);
    });
}

async function handleCliFileOpen(filePath) {
  const adapter = createWorkspaceAdapter();
  try {
    const workspace = await adapter.openRecentMarkdownFile({ filePath });
    if (workspace) {
      if (state.screen === "shell" && state.selectedPath && state.openTabs.length > 0) {
        addMarkdownFileToWorkspace(workspace, adapter);
      } else {
        openWorkspace(
          workspace.projectName,
          getWorkspacePaths(workspace.files, workspace.paths),
          workspace.files,
          adapter,
          workspace.assetIndex,
          workspace.selectedPath,
        );
      }
    }
  } catch (error) {
    console.error("Failed to open file from CLI:", error);
  }
}

if (isTauriRuntime()) {
  import("@tauri-apps/api/event").then(({ listen }) => {
    listen("open-file-from-cli", ({ payload }) => {
      if (typeof payload === "string") {
        handleCliFileOpen(payload);
      }
    });
  });

  import("@tauri-apps/api/core").then(({ invoke }) => {
    invoke("get_command_line_file").then((result) => {
      if (result) {
        handleCliFileOpen(result);
      }
    });
  });
}
