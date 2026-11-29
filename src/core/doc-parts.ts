// A long text file in parts (user 2026-11-29: "make the large document reading good"). Pure and shared by the browser and the server:
// the browser splits a file it is sending (and the text it pulled out of a large PDF) to say how many parts it has; the server sends the
// model a map of the parts with the opening, and files_read hands back a part, a range, or the parts that match words. So a long report
// never fills the model's context whole, and every part can still be read. Parts end at a paragraph, a heading or a page marker.

/** About how long a part is, in characters (about 1,500 tokens). */
export const PART_CHARS = 6_000;
/** A text file up to this length goes to the model whole; a longer one goes as its map and its opening. */
export const INLINE_CHARS = 48_000;
/** What one files_read hands back at most. */
export const READ_CHARS = 36_000;

export type DocPart = { n: number; from: number; to: number; title: string; page: number | null; /** the last page it reaches */ pageTo: number | null };

const HEADING = /^(#{1,6}\s+.+|\[Page \d+\]|[A-Z0-9][A-Z0-9 ,&'()/.-]{3,80})$/;
const PAGE = /\[Page (\d+)\]/g;

/** The text's parts, in order, each ending at the last paragraph break (or line break) before PART_CHARS. */
export function partsOf(text: string, size = PART_CHARS): DocPart[] {
  const out: DocPart[] = [];
  let at = 0, page: number | null = null, title = "";
  while (at < text.length) {
    let end = Math.min(text.length, at + size);
    if (end < text.length) {
      const win = text.slice(at, end);
      const para = Math.max(win.lastIndexOf("\n\n"), win.lastIndexOf("\n[Page "));
      const line = win.lastIndexOf("\n");
      const cut = para > size * 0.4 ? para : line > size * 0.4 ? line : -1;
      if (cut > 0) end = at + cut + 1;
    }
    const body = text.slice(at, end);
    const starts = /^\s*\[Page (\d+)\]/.exec(body); // a part that opens on a page marker is that page; otherwise the page it continues
    if (starts) page = Number(starts[1]);
    const head = body.split("\n").map((l) => l.trim()).find((l) => l && HEADING.test(l) && !/^\[Page/.test(l));
    if (head) title = head.replace(/^#+\s*/, "");
    const first = body.replace(/\[Page \d+\]/g, " ").replace(/\s+/g, " ").trim();
    const last = [...body.matchAll(PAGE)].at(-1);
    const from = page ?? (/\[Page (\d+)\]/.exec(body) ? Number(/\[Page (\d+)\]/.exec(body)![1]) : null);
    out.push({ n: out.length + 1, from: at, to: end, title: (title || first).slice(0, 80), page: from, pageTo: last ? Number(last[1]) : from });
    if (last) page = Number(last[1]);
    at = end;
  }
  return out;
}

/** The map the model reads in place of a long file: its size, and one line a part (merged runs under one heading), at most `lines`. */
export function mapOf(name: string, text: string, parts: DocPart[], lines = 80): string {
  const rows: string[] = [];
  for (let i = 0; i < parts.length; ) {
    let j = i;
    while (j + 1 < parts.length && parts[j + 1]!.title === parts[i]!.title) j++;
    const p = parts[i]!;
    const to = parts[j]!.pageTo;
    rows.push(`- part${i === j ? ` ${p.n}` : `s ${p.n}-${parts[j]!.n}`}${p.page ? ` (${to && to !== p.page ? `pages ${p.page}-${to}` : `page ${p.page}`})` : ""}: ${p.title}`);
    i = j + 1;
  }
  const shown = rows.length > lines ? [...rows.slice(0, lines - 1), `- … ${rows.length - lines + 1} more lines, to part ${parts.length}`] : rows;
  return `${name} is long: ${text.length.toLocaleString("en-GB")} characters in ${parts.length} parts. Its map:\n${shown.join("\n")}`;
}

/** Parts asked as "3", "3-5" or [3, 4], within the file and READ_CHARS, each marked with its number. */
export function readParts(text: string, parts: DocPart[], want: string | number | number[]): { text: string; read: number[] } {
  const nums = Array.isArray(want) ? want : typeof want === "number" ? [want] : String(want).split(",").flatMap((s) => {
    const [a, b] = s.split("-").map((x) => Number(x.trim()));
    return Number.isFinite(a) ? Array.from({ length: Math.max(1, Math.min(20, (Number.isFinite(b) ? b! : a!) - a! + 1)) }, (_, i) => a! + i) : [];
  });
  const read: number[] = []; let size = 0; const out: string[] = [];
  for (const n of [...new Set(nums)].filter((n) => n >= 1 && n <= parts.length)) {
    const p = parts[n - 1]!, body = text.slice(p.from, p.to);
    if (size && size + body.length > READ_CHARS) break;
    const pages = p.page ? ` pages="${p.pageTo && p.pageTo !== p.page ? `${p.page}-${p.pageTo}` : p.page}"` : "";
    out.push(`<part n="${n}" of="${parts.length}"${pages}>\n${body}\n</part>`); read.push(n); size += body.length;
  }
  return { text: out.join("\n"), read };
}

/** The parts that best match the words asked, best first (each word counted, rare words worth more), at most `max`. */
export function findParts(text: string, parts: DocPart[], query: string, max = 4): number[] {
  const words = [...new Set(query.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'-]{1,}/gu) ?? [])].filter((w) => w.length > 2 || /\d/.test(w));
  if (!words.length) return [];
  const lower = parts.map((p) => text.slice(p.from, p.to).toLowerCase());
  const df = words.map((w) => lower.filter((b) => b.includes(w)).length);
  const scored = lower.map((b, i) => ({ n: i + 1, s: words.reduce((t, w, k) => { const c = b.split(w).length - 1; return t + (c ? (1 + Math.log(c)) * Math.log(1 + parts.length / (df[k]! || 1)) : 0); }, 0) }));
  return scored.filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, max).map((x) => x.n).sort((a, b) => a - b);
}

/** What a long file sends with its message: the opening parts up to INLINE_CHARS, and the map with how to read the rest. */
export function opening(name: string, text: string): { head: string; note: string; parts: number } | null {
  if (text.length <= INLINE_CHARS) return null;
  const parts = partsOf(text);
  let last = 0;
  while (last < parts.length && parts[last]!.to <= INLINE_CHARS) last++;
  last = Math.max(1, last);
  const head = text.slice(0, parts[last - 1]!.to);
  const note = `${mapOf(name, text, parts)}\nParts 1-${last} are above. Read any other part with files_read (name "${name.replace(/"/g, "'")}", part "7" or "7-9"), or find where something is with files_read (find "the words"). Read what the question needs before answering, and say which page you read it on: the page is the nearest "[Page n]" above the words.`;
  return { head, note, parts: parts.length };
}
