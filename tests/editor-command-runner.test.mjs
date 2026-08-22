import test from "node:test";
import assert from "node:assert/strict";

import { runEditorCommand } from "../src/editor/editor-command-runner.mjs";

function createEditorStub(options = {}) {
  const calls = [];
  const chain = new Proxy({}, {
    get(_target, property) {
      if (property === "run") {
        return () => {
          calls.push(["run"]);
          return true;
        };
      }
      return (...args) => {
        calls.push([property, ...args]);
        return chain;
      };
    },
  });

  return {
    calls,
    chain: () => chain,
    getAttributes: (name) => options.attributes?.[name] || {},
    isActive: (name) => Boolean(options.active?.[name]),
    state: {
      selection: options.selection || { from: 1, to: 1, empty: true },
    },
    view: {
      dom: {
        querySelectorAll: () => options.detailsElements || [],
      },
    },
  };
}

function createSelectedNodeEditorStub(nodeType) {
  const calls = [];
  return {
    calls,
    chain: () => ({
      focus() {
        calls.push(["focus"]);
        return this;
      },
      setTextAlign(value) {
        calls.push(["setTextAlign", value]);
        return this;
      },
      run() {
        calls.push(["run"]);
        return true;
      },
    }),
    getAttributes: () => ({}),
    isActive: () => false,
    state: {
      selection: {
        node: { type: { name: nodeType }, attrs: { src: `${nodeType}.png` } },
        from: 7,
      },
    },
    view: {
      dispatch: (tr) => calls.push(["dispatch", tr]),
    },
  };
}

test("runs source view command without requiring an editor", () => {
  const calls = [];

  runEditorCommand("source-view", {
    editor: null,
    toggleSourceView: () => calls.push("source"),
  });

  assert.deepEqual(calls, ["source"]);
});

test("runs basic TipTap chain commands", () => {
  const editor = createEditorStub();

  runEditorCommand("heading-2", { editor });
  runEditorCommand("align-center", { editor });
  runEditorCommand("bold", { editor });

  assert.deepEqual(editor.calls, [
    ["focus"],
    ["toggleHeading", { level: 2 }],
    ["run"],
    ["focus"],
    ["setTextAlign", "center"],
    ["run"],
    ["focus"],
    ["toggleBold"],
    ["run"],
  ]);
});

test("inserts a visible inline code placeholder for an empty selection", () => {
  const editor = createEditorStub();

  runEditorCommand("code", { editor });

  assert.equal(editor.calls[0][0], "focus");
  assert.equal(editor.calls[1][0], "command");
  assert.equal(typeof editor.calls[1][1], "function");
  assert.deepEqual(editor.calls[2], ["run"]);
});

test("toggles inline code for selected text", () => {
  const editor = createEditorStub({ selection: { from: 1, to: 5, empty: false } });

  runEditorCommand("code", { editor });

  assert.deepEqual(editor.calls, [
    ["focus"],
    ["toggleCode", { language: "plaintext" }],
    ["run"],
  ]);
});

test("aligns selected image and video nodes through node attributes", () => {
  for (const nodeType of ["image", "video"]) {
    const editor = createSelectedNodeEditorStub(nodeType);
    editor.state.tr = {
      setNodeMarkup(pos, _type, attrs) {
        editor.calls.push(["setNodeMarkup", pos, attrs]);
        return { docChanged: true };
      },
    };

    runEditorCommand("align-right", { editor });

    assert.deepEqual(editor.calls, [
      ["focus"],
      ["setNodeMarkup", 7, { src: `${nodeType}.png`, textAlign: "right" }],
      ["dispatch", { docChanged: true }],
    ]);
  }
});

test("aligns the last selected media node when toolbar focus clears node selection", () => {
  const editor = createEditorStub();
  editor.state.selection = { from: 1, to: 1, empty: true };
  editor.state.doc = {
    nodeAt(pos) {
      return pos === 12 ? { type: { name: "image" }, attrs: { src: "image.png" } } : null;
    },
  };
  editor.state.tr = {
    setNodeMarkup(pos, _type, attrs) {
      editor.calls.push(["setNodeMarkup", pos, attrs]);
      return { docChanged: true };
    },
  };
  editor.view.dispatch = (tr) => editor.calls.push(["dispatch", tr]);

  runEditorCommand("align-center", {
    editor,
    getSelectedMediaNodePosition: () => 12,
  });

  assert.deepEqual(editor.calls, [
    ["focus"],
    ["setNodeMarkup", 12, { src: "image.png", textAlign: "center" }],
    ["dispatch", { docChanged: true }],
  ]);
});

test("uses the list indentation fallback for indent commands", () => {
  const calls = [];
  const editor = createEditorStub({ active: { listItem: true, bulletList: true } });
  editor.commands = {
    sinkListItem: () => false,
    updateAttributes: (type, attrs) => {
      calls.push([type, attrs]);
      return true;
    },
  };

  runEditorCommand("indent-more", { editor });

  assert.deepEqual(calls, [["bulletList", { indent: 1 }]]);
});

test("inserts an SVG diagram block", () => {
  const editor = createEditorStub();

  runEditorCommand("svg", { editor });

  assert.deepEqual(editor.calls, [
    ["focus"],
    ["insertSvgDiagram"],
    ["run"],
  ]);
});

test("runs the mindmap insert command", () => {
  const editor = createEditorStub();

  runEditorCommand("mindmap", { editor });

  assert.deepEqual(editor.calls, [
    ["focus"],
    ["insertMindMap"],
    ["run"],
  ]);
});

test("delegates link creation when the current selection is not a link", () => {
  const editor = createEditorStub();
  const calls = [];

  runEditorCommand("link", {
    editor,
    setLinkMark: () => calls.push("link"),
  });

  assert.deepEqual(calls, ["link"]);
  assert.deepEqual(editor.calls, [["focus"]]);
});

test("unsets active links through the command chain", () => {
  const editor = createEditorStub({ active: { link: true } });

  runEditorCommand("link", {
    editor,
    setLinkMark: () => assert.fail("setLinkMark should not run for active links"),
  });

  assert.deepEqual(editor.calls, [
    ["focus"],
    ["unsetLink"],
    ["run"],
  ]);
});

test("inserts a table after the table modal resolves", async () => {
  const editor = createEditorStub();

  runEditorCommand("table", {
    editor,
    openTableInsertModal: async () => ({ rows: 2, cols: 3, withHeaderRow: true }),
  });

  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.deepEqual(editor.calls, [
    ["focus"],
    ["focus"],
    ["insertTable", { rows: 2, cols: 3, withHeaderRow: true }],
    ["run"],
  ]);
});

test("uses injected callbacks for non-chain editor actions", () => {
  const editor = createEditorStub();
  const calls = [];

  runEditorCommand("emoji", { editor, openEmojiPicker: () => calls.push("emoji") });
  runEditorCommand("image", { editor, openImageInsertPanel: () => calls.push("image") });
  runEditorCommand("markdown-link", { editor, insertMarkdownLink: () => calls.push("markdown-link") });
  runEditorCommand("insert-paragraph-above", {
    editor,
    insertParagraphAroundSelection: (_editor, placement) => calls.push(`paragraph:${placement}`),
  });
  runEditorCommand("footnote", { editor, insertFootnote: () => calls.push("footnote") });

  assert.deepEqual(calls, ["emoji", "image", "markdown-link", "paragraph:above", "footnote"]);
});
