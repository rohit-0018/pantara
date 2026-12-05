"use client";
// The side panel's editor for a Doc Pantara saved, loaded only when Edit is pressed (owner 2026-12-05: edit the Doc in the side panel).
import { useEffect, useRef, useState } from "react";
import { EditorContent, Extension, Node, useEditor, useEditorState, type Editor, type JSONContent } from "@tiptap/react";
import { Plugin } from "@tiptap/pm/state";
import type { Node as PmNode } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import type { Outcome } from "@/core/act";
import type { EdLockedView } from "@/modules/connectors/doc-json";
import { Select } from "@/ui/Select";
import { changeBtn, editBtn } from "./PieceBar";
import "./drive.css";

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
  addAttributes: () => ({ id: { default: 0, rendered: false }, kind: { default: "table", rendered: false }, rows: { default: null, rendered: false }, text: { default: "", rendered: false }, note: { default: "", rendered: false } }),
  parseHTML: () => [],
  renderHTML: ({ node }) => {
    const a = node.attrs as Omit<EdLockedView["attrs"], "kind"> & { kind: EdLockedView["attrs"]["kind"] | "other"; note: string };
    const body = a.kind === "table" && a.rows?.length
      ? ["div", { class: "doc-locked-scroll" }, ["table", {}, ["tbody", {}, ...a.rows.map((r) => ["tr", {}, ...r.map((c) => ["td", {}, c])])]]]
      : ["p", {}, a.text || (a.kind === "picture" ? "Picture" : "Table of contents")];
    return ["figure", { class: "doc-locked", contenteditable: "false", "aria-label": a.kind === "table" ? "Table, kept as it is" : "Kept as it is" }, body, ["figcaption", {}, a.note || (a.kind === "other" ? "" : NOTE[a.kind])]];
  },
  addProseMirrorPlugins: () => [new Plugin({ filterTransaction: (tr, state) => !tr.docChanged || lockedIds(tr.doc) === lockedIds(state.doc) })],
});

// a Title or Subtitle keeps Google's own style when written back (owner 2026-12-05)
const Named = Extension.create({
  name: "named", priority: 200,
  addGlobalAttributes: () => [{ types: ["heading"], attributes: { named: { default: null, renderHTML: (a) => (a.named ? { "data-named": String(a.named).toLowerCase() } : {}) } } }],
  // Mod-Alt-1..6 on a Title or Subtitle make a plain heading, as the style menu does (review 2026-12-05)
  addKeyboardShortcuts() { return Object.fromEntries(([1, 2, 3, 4, 5, 6] as const).map((level) => [`Mod-Alt-${level}`, () => !!this.editor.getAttributes("heading").named && this.editor.commands.setNode("heading", { level, named: null })])); },
});
const clean = (t: string) => t.replace(/\t/g, " ").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "");
const STYLES = [["0", "Normal text"], ["title", "Title"], ["subtitle", "Subtitle"], ["1", "Heading 1"], ["2", "Heading 2"], ["3", "Heading 3"], ["4", "Heading 4"], ["5", "Heading 5"], ["6", "Heading 6"]] as const;

/** A heading's attrs for a menu choice; `named` is set or cleared outright, as setNode would keep the old one (review 2026-12-05). */
export const styleAttrs = (v: string) => (v === "title" || v === "subtitle" ? { level: v === "title" ? 1 : 2, named: v.toUpperCase() } : { level: Number(v), named: null });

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
          if (v === "0") run().setParagraph().run();
          else run().setNode("heading", styleAttrs(v)).run();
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

export const EXTENSIONS = [StarterKit.configure({ heading: { levels: [1, 2, 3, 4, 5, 6] }, trailingNode: false, code: false, codeBlock: false, blockquote: false, horizontalRule: false, strike: false, underline: false, hardBreak: false, link: { openOnClick: false, autolink: false, linkOnPaste: false } }), Named, Locked];

