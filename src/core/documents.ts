// Files a member attaches to one Studio message (client call 2026-11-07, 01:45: "attached documents and PDFs in main chat").
// They go to the model with that message and are kept, sealed, with the conversation (design/31 G4, core/agent/thread-files), never served
// to anybody, so no other member can open one and there is nothing for a virus scanner to guard (design/09 §Attachments). Checked here, pure: the
// bytes must be what the name says (a PDF starts %PDF-; text is UTF-8 with no NUL bytes; an image starts with its format's signature),
// within the size limits below.

import { opening } from "./doc-parts";

export type ImageType = "image/png" | "image/jpeg" | "image/webp" | "image/gif";
export type Doc = { name: string; kind: "pdf" | "text" | "image"; /** base64 for a PDF or an image, the text itself for a text file */ data: string; bytes: number; /** an image's type, read from its bytes */ media?: ImageType };
export type DocsRead = { ok: true; docs: Doc[] } | { ok: false; says: string };

// an image's base64 must stay under the API's 5 MB (5,242,880) a picture (Studio as Claude, 2026-11-26)
// a long text file is read in parts (core/doc-parts): 2,000,000 characters is about a 600-page book (user 2026-11-29)
export const DOC_LIMITS = { files: 3, fileBytes: 4_500_000, imageBytes: 3_750_000, totalBytes: 9_000_000, textChars: 2_000_000 } as const;
export const DOC_ACCEPT = ".pdf,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,.gif,application/pdf,text/plain,text/markdown,text/csv,image/png,image/jpeg,image/webp,image/gif";
export const DOC_KINDS = "a PDF, an image (PNG, JPEG, WebP, GIF) or a text file (.txt, .md, .csv)";
export const IMAGE_EXT = /\.(png|jpe?g|webp|gif)$/i;
const TEXT_EXT = /\.(txt|md|csv)$/i;
const PDF_EXT = /\.pdf$/i;
const at = (raw: Uint8Array, i: number, sig: number[]) => sig.every((b, j) => raw[i + j] === b);
/** The image format the bytes are, whatever the name says. */
export function imageType(raw: Uint8Array): ImageType | null {
  if (at(raw, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (at(raw, 0, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (at(raw, 0, [0x52, 0x49, 0x46, 0x46]) && at(raw, 8, [0x57, 0x45, 0x42, 0x50])) return "image/webp";
  if (at(raw, 0, [0x47, 0x49, 0x46, 0x38])) return "image/gif";
  return null;
}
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
    } else if (IMAGE_EXT.test(name)) {
      const media = imageType(raw);
      if (!media) return { ok: false, says: `${name} is not a PNG, JPEG, WebP or GIF image, whatever its name says.` };
      if (raw.length > DOC_LIMITS.imageBytes) return { ok: false, says: `${name} is ${MB(raw.length)}; an image can be at most ${MB(DOC_LIMITS.imageBytes)}.` };
      docs.push({ name, kind: "image", data: f.data as string, bytes: raw.length, media });
    } else return { ok: false, says: `${name}: attach ${DOC_KINDS}.` };
  }
  return { ok: true, docs };
}

/** The line kept in the conversation in place of the files, so later turns know what was read and when. */
/** Files as the model's content blocks: an image as an image, a PDF or a text file as a document (Anthropic Messages). */
export const docContent = (docs: Doc[]) => docs.flatMap((d): Record<string, unknown>[] => {
  if (d.kind === "image") return [{ type: "image", source: { type: "base64", media_type: d.media, data: d.data } }];
  if (d.kind === "pdf") return [{ type: "document", title: d.name, source: { type: "base64", media_type: "application/pdf", data: d.data } }];
  const long = opening(d.name, d.data); // a long text goes as its opening and its map; the rest is read in parts (files_read)
  if (!long) return [{ type: "document", title: d.name, source: { type: "text", media_type: "text/plain", data: d.data } }];
  return [{ type: "document", title: `${d.name} (opening)`, source: { type: "text", media_type: "text/plain", data: long.head } }, { type: "text", text: long.note }];
});
export const attachedLine = (docs: Doc[]) => (docs.length ? `\n\n(Attached to this message: ${docs.map((d) => d.name).join(", ")})` : ""); // kept with the conversation since design/31 G4
