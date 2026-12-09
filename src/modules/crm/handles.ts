// How a contact's handles are written down, found and read in (design/42 C1, C2, C5, C6): one value per channel in one shape, so the same
// person imported from LinkedIn, a phone and a pasted note meets themselves; what a note mentions; and how a reply opens each channel.
import type { Channel, EventChannel } from "./schema";

const SLUG = /^[a-z0-9_.-]{1,60}$/;

/** A handle in its one stored shape, or null when it cannot be one on that channel, or is longer than a stored handle may be (200). */
export function normalise(channel: Channel, raw: string): string | null {
  const v = raw.trim();
  if (!v || v.length > 2000) return null;
  const s = shape(channel, v);
  return s && s.length <= 200 ? s : null; // crm_handles.value: length 1 to 200; one long cell never fails a whole import
}
function shape(channel: Channel, v: string): string | null {
  switch (channel) {
    case "email": { const e = v.replace(/^mailto:/i, "").toLowerCase(); return /^[^@\s,;<>]+@[^@\s,;<>]+\.[a-z]{2,}$/.test(e) ? e : null; }
    case "phone": case "whatsapp": {
      const w = v.replace(/^https?:\/\/(wa\.me|api\.whatsapp\.com\/send\?phone=)\/?/i, "");
      const d = w.replace(/[^\d]/g, "");
      return d.length >= 7 && d.length <= 15 ? d : null;
    }
    case "linkedin": {
      const m = /linkedin\.com\/(?:in|company)\/([^/?#\s]+)/i.exec(v);
      let s: string; try { s = decodeURIComponent((m ? m[1]! : v).replace(/^@/, "")).toLowerCase(); } catch { return null; } // a bad %-escape is no handle
      return SLUG.test(s) ? s : null;
    }
    case "x": case "telegram": case "instagram": {
      const host = { x: /(?:x|twitter)\.com\//i, telegram: /(?:t\.me|telegram\.me)\//i, instagram: /instagram\.com\//i }[channel];
      const after = host.test(v) ? v.split(host)[1]!.split(/[/?#\s]/)[0]! : v;
      const s = after.replace(/^@/, "").toLowerCase();
      return /^[a-z0-9_.]{1,40}$/.test(s) ? s : null;
    }
    case "substack": {
      const m = /([a-z0-9-]+)\.substack\.com/i.exec(v);
      const s = (m ? m[1]! : v.replace(/^@/, "")).toLowerCase();
      return /^[a-z0-9-]{1,60}$/.test(s) ? s : null;
    }
    case "web": {
      const d = v.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#\s]/)[0]!;
      return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) ? d : null;
    }
    case "granola": { const s = v.toLowerCase(); return s.length <= 200 ? s : null; }
  }
}

export type Found = { channel: Channel; value: string };

/** Every handle a note mentions: emails, phone numbers, profile links, and an @handle on a line that names its channel. */
export function handlesIn(text: string): Found[] {
  const out: Found[] = [];
  const add = (channel: Channel, raw: string) => { const value = normalise(channel, raw); if (value && !out.some((f) => f.channel === channel && f.value === value)) out.push({ channel, value }); };
  for (const m of text.matchAll(/[^\s@<>(),;:"']+@[^\s@<>(),;:"']+\.[a-z]{2,}/gi)) add("email", m[0]);
  for (const m of text.matchAll(/https?:\/\/[^\s<>()"']+/gi)) {
    const u = m[0].replace(/[.,;:!?]+$/, "");
    if (/linkedin\.com\/(in|company)\//i.test(u)) add("linkedin", u);
    else if (/(\/\/|\.)(x|twitter)\.com\//i.test(u)) add("x", u);
    else if (/(t|telegram)\.me\//i.test(u)) add("telegram", u);
    else if (/instagram\.com\//i.test(u)) add("instagram", u);
    else if (/\.substack\.com/i.test(u)) add("substack", u);
    else if (/wa\.me\//i.test(u)) add("whatsapp", u);
  }
  for (const line of text.split(/\n/)) {
    const ch: Channel | null = /telegram|\btg\b/i.test(line) ? "telegram" : /instagram|\binsta\b|\big\b/i.test(line) ? "instagram" : /twitter|\bx\b/i.test(line) ? "x" : null;
    if (ch) for (const m of line.matchAll(/(?:^|[\s(])@([a-z0-9_.]{2,40})\b/gi)) add(ch, m[1]!);
    const wa = /whats\s?app/i.test(line);
    for (const m of line.matchAll(/(?:^|[\s(:])(\+?\d[\d\s().-]{6,18}\d)/g)) {
      const digits = m[1]!.replace(/[^\d]/g, "");
      if (digits.length >= 8 && digits.length <= 15 && (m[1]!.startsWith("+") || /phone|mobile|tel|cell|whats/i.test(line))) add(wa ? "whatsapp" : "phone", m[1]!);
    }
  }
  return out;
}

export type ImportRow = { name: string; headline?: string; org?: string; handles: Found[] };

/** One CSV line set into rows of cells (quotes, doubled quotes and newlines inside quotes). */
export function csvRows(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

// a header's words to the column it is: LinkedIn's Connections.csv, Google's and Outlook's exports, and plain sheets
const COLS: [RegExp, string][] = [
  [/^first ?name$|^given ?name$/i, "first"], [/^last ?name$|^family ?name$|^surname$/i, "last"], [/^(full ?)?name$|^display ?name$/i, "name"],
  [/e-?mail/i, "email"], [/whats ?app/i, "whatsapp"], [/^(position|job ?title|title|role|organi[sz]ation( 1)? - title|headline)$/i, "headline"],
  [/phone|mobile|^tel/i, "phone"], [/^(company|organi[sz]ation)( 1)?( - )?( ?name)?$|^company$|^org/i, "org"],
[/linkedin|^url$|profile url/i, "linkedin"],
  [/twitter|^x( handle)?$/i, "x"], [/telegram/i, "telegram"], [/instagram/i, "instagram"], [/substack/i, "substack"], [/website|web ?page|^site$/i, "web"],
];

function fromVcards(text: string): ImportRow[] {
  const out: ImportRow[] = [];
  for (const card of text.split(/BEGIN:VCARD/i).slice(1)) {
    const lines = card.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
    const get = (key: string) => lines.filter((l) => new RegExp(`^(item\\d+\\.)?${key}[;:]`, "i").test(l)).map((l) => l.slice(l.indexOf(":") + 1).trim()).filter(Boolean);
    const n = get("N")[0]?.split(";");
    const name = get("FN")[0] || (n ? [n[1], n[0]].filter(Boolean).join(" ") : "");
    const handles: Found[] = [];
    const add = (channel: Channel, raw: string) => { const value = normalise(channel, raw); if (value && !handles.some((h) => h.channel === channel && h.value === value)) handles.push({ channel, value }); };
    get("EMAIL").forEach((e) => add("email", e));
    get("TEL").forEach((t) => add("phone", t));
    [...get("URL"), ...get("X-SOCIALPROFILE")].forEach((u) => handlesIn(u).forEach((h) => add(h.channel, h.value)));
    if (!name && !handles.length) continue;
    out.push({ name: (name || handles[0]!.value).slice(0, 120), org: get("ORG")[0]?.split(";")[0]?.slice(0, 120) || undefined, headline: get("TITLE")[0]?.slice(0, 200) || undefined, handles });
  }
  return out;
}

function fromCsv(rows: string[][]): ImportRow[] {
  // LinkedIn's export opens with a few lines of notes before its header: the header is the first row that names a first name or a name
  const at = rows.findIndex((r) => r.some((c) => /^(first ?name|name|full ?name|given ?name|display ?name)$/i.test(c.trim())));
  if (at < 0) return [];
  const head = rows[at]!.map((h) => COLS.find(([re]) => re.test(h.trim()))?.[1] ?? null);
  const out: ImportRow[] = [];
  for (const r of rows.slice(at + 1)) {
    const cell = (k: string) => head.map((h, i) => (h === k ? (r[i] ?? "").trim() : "")).filter(Boolean);
    const name = (cell("name")[0] || [cell("first")[0], cell("last")[0]].filter(Boolean).join(" ")).trim();
    const handles: Found[] = [];
    for (const ch of ["email", "phone", "whatsapp", "linkedin", "x", "telegram", "instagram", "substack", "web"] as const)
      for (const raw of cell(ch).flatMap((c) => c.split(/\s*:::\s*|\s*;\s*/))) { const value = normalise(ch, raw); if (value && !handles.some((h) => h.channel === ch && h.value === value)) handles.push({ channel: ch, value }); }
    if (!name && !handles.length) continue;
    out.push({ name: (name || handles[0]!.value).slice(0, 120), org: cell("org")[0]?.slice(0, 120) || undefined, headline: cell("headline")[0]?.slice(0, 200) || undefined, handles });
  }
  return out;
}

/** A pasted list, one person a line: "Ada Lovelace <ada@x.com>", "Ada Lovelace, ada@x.com, +44 7700 900123", or a bare email. */
function fromLines(text: string): ImportRow[] {
  const out: ImportRow[] = [];
  for (const line of text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const handles = handlesIn(line.replace(/(^|[\s,;<(])(\+?\d[\d\s().-]{6,18}\d)/g, "$1phone $2"));
    const name = line.replace(/<[^>]*>|\S+@\S+|https?:\/\/\S+|\+?\d[\d\s().-]{6,18}\d|\bphone\b:?/gi, "").replace(/[,;|]+/g, " ").replace(/\s+/g, " ").trim();
    if (!name && !handles.length) continue;
    out.push({ name: (name || handles[0]!.value).slice(0, 120), handles });
  }
  return out;
}

/** What an import holds: vCards, a CSV export with a header, or a pasted list. At most 2,000 people at once. */
export function parseImport(text: string): { rows: ImportRow[]; format: "vcard" | "csv" | "list" } {
  if (/BEGIN:VCARD/i.test(text)) return { rows: fromVcards(text).slice(0, 2000), format: "vcard" };
  const rows = csvRows(text);
  if (rows.length > 1 && rows.some((r) => r.length > 1)) { const csv = fromCsv(rows); if (csv.length) return { rows: csv.slice(0, 2000), format: "csv" }; }
  return { rows: fromLines(text).slice(0, 2000), format: "list" };
}

/** Where a reply on a channel goes: the channel opened with the words already in it, or, where a link cannot carry words (LinkedIn,
 *  Instagram, an X DM), the person's page, the words copied first. Null when the contact has no handle there. */
export function replyLink(channel: EventChannel, value: string | null, body: string): { href: string; carries: boolean } | null {
  const t = encodeURIComponent(body);
  if (!value) return null;
  switch (channel) {
    case "email": return { href: `mailto:${value}?body=${t}`, carries: true };
    case "whatsapp": case "phone": return { href: `https://wa.me/${value}?text=${t}`, carries: true };
    case "telegram": return { href: `https://t.me/${value}?text=${t}`, carries: true };
    case "x": return { href: `https://x.com/${value}`, carries: false };
    case "linkedin": return { href: `https://www.linkedin.com/in/${value}`, carries: false };
    case "instagram": return { href: `https://ig.me/m/${value}`, carries: false };
    case "substack": return { href: `https://${value}.substack.com`, carries: false };
    default: return null;
  }
}

/** A handle's page on its channel, for its chip on the contact. */
export function handleHref(channel: Channel, value: string): string | null {
  switch (channel) {
    case "email": return `mailto:${value}`;
    case "phone": return `tel:+${value}`;
    case "whatsapp": return `https://wa.me/${value}`;
    case "telegram": return `https://t.me/${value}`;
    case "x": return `https://x.com/${value}`;
    case "linkedin": return `https://www.linkedin.com/in/${value}`;
    case "instagram": return `https://instagram.com/${value}`;
    case "substack": return `https://${value}.substack.com`;
    case "web": return `https://${value}`;
    default: return null;
  }
}

/** How a handle is written on its chip. */
export const showHandle = (channel: Channel, value: string) => (["x", "telegram", "instagram"].includes(channel) ? `@${value}` : channel === "phone" || channel === "whatsapp" ? `+${value}` : value);
