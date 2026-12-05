// A document piece's markdown to the side panel's editor and back, and its Word or PowerPoint file from the edited text (owner 2026-12-05). Pure.
import type { EdBlock, EdDoc, EdHead, EdList, EdMark, EdText } from "@/modules/connectors/schema";
import type { DocSpec, DeckSpec } from "@/core/engine/office";

/** What the editor shows for a part it keeps as it is: a table's cells, or the part's own text. */
export type MdLocked = { type: "locked"; attrs: { id: number; kind: "table" | "other"; rows: string[][] | null; text: string; note: string } };
type Part = { t: "h"; level: number; text: string } | { t: "p"; text: string } | { t: "li"; depth: number; ordered: boolean; n: number; text: string } | { t: "lock"; src: string; rows: string[][] | null };

const RULE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/; // as Prose reads a table (owner 2026-12-05)
const cells = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const NOTE_TABLE = "Tables change through Change it", NOTE_OTHER = "Kept as it is: change it through Change it";

/** Pure: markdown → the parts the editor knows; tables, code, quotes, rules and pictures are kept whole as locked parts. */
function parts(md: string): Part[] {
  const out: Part[] = [];
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (!line.trim()) continue;
    if (/^\s*```/.test(line)) {
      const at = i;
      while (++i < lines.length && !/^\s*```/.test(lines[i]!));
      out.push({ t: "lock", src: lines.slice(at, i + 1).join("\n"), rows: null }); continue;
    }
    if (line.includes("|") && RULE.test(lines[i + 1] ?? "")) {
      const at = i; const rows = [cells(line)]; i += 2;
      while (i < lines.length && lines[i]!.includes("|") && lines[i]!.trim()) rows.push(cells(lines[i++]!));
      i--; out.push({ t: "lock", src: lines.slice(at, i + 1).join("\n"), rows }); continue;
    }
    if (/^\s*>/.test(line)) {
      const at = i;
      while (i + 1 < lines.length && /^\s*>/.test(lines[i + 1]!)) i++;
      out.push({ t: "lock", src: lines.slice(at, i + 1).join("\n"), rows: null }); continue;
    }
    if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line) || /^\s*!\[/.test(line)) { out.push({ t: "lock", src: line, rows: null }); continue; }
    const head = /^\s*(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (head) { out.push({ t: "h", level: head[1]!.length, text: head[2]! }); continue; }
    const item = /^(\s*)(?:[-*+•]|(\d+)[.)])\s+(.*)$/.exec(line);
    if (item) { out.push({ t: "li", depth: Math.floor(item[1]!.replace(/\t/g, "  ").length / 2), ordered: !!item[2], n: Number(item[2] ?? 1), text: item[3]! }); continue; }
    const last = out.at(-1); // a line of its own stays its own paragraph: "**Company:** …" lines read as rows (owner 2026-12-05)
    if (last?.t === "li" && lines[i - 1]?.trim() && /^\s+/.test(line)) last.text += ` ${line.trim()}`;
    else out.push({ t: "p", text: line.trim() });
  }
  return out;
}

const INLINE = /(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|(?<![\w*])\*[^*\s](?:[^*]*[^*\s])?\*(?![\w*])|\[[^\]\n]+\]\((?:https?:\/\/|mailto:)[^\s)]+\))/g;
const MAX_START = 999_999;
const CTRL = /[\u0000-\u0008\u000b-\u001f\u007f]/g;
/** **bold**, *italic* and http or mailto links inside a line; anything else stays as typed. */
export function inline(s: string): EdText[] {
  const out: EdText[] = [];
  for (const p of s.replace(/\t/g, " ").replace(CTRL, "").replace(/\n/g, " ").split(INLINE)) {
    if (!p) continue;
    const link = /^\[([^\]]+)\]\(([^\s)]+)\)$/.exec(p);
    const [text, marks]: [string, EdMark[]] = link ? [link[1]!, [{ type: "link", attrs: { href: link[2]! } }]]
      : p.startsWith("***") && p.endsWith("***") && p.length > 6 ? [p.slice(3, -3), [{ type: "bold" }, { type: "italic" }]]
      : p.startsWith("**") && p.endsWith("**") && p.length > 4 ? [p.slice(2, -2), [{ type: "bold" }]]
      : /^\*[^*]/.test(p) && p.endsWith("*") && p.length > 2 ? [p.slice(1, -1), [{ type: "italic" }]] : [p, []];
    out.push({ type: "text", text, ...(marks.length && { marks }) });
  }
  return out;
}

