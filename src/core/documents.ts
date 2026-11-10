// Files a member attaches to one Studio message (client call 2026-11-07, 01:45: "attached documents and PDFs in main chat").
// They go to the model with that one message and nowhere else: never written to the database or storage, never served to anybody, so
// no other member can open one and there is nothing for a virus scanner to guard (design/09 §Attachments). Checked here, pure: the
// bytes must be what the name says (a PDF starts %PDF-; text is UTF-8 with no NUL bytes), within the size limits below.

export type Doc = { name: string; kind: "pdf" | "text"; /** base64 for a PDF, the text itself for a text file */ data: string; bytes: number };
export type DocsRead = { ok: true; docs: Doc[] } | { ok: false; says: string };

export const DOC_LIMITS = { files: 3, fileBytes: 4_500_000, totalBytes: 9_000_000, textChars: 150_000 } as const;
export const DOC_ACCEPT = ".pdf,.txt,.md,.csv,application/pdf,text/plain,text/markdown,text/csv";
const TEXT_EXT = /\.(txt|md|csv)$/i;
const PDF_EXT = /\.pdf$/i;
const MB = (n: number) => `${Math.round(n / 100_000) / 10} MB`;

/** A file name as it may be shown and given to the model: its last path part, printable, at most 120 characters. */
export const docName = (raw: string) => (raw.split(/[\\/]/).pop() ?? "").replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 120);

function b64Bytes(b64: string): Uint8Array | null {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(b64) || b64.length % 4 !== 0) return null;
  try { return Uint8Array.from(Buffer.from(b64, "base64")); } catch { return null; }
}

/** Reads `files` from a request body: each { name, data } with data base64. Anything else, or anything over a limit, is refused in a sentence. */
export function readDocuments(input: unknown): DocsRead {
  if (input === undefined || input === null) return { ok: true, docs: [] };
  if (!Array.isArray(input)) return { ok: false, says: "The attached files could not be read." };
  if (input.length > DOC_LIMITS.files) return { ok: false, says: `Attach at most ${DOC_LIMITS.files} files to one message.` };
  const docs: Doc[] = []; let total = 0;
  for (const f of input) {
    const name = docName(typeof f?.name === "string" ? f.name : "");
    const raw = typeof f?.data === "string" ? b64Bytes(f.data) : null;
    if (!name || !raw) return { ok: false, says: "An attached file could not be read." };
    if (raw.length === 0) return { ok: false, says: `${name} is empty.` };
    if (raw.length > DOC_LIMITS.fileBytes) return { ok: false, says: `${name} is ${MB(raw.length)}; a file can be at most ${MB(DOC_LIMITS.fileBytes)}.` };
    total += raw.length;
    if (total > DOC_LIMITS.totalBytes) return { ok: false, says: `The files come to more than ${MB(DOC_LIMITS.totalBytes)}; send fewer at once.` };
    if (PDF_EXT.test(name)) {
      if (!(raw[0] === 0x25 && raw[1] === 0x50 && raw[2] === 0x44 && raw[3] === 0x46 && raw[4] === 0x2d)) return { ok: false, says: `${name} is not a PDF, whatever its name says.` };
      docs.push({ name, kind: "pdf", data: f.data as string, bytes: raw.length });
    } else if (TEXT_EXT.test(name)) {
      if (raw.includes(0)) return { ok: false, says: `${name} is not a text file, whatever its name says.` };
      let text: string;
      try { text = new TextDecoder("utf-8", { fatal: true }).decode(raw); } catch { return { ok: false, says: `${name} is not UTF-8 text.` }; }
      if (text.length > DOC_LIMITS.textChars) return { ok: false, says: `${name} is too long to read in one message (${DOC_LIMITS.textChars.toLocaleString("en-GB")} characters at most).` };
      docs.push({ name, kind: "text", data: text.replace(/^﻿/, ""), bytes: raw.length });
    } else return { ok: false, says: `${name}: attach a PDF or a text file (.txt, .md, .csv).` };
  }
  return { ok: true, docs };
}

/** The line kept in the conversation in place of the files, so later turns know what was read and when. */
export const attachedLine = (docs: Doc[]) => (docs.length ? `\n\n(Attached to this message, read once and not kept: ${docs.map((d) => d.name).join(", ")})` : "");
