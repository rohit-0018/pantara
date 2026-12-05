"use client";
// The side panel's editor for a Doc Pantara saved, loaded only when Edit is pressed (owner 2026-12-05: edit the Doc in the side panel).
import { useEffect, useState } from "react";
import { EditorContent, Extension, Node, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { Plugin } from "@tiptap/pm/state";
import type { Node as PmNode } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import { writeDocAction } from "@/app/_actions/connectors";
import type { DocPiece } from "@/core/ports/google";
import { toEditor, type EdLockedView } from "@/modules/connectors/doc-json";
import { Select } from "@/ui/Select";
import { changeBtn } from "./PieceBar";
import { LEAVE, editBtn } from "./DrivePanel";

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const tool = `grid place-items-center size-11 md:size-8 rounded-[10px] text-ink-2 hover:bg-sunk hover:text-ink aria-pressed:bg-brand-soft aria-pressed:text-ink disabled:opacity-40 disabled:hover:bg-transparent transition-colors ${ring}`;
const mac = typeof navigator !== "undefined" && /Mac|iP(hone|ad)/.test(navigator.platform);
const key = (k: string) => `${mac ? "⌘" : "Ctrl+"}${k}`;

const svg = (d: React.ReactNode) => <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
const ICON = {
  bullet: svg(<><path d="M9.5 7H20M9.5 12H20M9.5 17H20" /><circle cx="5" cy="7" r="1" fill="currentColor" /><circle cx="5" cy="12" r="1" fill="currentColor" /><circle cx="5" cy="17" r="1" fill="currentColor" /></>),
  ordered: svg(<path d="M10 7h10M10 12h10M10 17h10M4.5 5.5 6 4.5v5M4 14.5a1.2 1.2 0 0 1 2.3.4c0 .9-2.3 2.1-2.3 3.1h2.5" />),
  undo: svg(<path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />),
  redo: svg(<path d="m15 14 5-5-5-5m5 5H9.5a5.5 5.5 0 0 0 0 11H13" />),
};

const NOTE = { table: "Edit tables in Google Docs", picture: "Edit pictures in Google Docs", contents: "The table of contents updates in Google Docs" } as const;
const lockedIds = (doc: PmNode) => { const ids: number[] = []; doc.descendants((n) => { if (n.type.name === "locked") ids.push(n.attrs.id as number); return n.type.name !== "locked"; }); return ids.join(","); };
// a table or picture stays as Google has it: drawn read-only in place, and no edit may remove, copy or move it (owner 2026-12-05)
const Locked = Node.create({
  name: "locked", group: "block", atom: true, selectable: false, draggable: false,
  addAttributes: () => ({ id: { default: 0, rendered: false }, kind: { default: "table", rendered: false }, rows: { default: null, rendered: false }, text: { default: "", rendered: false } }),
  parseHTML: () => [],
  renderHTML: ({ node }) => {
    const a = node.attrs as EdLockedView["attrs"];
    const body = a.kind === "table" && a.rows?.length
      ? ["div", { class: "doc-locked-scroll" }, ["table", {}, ["tbody", {}, ...a.rows.map((r) => ["tr", {}, ...r.map((c) => ["td", {}, c])])]]]
      : ["p", {}, a.text || (a.kind === "picture" ? "Picture" : "Table of contents")];
    return ["figure", { class: "doc-locked", contenteditable: "false", "aria-label": a.kind === "table" ? "Table, kept as it is" : "Kept as it is" }, body, ["figcaption", {}, NOTE[a.kind]]];
  },
  addProseMirrorPlugins: () => [new Plugin({ filterTransaction: (tr, state) => !tr.docChanged || lockedIds(tr.doc) === lockedIds(state.doc) })],
});

// a Title or Subtitle keeps Google's own style when written back (owner 2026-12-05)
const Named = Extension.create({ name: "named", addGlobalAttributes: () => [{ types: ["heading"], attributes: { named: { default: null, rendered: false } } }] });
const STYLES = [["0", "Normal text"], ["title", "Title"], ["subtitle", "Subtitle"], ["1", "Heading 1"], ["2", "Heading 2"], ["3", "Heading 3"], ["4", "Heading 4"], ["5", "Heading 5"], ["6", "Heading 6"]] as const;

function Tool({ label, keys, active, disabled, onPress, children }: { label: string; keys?: string; active?: boolean; disabled?: boolean; onPress: () => void; children: React.ReactNode }) {
  // mousedown would take the selection out of the text before the command reads it
  return <button type="button" className={tool} aria-label={label} title={keys ? `${label} (${keys})` : label} aria-pressed={active} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onPress}>{children}</button>;
}