/** Pure: a piece's markdown as the editor's document, lists nested by indent, a level never skipped. */
export function mdToEditor(md: string): { type: "doc"; content: (EdBlock | MdLocked)[] } {
  const out: (EdBlock | MdLocked)[] = [];
  let stack: { depth: number; list: EdList }[] = [];
  let locked = 0;
  const para = (text: string): EdBlock => { const c = inline(text); return { type: "paragraph", ...(c.length && { content: c }) }; };
  for (const p of parts(md)) {
    if (p.t !== "li") stack = [];
    if (p.t === "lock") out.push({ type: "locked", attrs: { id: locked++, kind: p.rows ? "table" : "other", rows: p.rows, text: p.rows ? "" : p.src, note: p.rows ? NOTE_TABLE : NOTE_OTHER } });
    else if (p.t === "h") { const c = inline(p.text); out.push({ type: "heading", attrs: { level: p.level as EdHead["attrs"]["level"] }, ...(c.length && { content: c }) }); }
    else if (p.t === "p") out.push(para(p.text));
    else {
      const depth = Math.min(p.depth, (stack.at(-1)?.depth ?? -1) + 1);
      const type = p.ordered ? "orderedList" : "bulletList";
      while (stack.length && (stack.at(-1)!.depth > depth || (stack.at(-1)!.depth === depth && stack.at(-1)!.list.type !== type))) stack.pop();
      let top = stack.at(-1);
      if (!top || top.depth < depth) {
        const list: EdList = { type, ...(p.ordered && p.n !== 1 && { attrs: { start: Math.min(p.n, MAX_START) } }), content: [] };
        if (top) top.list.content.at(-1)!.content.push(list); else out.push(list);
        top = { depth, list }; stack.push(top);
      }
      top.list.content.push({ type: "listItem", content: [para(p.text)] });
    }
  }
  return { type: "doc", content: out.length ? out : [{ type: "paragraph" }] };
}

/** Each locked part's own markdown, in reading order: the server's copy, never the browser's. */
export const lockedSources = (md: string) => parts(md).flatMap((p) => (p.t === "lock" ? [p.src] : []));

const runMd = (c: EdText[] = []) => c.map((t) => {
  const has = (k: EdMark["type"]) => t.marks?.some((m) => m.type === k);
  const href = t.marks?.find((m): m is Extract<EdMark, { type: "link" }> => m.type === "link")?.attrs.href;
  const lead = t.text.match(/^\s*/)![0], tail = t.text.slice(lead.length).match(/\s*$/)![0], core = t.text.trim();
  if (!core) return t.text;
  const w = has("bold") && has("italic") ? `***${core}***` : has("bold") ? `**${core}**` : has("italic") ? `*${core}*` : core;
  return `${lead}${href ? `[${w}](${href})` : w}${tail}`;
}).join("").trim();

/** Pure: the editor's document back to markdown, each locked part put back from `locked` by its place; null when a locked part is missing or moved. */
export function editorToMd(doc: EdDoc, locked: string[]): string | null {
  const blocks: string[] = [];
  let seen = 0, ok = true;
  const list = (l: EdList, depth: number): string[] => l.content.flatMap((it, n) => {
    const lines: string[] = []; const own: string[] = [];
    for (const b of it.content) {
      if (b.type === "bulletList" || b.type === "orderedList") lines.push(...list(b, depth + 1));
      else if (b.type === "paragraph" || b.type === "heading") own.push(runMd(b.content));
      else ok = false;
    }
    return [`${"  ".repeat(depth)}${l.type === "orderedList" ? `${(l.attrs?.start ?? 1) + n}.` : "-"} ${own.filter(Boolean).join(" ")}`, ...lines];
  });
  for (const b of doc.content) {
    if (b.type === "locked") { if (b.attrs.id !== seen || seen >= locked.length) ok = false; else blocks.push(locked[seen++]!); }
    else if (b.type === "heading") { const t = runMd(b.content); if (t) blocks.push(`${"#".repeat(b.attrs.level)} ${t}`); }
    else if (b.type === "paragraph") { const t = runMd(b.content); if (t) blocks.push(t); }
    else blocks.push(list(b, 0).join("\n"));
  }
  return ok && seen === locked.length ? blocks.join("\n\n") : null;
}

