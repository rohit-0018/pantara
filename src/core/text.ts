// Small text helpers shared by queries, and the one normaliser every act's input passes through (25 I-1, I-3).
import { plainWords } from "./plain";

/** A member's search term as a literal inside an ILIKE pattern: its own %, _ and \ no longer act as wildcards. */
export const likeTerm = (s: string | null | undefined) => (s ?? "").replace(/[\\%_]/g, (c) => `\\${c}`);

// bidi embeddings/overrides/isolates and marks (U+202A–202E, U+2066–2069, U+200E/F), zero-width space/joiner (U+200B–200D), word joiner
// U+2060, BOM U+FEFF, and C0/C1 controls other than tab and newline: none carries meaning in a name or a post, and each can make text read
// other than it is ("\u202Egnp.exe" shows as "exe.png", "Harbor\u200B Mint" looks like "Harbor Mint") (25 I-3)
const INVISIBLE = /[\u202A-\u202E\u2066-\u2069\u200B\u200C\u200E\u200F\u2060\uFEFF\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g;
// a zero-width joiner stays only inside an emoji sequence (👩\u200D💻), where it is the glue; anywhere else it hides a join
const LONE_ZWJ = /(?<!\p{Extended_Pictographic}\uFE0F?)\u200D|\u200D(?!\p{Extended_Pictographic})/gu;
/** At most this many combining marks on one base character: "é" or "ệ" is fine; a stack of forty ("Zalgo") is not text. */
export const MAX_MARKS = 3;
const MARK_PILE = new RegExp(`(\\p{M}{${MAX_MARKS}})\\p{M}+`, "gu");

/** NFC, invisible and direction-changing characters dropped, combining marks capped, CRLF read as LF. Idempotent. */
export function cleanText(s: string): string {
  const out = s.normalize("NFC").replace(/\r\n?/g, "\n").replace(INVISIBLE, "").replace(LONE_ZWJ, "").replace(MARK_PILE, "$1");
  return out === s ? s : out;
}

// Greek and Cyrillic capitals that look like Latin ones, read before lower-casing (Greek Η lower-cases to η, which no longer looks like h)
const LOOKALIKE_UPPER: Record<string, string> = {
  "Α": "a", "Β": "b", "Ε": "e", "Ζ": "z", "Η": "h", "Ι": "l", "Κ": "k", "Μ": "m", "Ν": "n", "Ο": "o", "Ρ": "p", "Τ": "t", "Υ": "y", "Χ": "x",
  "А": "a", "В": "b", "Е": "e", "К": "k", "М": "m", "Н": "h", "О": "o", "Р": "p", "С": "c", "Т": "t", "Х": "x", "У": "y", "Ѕ": "s", "І": "l", "Ј": "j", "Ү": "y",
};
// Greek and Cyrillic letters that look like Latin ones (lower case, after NFKC + toLowerCase), and digits/symbols read as letters
const LOOKALIKE: Record<string, string> = {
  "α": "a", "β": "b", "ε": "e", "η": "n", "ι": "i", "κ": "k", "ν": "v", "ο": "o", "ρ": "p", "τ": "t", "υ": "u", "χ": "x", "γ": "y", "ω": "w", "μ": "u", "ς": "c", "ϲ": "c", "ϳ": "j",
  "а": "a", "в": "b", "е": "e", "ё": "e", "з": "3", "и": "u", "к": "k", "м": "m", "н": "h", "о": "o", "р": "p", "с": "c", "т": "t", "у": "y", "х": "x", "ѕ": "s", "і": "i", "ї": "i", "ј": "j", "һ": "h", "ԁ": "d", "ԛ": "q", "ԝ": "w", "ɡ": "g", "ı": "i", "ł": "l",
  "0": "o", "1": "l", "i": "l", "|": "l", "!": "l", "$": "s", "@": "a", "5": "s",
};

/** A string's look, for telling two names apart by eye (UTS #39 skeleton, cut down): NFKC, lower case, accents off, Greek/Cyrillic look-alikes
 *  and digits read as Latin letters, rn→m and vv→w, and everything that is not a letter or digit dropped. "Ηarbor Mint Labs" (Greek Eta),
 *  "Harbor\u200B Mint Labs" (zero-width space) and "harbor-mint labs" all share the skeleton of "Harbor Mint Labs". */
export function skeleton(s: string): string {
  const base = [...cleanText(s).normalize("NFKC")].map((c) => LOOKALIKE_UPPER[c] ?? c).join("").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const mapped = [...base].map((c) => LOOKALIKE[c] ?? c).join("");
  return mapped.replace(/[^\p{L}\p{N}]/gu, "").replace(/rn/g, "m").replace(/vv/g, "w");
}

/** True when the text reads as "Pantara" anywhere in it, however it is spelt or disguised ("P a n t a r a", "Pаntara" with a Cyrillic а). */
export const namesPantara = (s: string) => skeleton(s).includes("pantara");

/** User text carried in a mail: on one line, without links or bare domains (a name like "Support — verify at evil.example" must not
 *  read as our own instruction), capped, and in quotes so it reads as theirs, not Pantara's (25 I-1, I-10). */
export function quoteForMail(s: unknown, max = 80): string {
  const flat = cleanText(String(s ?? "")).replace(/[\r\n\t\u2028\u2029]+/g, " ")
    .replace(/\b(?:[a-z][a-z0-9+.-]*:\/\/|www\.)\S*/gi, "…")
    .replace(/\b(?:[a-z0-9-]+\.)+[a-z]{2,24}\b(?:\/\S*)?/gi, "…")
    .replace(/\s+/g, " ").trim();
  const cut = flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat;
  return `“${cut.replace(/[“”"]/g, "'")}”`;
}

/** Text set inside a mail's HTML: every character that could open a tag or an attribute is written as an entity. */
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** A mail subject on one line: no CR, LF, tab or line separator can start a new header, whoever wrote the text in it (25 I-10). */
export const oneLine = (s: string) => s.replace(/[\r\n\t\u2028\u2029\u0085]+/g, " ").replace(/\s{2,}/g, " ").trim();

/** A plan's objective as a name: its first sentence, clipped; the assumptions the Studio adds after it stay in the objective (7 Nov call, 05:02). */
/** A title from a written goal: its first sentence, in plain words (Checklist 35: no "the member", no notes, no ids). */
export const headline = (raw: string, max = 120) => { const s = plainWords(raw) || raw; const first = oneLine(s).match(/^(.{3,}?)(?<!\b(?:St|Dr|Mr|Mrs|Ms|Mt|No|Ltd|Co|Inc|vs|etc))[.!?](?=\s+["“A-Z])/)?.[1]; return clip(first ?? s, max); };

/** A preview of at most `max` characters, cut at a word and ended with an ellipsis when cut, never mid-word (26 V-12). */
export function clip(s: string | null | undefined, max: number): string {
  const t = oneLine(s ?? "");
  if (t.length <= max) return t;
  const cut = t.slice(0, max); const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,.;:·-]+$/, "")}…`;
}
