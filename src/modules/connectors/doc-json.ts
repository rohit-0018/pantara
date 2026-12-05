// A Google Doc's blocks to the side panel's editor and back (owner 2026-12-05: edit the Doc in the side panel).
import type { DocBlock, DocPiece, DocRun, DocLocked } from "@/core/ports/google";
import type { EdBlock, EdDoc, EdHead, EdList, EdMark, EdText } from "./schema";

const textOf = (runs: DocRun[]): EdText[] => runs.filter((r) => r.text).map((r) => {
  const marks: EdMark[] = [...(r.bold ? [{ type: "bold" as const }] : []), ...(r.italic ? [{ type: "italic" as const }] : []), ...(r.link ? [{ type: "link" as const, attrs: { href: r.link } }] : [])];
  return { type: "text", text: r.text, ...(marks.length && { marks }) };
});
function node(b: DocBlock): EdBlock {
  const content = textOf(b.runs);
  if (b.style === "p") return { type: "paragraph", ...(content.length && { content }) };
  const attrs: EdHead["attrs"] = b.style === "title" ? { level: 1, named: "TITLE" } : b.style === "subtitle" ? { level: 2, named: "SUBTITLE" } : { level: Number(b.style[1]) as EdHead["attrs"]["level"] };
  return { type: "heading", attrs, ...(content.length && { content }) };
}

/** The editor's locked node as drawn: its place, and what it shows read-only. */
export type EdLockedView = { type: "locked"; attrs: { id: number; kind: DocLocked["locked"]; rows: string[][] | null; text: string } };
const isLocked = (p: DocPiece): p is DocLocked => "locked" in p;

/** Consecutive list paragraphs become nested lists by their level; a level never skips one; tables and pictures are locked blocks in place. */
export function toEditor(pieces: DocPiece[]): EdDoc {
  const out: EdBlock[] = [];
  let stack: { level: number; list: EdList }[] = [];
  let locked = 0;
  for (const b of pieces) {
    if (isLocked(b)) { stack = []; const v: EdLockedView = { type: "locked", attrs: { id: locked++, kind: b.locked, rows: "rows" in b ? b.rows : null, text: "text" in b ? b.text : "" } }; out.push(v); continue; }
    if (!b.list) { stack = []; out.push(node(b)); continue; }
    const level = Math.min(b.list.level, (stack.at(-1)?.level ?? -1) + 1);
    const type = b.list.ordered ? "orderedList" : "bulletList";
    while (stack.length && (stack.at(-1)!.level > level || (stack.at(-1)!.level === level && stack.at(-1)!.list.type !== type))) stack.pop();
    let top = stack.at(-1);
    if (!top || top.level < level) {
      const list: EdList = { type, content: [] };
      if (top) top.list.content.at(-1)!.content.push(list); else out.push(list);
      top = { level, list }; stack.push(top);
    }
    top.list.content.push({ type: "listItem", content: [node(b)] });
  }
  return { type: "doc", content: out.length ? out : [{ type: "paragraph" }] };
}

const runsOf = (c: EdText[] = []): DocRun[] => c.map((t) => {
  const has = (k: EdMark["type"]) => t.marks?.some((m) => m.type === k);
  const link = t.marks?.find((m): m is Extract<EdMark, { type: "link" }> => m.type === "link")?.attrs.href;
  return { text: t.text, ...(has("bold") && { bold: true as const }), ...(has("italic") && { italic: true as const }), ...(link && { link }) };
});

/** The editor's document as Docs paragraphs, split at the locked blocks: each list item's paragraph a bullet at its depth (Docs keeps nine levels). */
export function fromEditor(doc: EdDoc): { parts: DocBlock[][]; locked: number[] } {
  const parts: DocBlock[][] = [[]]; const locked: number[] = [];
  let out = parts[0]!;
  const walk = (nodes: EdBlock[], list?: { ordered: boolean; level: number }) => {
    for (const n of nodes) {
      if (n.type === "locked") { locked.push(n.attrs.id); out = []; parts.push(out); }
      else if (n.type === "heading") out.push({ style: n.attrs.named === "TITLE" && n.attrs.level === 1 ? "title" : n.attrs.named === "SUBTITLE" && n.attrs.level === 2 ? "subtitle" : `h${n.attrs.level}`, ...(list && { list }), runs: runsOf(n.content) });
      else if (n.type === "paragraph") out.push({ style: "p", ...(list && { list }), runs: runsOf(n.content) });
      else {
        const at = { ordered: n.type === "orderedList", level: list ? Math.min(list.level + 1, 8) : 0 };
        for (const it of n.content) walk(it.content, at);
      }
    }
  };
  walk(doc.content);
  return { parts, locked };
}