const plain = (s: string) => s.replace(/\[([^\]]+)\]\(([^\s)]+)\)/g, "$1 ($2)").replace(/\*\*\*([^*]+)\*\*\*/g, "**$1**").replace(/(?<![\w*])\*([^*\s](?:[^*]*[^*\s])?)\*(?![\w*])/g, "$1");
const bare = (s: string) => plain(s).replace(/\*\*([^*]+)\*\*/g, "$1");
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const grid = (rows: string[][], cols: number, max: number) => { const [header, ...rest] = rows.map((r) => r.map((c) => cut(bare(c), 200))); return header && header.length <= cols && rest.length <= max ? { header, rows: rest.map((r) => r.slice(0, header.length)) } : null; };

/** Pure: the Word file's spec from the edited text, as the model's own spec would read it. */
export function docSpecOf(title: string, md: string): DocSpec {
  const blocks: DocSpec["blocks"] = [];
  for (const p of parts(md)) {
    const prev = blocks.at(-1);
    if (p.t === "h") blocks.push({ type: "heading", level: Math.min(3, p.level) as 1 | 2 | 3, text: cut(bare(p.text), 200) });
    else if (p.t === "p") blocks.push({ type: "paragraph", text: cut(plain(p.text), 5000) });
    else if (p.t === "li") { const type = p.ordered ? "numbered" : "bullets"; const item = cut(plain(p.text), 1000); if (prev?.type === type && prev.items.length < 60) prev.items.push(item); else blocks.push({ type, items: [item] }); }
    else { const t = p.rows && grid(p.rows, 12, 200); blocks.push(t ? { type: "table", table: t } : { type: "paragraph", text: cut(p.src, 5000) }); }
  }
  return { title: cut(title, 200), blocks: (blocks.length ? blocks : [{ type: "paragraph" as const, text: title }]).filter((b) => b.type !== "paragraph" || b.text.trim()).slice(0, 500) };
}

/** Pure: the deck's spec from the edited text: a slide per heading, its lines as bullets (the rest in the notes), its first table kept. */
export function deckSpecOf(title: string, md: string, was: unknown): DeckSpec {
  const old = was as Partial<Pick<DeckSpec, "title" | "subtitle" | "accent">> | null;
  const slides: DeckSpec["slides"] = [];
  let lines: string[] = [], table: ReturnType<typeof grid> = null, head = "";
  const flush = () => {
    if (!head && !lines.length && !table) return;
    const bullets = lines.slice(0, 8).map((l) => cut(l, 300)), notes = lines.slice(8).join("\n");
    slides.push({ title: cut(head || title, 150), layout: "bullets", ...(bullets.length && { bullets }), ...(table && { table }), ...(notes && { notes: cut(notes, 3000) }) });
    lines = []; table = null; head = "";
  };
  for (const p of parts(md)) {
    if (p.t === "h") { flush(); head = bare(p.text); }
    else if (p.t === "lock") { if (p.rows && !table) table = grid(p.rows, 8, 15); }
    else if (bare(p.text).trim()) lines.push(bare(p.text).trim());
  }
  flush();
  return { title: cut(old?.title ?? title, 150), ...(old?.subtitle && { subtitle: old.subtitle }), ...(old?.accent && { accent: old.accent }), slides: (slides.length ? slides : [{ title: cut(title, 150), layout: "bullets" as const }]).slice(0, 40) };
}