/** Asks in the editor's head before edits are thrown away; Keep editing has the focus, Esc keeps them. */
function Discard({ onKeep, onDiscard }: { onKeep: () => void; onDiscard: () => void }) {
  const keep = useRef<HTMLButtonElement>(null);
  useEffect(() => keep.current?.focus(), []);
  return (
    <div role="alertdialog" aria-modal="false" aria-labelledby="doc-discard" onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onKeep(); } }}
      className="flex flex-wrap items-center gap-2 rounded-[12px] border border-line bg-surface px-3 py-2">
      <p id="doc-discard" className="flex-1 min-w-0 text-[13px] font-semibold text-ink">Discard your changes?</p>
      <button ref={keep} type="button" className={changeBtn} onClick={onKeep}>Keep editing</button>
      <button type="button" className={editBtn} onClick={onDiscard}>Discard</button>
    </div>
  );
}

/** `save` gets the editor's JSON: a Google Doc's write, or a piece's next version. `leaving`: the panel asks to close while it is dirty. */
export default function DocEditor({ name, content, save: write, onSaved, onCancel, onDirty, leaving, onKeep, aside }: {
  name: string; content: JSONContent; save: (json: string) => Promise<Outcome>; onSaved: (r: Outcome & { ok: true }) => void; /** `note`: said quietly in the read view */ onCancel: (note?: string) => void; onDirty: (d: boolean) => void;
  leaving?: (() => void) | null; onKeep?: () => void; /** a line beside Save: the piece's Google Doc copy */ aside?: React.ReactNode;
}) {
  const [dirty, setDirty] = useState(false);
  const [ask, setAsk] = useState(false);
  const [state, setState] = useState<{ saving: true } | { says: string } | null>(null);
  const base = useRef<string | null>(null);
  // dirty is the editor's own document against itself as first loaded, so opening and closing never asks (owner 2026-12-05)
  const editor = useEditor({
    immediatelyRender: false,
    extensions: EXTENSIONS,
    content,
    editorProps: { transformPastedText: clean, attributes: { class: "doc-editor-text", role: "textbox", "aria-multiline": "true", "aria-label": `Text of ${name}` } },
    onCreate: ({ editor: e }) => { base.current = JSON.stringify(e.getJSON()); },
    onUpdate: ({ editor: e }) => setDirty(base.current !== null && JSON.stringify(e.getJSON()) !== base.current),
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
    const r = await write(JSON.stringify(editor.getJSON())).catch(() => ({ ok: false as const, code: "", says: "It did not save. Your edits are still here: try again in a moment." }));
    if (r.ok) { onDirty(false); onSaved(r); } else if (r.code === "unchanged") { onDirty(false); onCancel(r.says); } else setState({ says: r.says });
  };
  const cancel = () => { if (dirty) setAsk(true); else { onDirty(false); onCancel(); } };
  const asking = ask || !!leaving;
  const keep = () => { setAsk(false); onKeep?.(); editor?.commands.focus(); };
  const discard = () => { setAsk(false); onDirty(false); if (leaving) leaving(); else onCancel(); };
  return (
    <div className="doc-editor grid grid-rows-[auto_1fr] min-h-full">
      <div className="sticky top-0 z-10 grid gap-2 border-b border-line bg-paper/95 px-3 py-2 backdrop-blur-sm">
        {editor && <Bar editor={editor} />}
        <div className="flex flex-wrap items-center gap-2">
          <p aria-live="polite" className="flex-1 min-w-0 text-[12.5px] text-ink-3">{saving ? "Saving…" : dirty ? "Unsaved changes" : "No changes yet"}</p>
          <button type="button" className={editBtn} onClick={cancel} disabled={saving}>Cancel</button>
          <button type="button" className={`${changeBtn} disabled:bg-sunk disabled:text-ink-3 disabled:shadow-none disabled:hover:bg-sunk disabled:active:scale-100 disabled:cursor-not-allowed`} onClick={save} disabled={saving || !editor || !dirty}>{saving ? "Saving…" : "Save"}</button>
        </div>
        {aside}
        {asking && <Discard onKeep={keep} onDiscard={discard} />}
        {state && "says" in state && <p role="alert" className="text-[13px] text-disputed-deep">{state.says}</p>}
      </div>
      {editor ? <EditorContent editor={editor} className="p-5 md:p-6 text-[14px] leading-[1.65] text-ink break-words" /> : <div className="min-h-[240px]" />}
    </div>
  );
}