function Bar({ editor }: { editor: Editor }) {
  const s = useEditorState({ editor, selector: ({ editor: e }) => ({
    bold: e.isActive("bold"), italic: e.isActive("italic"), bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"),
    style: e.isActive("heading", { named: "TITLE" }) ? "title" : e.isActive("heading", { named: "SUBTITLE" }) ? "subtitle" : String(([1, 2, 3, 4, 5, 6] as const).find((l) => e.isActive("heading", { level: l })) ?? 0),
    undo: e.can().undo(), redo: e.can().redo(),
  }) });
  const run = () => editor.chain().focus();
  return (
    <div role="toolbar" aria-label="Text style" className="flex flex-wrap items-center gap-0.5">
      <Select aria-label="Paragraph style" value={s.style} className="!h-11 md:!h-9 !w-auto !py-0 text-[12.5px]"
        onChange={(e) => {
          const v = e.target.value;
          if (v === "title" || v === "subtitle") run().setHeading({ level: v === "title" ? 1 : 2 }).updateAttributes("heading", { named: v.toUpperCase() }).run();
          else if (v === "0") run().setParagraph().run();
          else run().setHeading({ level: Number(v) as 1 | 2 | 3 | 4 | 5 | 6 }).run();
        }}>
        {STYLES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
      </Select>
      <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
      <Tool label="Bold" keys={key("B")} active={s.bold} onPress={() => run().toggleBold().run()}><b className="text-[15px] font-bold">B</b></Tool>
      <Tool label="Italic" keys={key("I")} active={s.italic} onPress={() => run().toggleItalic().run()}><i className="text-[15px] font-serif">I</i></Tool>
      <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
      <Tool label="Bulleted list" active={s.bullet} onPress={() => run().toggleBulletList().run()}>{ICON.bullet}</Tool>
      <Tool label="Numbered list" active={s.ordered} onPress={() => run().toggleOrderedList().run()}>{ICON.ordered}</Tool>
      <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
      <Tool label="Undo" keys={key("Z")} disabled={!s.undo} onPress={() => run().undo().run()}>{ICON.undo}</Tool>
      <Tool label="Redo" keys={mac ? "⇧⌘Z" : "Ctrl+Y"} disabled={!s.redo} onPress={() => run().redo().run()}>{ICON.redo}</Tool>
    </div>
  );
}

export default function DocEditor({ file, name, revision, pieces, onSaved, onCancel, onDirty }: {
  file: string; name: string; revision: string; pieces: DocPiece[]; onSaved: () => void; onCancel: () => void; onDirty: (d: boolean) => void;
}) {
  const [dirty, setDirty] = useState(false);
  const [state, setState] = useState<{ saving: true } | { says: string } | null>(null);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] }, trailingNode: false, code: false, codeBlock: false, blockquote: false, horizontalRule: false, strike: false, underline: false, hardBreak: false, link: { openOnClick: false, autolink: false, linkOnPaste: false } }), Named, Locked],
    content: toEditor(pieces),
    editorProps: { attributes: { class: "doc-editor-text", role: "textbox", "aria-multiline": "true", "aria-label": `Text of ${name}` } },
    onUpdate: () => setDirty(true),
  });
  useEffect(() => {
    onDirty(dirty);
    if (!dirty) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", stay);
    return () => window.removeEventListener("beforeunload", stay);
  }, [dirty, onDirty]);
  const saving = !!state && "saving" in state;
  const save = async () => {
    if (!editor || saving) return;
    setState({ saving: true });
    const r = await writeDocAction(file, revision, JSON.stringify(editor.getJSON())).catch(() => ({ ok: false as const, says: "Google did not answer. Your edits are still here: try again in a moment." }));
    if (r.ok) { onDirty(false); onSaved(); } else setState({ says: r.says });
  };
  const cancel = () => { if (!dirty || window.confirm(LEAVE)) { onDirty(false); onCancel(); } };
  return (
    <div className="doc-editor grid grid-rows-[auto_1fr] min-h-full">
      <div className="sticky top-0 z-10 grid gap-2 border-b border-line bg-paper/95 px-3 py-2 backdrop-blur-sm">
        {editor && <Bar editor={editor} />}
        <div className="flex flex-wrap items-center gap-2">
          <p aria-live="polite" className="flex-1 min-w-0 text-[12.5px] text-ink-3">{saving ? "Saving…" : dirty ? "Unsaved changes" : "No changes yet"}</p>
          <button type="button" className={editBtn} onClick={cancel} disabled={saving}>Cancel</button>
          <button type="button" className={changeBtn} onClick={save} disabled={saving || !editor}>{saving ? "Saving…" : "Save"}</button>
        </div>
        {state && "says" in state && <p role="alert" className="text-[13px] text-disputed-deep">{state.says}</p>}
      </div>
      {editor ? <EditorContent editor={editor} className="p-5 md:p-6 text-[14px] leading-[1.65] text-ink break-words" /> : <div className="min-h-[240px]" />}
    </div>
  );
}
