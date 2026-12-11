// Files: who may read one, and how one is taken in (type sniffed, size ceiling, hashed, key never reveals the owner) (SPEC §A company record · U1; design/07 §Files).
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { join } from "node:path";
import { sql } from "kysely";
import { db, type Tx } from "./db/client";
import { uuidv7 } from "./ids";
import { storage } from "./ports/storage";
import { Refused } from "./errors";
import type { Actor } from "./session";
import { env } from "./env";
import { log } from "./log";
import { sealBytes, openBytes } from "./secret";
import { scanUpload } from "./scan";

/** How long a built export can be downloaded (said in Settings, the notice and the mail). */
export const EXPORT_DAYS = 7;
export const exportLive = (builtAt: Date | string) => Date.now() - new Date(builtAt).getTime() < EXPORT_DAYS * 86_400_000;

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
const SNIFF: [string, (b: Buffer) => boolean][] = [
  ["application/pdf", (b) => b.subarray(0, 4).toString("latin1") === "%PDF"],
  ["image/png", (b) => b[0] === 0x89 && b.subarray(1, 4).toString("latin1") === "PNG"],
  ["image/jpeg", (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ["image/webp", (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP"],
];

export function sniffMime(body: Buffer): string | null {
  for (const [mime, test] of SNIFF) if (body.length > 12 && test(body)) return mime;
  return null;
}

/** The widest and tallest image taken, in pixels; a 30000 × 30000 PNG of 109 KB is a decompression bomb, not a photo (25 I-5). */
export const MAX_IMAGE_SIDE = 8000;

type SharpImage = { metadata(): Promise<{ width?: number; height?: number }>; autoOrient(): SharpImage; png(o?: object): SharpImage; jpeg(o?: object): SharpImage; webp(o?: object): SharpImage; toBuffer(): Promise<Buffer> };
type SharpFn = ((input: Buffer, opts?: { limitInputPixels?: number; failOn?: "none" | "truncated" | "error" | "warning"; animated?: boolean }) => SharpImage) & { concurrency?: (n: number) => number };
let sharpFn: SharpFn | null | undefined;
let strictOverride: boolean | undefined;
/** sharp ships with Next (an optional dependency it installs for image optimisation), not at the top of node_modules: found from the app's
 *  own root, else from Next's. Missing (an install without it), it is said in the log once; outside production images are then checked by
 *  their structure and kept as sent, and production refuses them (28 K-9). Found, libvips gets one thread per image (28 K-2). */
export function loadSharp(): SharpFn | null {
  if (sharpFn !== undefined) return sharpFn;
  const roots = [join(process.cwd(), "package.json"), join(process.cwd(), "node_modules", "next", "package.json")];
  sharpFn = null;
  for (const root of roots) { try { sharpFn = createRequire(root)("sharp") as SharpFn; break; } catch { /* next root */ } }
  if (sharpFn) sharpFn.concurrency?.(1);
  else log.warn({ production: imagesNeedSharp() }, imagesNeedSharp() ? "sharp is not installed: image uploads are refused until it is (28 K-9)" : "sharp is not installed: images are kept as sent, metadata and all (28 K-9)");
  return sharpFn;
}
/** `strict`: act as production does without sharp (refuse images), for a test. */
export function setSharpForTests(f: SharpFn | null | undefined, strict?: boolean) { sharpFn = f; strictOverride = strict; }
const imagesNeedSharp = () => strictOverride ?? env().APP_ENV === "production";

/** At most this many images are decoded at once in this process: each takes up to a couple of seconds of libvips time, and a loop of
 *  large uploads must not take every core (28 K-2). The rest wait their turn, outside any DB transaction. */
export const IMAGE_JOBS = 2;
let running = 0;
const waiting: (() => void)[] = [];
async function oneOfFew<T>(work: () => Promise<T>): Promise<T> {
  if (running >= IMAGE_JOBS) await new Promise<void>((go) => waiting.push(go));
  running++;
  try { return await work(); } finally { running--; waiting.shift()?.(); }
}

const UNREADABLE = "That image could not be read: the file is damaged, or it is something else with an image's first bytes. Export it again as PNG, JPEG or WebP.";
const tooBig = (w: number, h: number) => new Refused(`Images are capped at ${MAX_IMAGE_SIDE} × ${MAX_IMAGE_SIDE} pixels; this one is ${w} × ${h}. Make it smaller and try again.`, "file-too-big");

/** An image's width and height read from its header, after checking the file is built as its type says (PNG chunks end at IEND, a JPEG
 *  reaches a frame header, a WebP's RIFF length is its own). The check used when sharp is not installed: no decode, no stripping. */
export function imageSize(b: Buffer, mime: string): { width: number; height: number } | null {
  try {
    if (mime === "image/png") {
      if (b.subarray(12, 16).toString("latin1") !== "IHDR") return null;
      let at = 8, ended = false;
      while (at + 12 <= b.length) { const len = b.readUInt32BE(at); const type = b.subarray(at + 4, at + 8).toString("latin1"); if (!/^[A-Za-z]{4}$/.test(type)) return null; at += 12 + len; if (type === "IEND") { ended = true; break; } }
      return ended && at <= b.length ? { width: b.readUInt32BE(16), height: b.readUInt32BE(20) } : null;
    }
    if (mime === "image/jpeg") {
      let at = 2;
      while (at + 9 < b.length) {
        if (b[at] !== 0xff) return null;
        const marker = b[at + 1]!;
        if (marker === 0xff) { at++; continue; }
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: b.readUInt16BE(at + 5), width: b.readUInt16BE(at + 7) };
        at += 2 + b.readUInt16BE(at + 2);
      }
      return null;
    }
    if (mime === "image/webp") {
      if (b.readUInt32LE(4) + 8 > b.length + 1 || b.length < 30) return null;
      const chunk = b.subarray(12, 16).toString("latin1");
      if (chunk === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
      if (chunk === "VP8L") { const v = b.readUInt32LE(21); return { width: (v & 0x3fff) + 1, height: ((v >> 14) & 0x3fff) + 1 }; }
      if (chunk === "VP8X") return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
      return null;
    }
  } catch { return null; }
  return null;
}

/** An image taken in is decoded and written afresh: what is stored is pixels, never the bytes sent. That drops every byte after the image
 *  (a PNG with HTML glued on), all metadata (EXIF GPS, camera serials) once the orientation is applied, and anything over the size cap (25 I-5). */
export async function reencodeImage(body: Buffer, mime: string): Promise<Buffer> {
  const sharp = loadSharp();
  if (!sharp && imagesNeedSharp()) throw new Refused("Images cannot be taken right now: the part of Pantara that cleans them is missing on this server. Support has been told in the log; try again later, or send a PDF.", "images-off");
  if (!sharp) {
    const size = imageSize(body, mime);
    if (!size || !size.width || !size.height) throw new Refused(UNREADABLE, "file-type");
    if (size.width > MAX_IMAGE_SIDE || size.height > MAX_IMAGE_SIDE) throw tooBig(size.width, size.height);
    return body;
  }
  const open = () => sharp(body, { limitInputPixels: MAX_IMAGE_SIDE * MAX_IMAGE_SIDE, failOn: "error" });
  const meta = await open().metadata().catch(() => null); // the header only: cheap, so not queued
  if (!meta?.width || !meta.height) throw new Refused(UNREADABLE, "file-type");
  if (meta.width > MAX_IMAGE_SIDE || meta.height > MAX_IMAGE_SIDE) throw tooBig(meta.width, meta.height);
  return oneOfFew(() => {
    const img = open().autoOrient(); // sharp writes no metadata unless asked
    const out = mime === "image/png" ? img.png({ compressionLevel: 9 }) : mime === "image/jpeg" ? img.jpeg({ quality: 88, mozjpeg: true }) : img.webp({ quality: 88 });
    return out.toBuffer().catch(() => { throw new Refused(UNREADABLE, "file-type"); });
  });
}

/** A file checked and, if an image, re-encoded, before any transaction opens (28 K-2): decoding a large image took 1.7 s inside the act's
 *  transaction, so ten at once held every pooled connection. An act calls this from its `prepare` step; takeFile then stores it as it is. */
const prepared = new WeakMap<Buffer, { mime: string; scan: "clean" | "unscanned" }>();
export async function prepareFile<B extends Buffer>(body: B, allow?: string[]): Promise<B> {
  const mime = checkFile(body, allow);
  const scan = await scanUpload(body);
  const out = (mime.startsWith("image/") ? await reencodeImage(body, mime) : body) as B;
  prepared.set(out, { mime, scan });
  return out;
}

/** UTF-8 with no NUL byte: a text file only where a caller lists text/plain (a project's documents), never by default. */
function isText(body: Buffer): boolean {
  if (body.includes(0)) return false;
  try { new TextDecoder("utf-8", { fatal: true }).decode(body); return true; } catch { return false; }
}

function checkFile(body: Buffer, allow?: string[]): string {
  if (!body.length) throw new Refused("The file is empty.", "file-empty");
  if (body.length > MAX_FILE_BYTES) throw new Refused(`Files are capped at ${MAX_FILE_BYTES / 1024 / 1024} MB.`, "file-too-big");
  const mime = sniffMime(body) ?? (allow?.includes("text/plain") && isText(body) ? "text/plain" : null);
  if (!mime || (allow && !allow.includes(mime))) throw new Refused(`Only ${(allow ?? SNIFF.map(([m]) => m)).map((m) => m.split("/")[1]).join(", ")} files are taken, judged by their bytes, not their name.`, "file-type");
  return mime;
}

/** Take a file in: refuse by size or type, hash it, store it under a random key, write the row. An image is stored re-encoded: by
 *  prepareFile before the transaction (28 K-2), or here for a caller that did not prepare it. */
export async function takeFile(tx: Tx, body: Buffer, opts: { kind: string; ownerCompanyId?: string | null; ownerPersonId?: string | null; allow?: string[]; /** stored sealed at rest (0048) */ seal?: boolean }): Promise<{ id: string; mime: string; bytes: number }> {
  const ready = prepared.get(body);
  let mime = ready?.mime;
  let scan = ready?.scan;
  if (mime && opts.allow && !opts.allow.includes(mime)) mime = undefined; // prepared for a wider list: judged again
  if (!mime) { mime = checkFile(body, opts.allow); scan ??= await scanUpload(body); if (mime.startsWith("image/")) body = await reencodeImage(body, mime); }
  const id = uuidv7();
  const key = `${new Date().toISOString().slice(0, 7)}/${uuidv7()}`;
  await storage().put(key, opts.seal ? sealBytes(body) : body, mime); // the row keeps the plain file's size and hash
  await tx.insertInto("files").values({ id, owner_company_id: opts.ownerCompanyId ?? null, owner_person_id: opts.ownerPersonId ?? null, kind: opts.kind, mime, bytes: body.length, sha256: createHash("sha256").update(body).digest("hex"), storage_key: key, scan_result: scan ?? "unscanned", scanned_at: scan === "clean" ? new Date() : null, sealed: !!opts.seal }).execute();
  return { id, mime, bytes: body.length };
}

/** What a file the Studio's sandbox wrote is served as, by its extension; anything else is plain bytes. Never shown inline but a PNG or JPEG
 *  whose bytes say so (design/31 rule 4). */
export const OUTPUT_MIME: Record<string, string> = {
  csv: "text/csv", txt: "text/plain", md: "text/markdown", json: "application/json", pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", html: "text/plain", svg: "text/plain", zip: "application/zip",
};
/** A program's file name, safe for a header and the files.name check: no path, no quotes, at most 120 characters. */
export const outputName = (name: string) => (name.split(/[\\/]/).pop() ?? "").replace(/["\r\n\\]/g, "").replace(/[^\p{L}\p{N}._ ()-]/gu, "_").slice(-120) || "file";

/** Keep a file the Studio made for a person (a chart, a spreadsheet its code wrote): kind studio_output, sealed at rest, served to that
 *  person only (fileForViewer). The mime is ours, from the name; a picture is believed only when its bytes are a PNG or JPEG. */
export async function keepOutput(tx: Tx, body: Buffer, o: { name: string; personId: string; companyId: string }): Promise<{ id: string; name: string; mime: string; bytes: number; image: boolean }> {
  if (!body.length || body.length > MAX_FILE_BYTES) throw new Refused(`Files are capped at ${MAX_FILE_BYTES / 1024 / 1024} MB.`, "file-too-big");
  const name = outputName(o.name);
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  const sniffed = sniffMime(body);
  const image = sniffed === "image/png" || sniffed === "image/jpeg";
  const mime = image ? sniffed! : OUTPUT_MIME[ext]?.startsWith("image/") ? "application/octet-stream" : OUTPUT_MIME[ext] ?? "application/octet-stream";
  const id = uuidv7();
  const key = `${new Date().toISOString().slice(0, 7)}/${uuidv7()}`;
  await storage().put(key, sealBytes(body), mime);
  await tx.insertInto("files").values({ id, owner_company_id: o.companyId, owner_person_id: o.personId, kind: "studio_output", name, mime, bytes: body.length, sha256: createHash("sha256").update(body).digest("hex"), storage_key: key, scan_result: "unscanned", scanned_at: null, sealed: true }).execute();
  return { id, name, mime, bytes: body.length, image };
}

/** How a served file may be kept by the browser that asked (25 F-18). A file's bytes never change under its id, so:
 *  "shared"  a logo or photo anybody may see: kept an hour, then asked about again (private: never in a shared cache). Not a day and not
 *            "immutable": the bytes never change, but who may see them does, and a logo made members-only stops within the hour (28 K-8);
 *  "gated"   a logo or photo only some may see: kept, but asked about every time, so a hidden one stops at once (the ETag spares the bytes);
 *  "none"    a document or a message's file: never kept. */
export async function fileCachePolicy(file: { kind: string; owner_company_id: string | null }): Promise<"shared" | "gated" | "none"> {
  if (file.kind !== "logo" && file.kind !== "photo") return "none";
  if (!file.owner_company_id) return "shared";
  const { visibilityOf, visible } = await import("./visibility");
  return visible("public", file.kind as "logo" | "photo", await visibilityOf(db(), file.owner_company_id)) ? "shared" : "gated";
}

/** The cache headers for a file the viewer was just allowed, and whether the browser's copy (If-None-Match) is still good: only a
 *  kept kind answers 304, and only after the viewer passed fileForViewer, so a file hidden since is refused, never "not modified". */
/** How long a browser keeps a public logo or photo before asking again, in seconds (28 K-8). */
export const SHARED_MAX_AGE = 3600;
export function fileCaching(policy: "shared" | "gated" | "none", fileId: string, ifNoneMatch: string | null) {
  const etag = `"${fileId}"`; // a file's bytes never change under its id
  const cacheControl = policy === "shared" ? `private, max-age=${SHARED_MAX_AGE}, must-revalidate` : policy === "gated" ? "private, no-cache" : "private, no-store";
  const notModified = policy !== "none" && !!ifNoneMatch && ifNoneMatch.split(",").some((t) => t.trim().replace(/^W\//, "") === etag);
  return { notModified, headers: { "cache-control": cacheControl, ...(policy !== "none" ? { etag } : {}) } as Record<string, string> };
}

export async function fileForViewer(id: string, actor: Actor | null) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const file = await db().selectFrom("files").selectAll().where("id", "=", id).executeTakeFirst();
  if (!file) return null;
  // a check's document: the person who attached it and Pantara's reviewers, nobody else on the company (0048)
  if (file.kind === "check_document") return actor && (actor.operator || file.owner_person_id === actor.personId) ? file : null;
  // what the Studio made in a person's conversation: theirs, acting for the company it was made for, as the thread is (design/31 rule 4)
  if (file.kind === "studio_upload") return null; // a file kept with a conversation is read by the Studio only, never served (design/31 G4)
  if (file.kind === "studio_output") return actor && file.owner_person_id === actor.personId && file.owner_company_id === actor.companyId ? file : null;
  // a person's export: theirs alone, not their company's or Pantara staff's, and only for the days it was promised (client call item 20)
  if (file.kind === "export") return actor && file.owner_person_id === actor.personId && exportLive(file.created_at) ? file : null;
  const mine = !!actor && (file.owner_person_id === actor.personId || (file.owner_company_id !== null && file.owner_company_id === actor.companyId));
  const isImage = file.kind === "logo" || file.kind === "photo";
  const isDocument = file.kind === "document";
  if (mine || actor?.operator) return file;
  if (isImage && !file.owner_company_id) return file;
  if (file.kind === "attachment" && actor?.companyId) {
    // a message's file belongs to the room: anyone still in that room may read it
    const inRoom = await db().selectFrom("messages as m").innerJoin("conversation_members as cm", "cm.conversation_id", "m.conversation_id")
      .select("m.id").where("m.file_id", "=", file.id).where("cm.company_id", "=", actor.companyId).where("cm.left_at", "is", null).where("m.state", "<>", "held")
      .where(sql<boolean>`(cm.joined_at is null or m.created_at >= cm.joined_at)`).executeTakeFirst(); // not a file shared before a hand-on brought it in (24 E-4)
    return inRoom ? file : null;
  }
  if (file.kind === "raise_document" && actor?.companyId) {
    // a raise's document (0116): read by checked investors whose plan reads that raise, as the raise itself is (Capital Tab)
    const { trustOf, raiseInPlanSql } = await import("./trust");
    if (!(await trustOf(db(), actor.personId, actor.companyId)).investorPassed) return null;
    const ok = await db().selectFrom("raise_documents as d").innerJoin("jobs as j", "j.id", "d.job_id").select("d.id").where("d.file_id", "=", file.id)
      .where(raiseInPlanSql(actor.companyId, sql.ref("j.price"))).executeTakeFirst();
    return ok ? file : null;
  }
  if (file.kind === "job_delivery" && actor?.companyId) { // what came with a delivery (0133): the job's two sides
    const side = await db().selectFrom("job_deliveries as d").innerJoin("jobs as j", "j.id", "d.job_id").select("d.id").where("d.file_id", "=", file.id)
      .where((eb) => eb.or([eb("j.company_id", "=", actor.companyId!), eb("j.holder_company_id", "=", actor.companyId!)])).executeTakeFirst();
    return side ? file : null;
  }
  if ((isDocument || isImage) && file.owner_company_id) {
    // a document, logo or photo follows its record's visibility (default public), decided by the resolver: a logo hidden from strangers
    // is not served at its /f/ address either, even from a link copied earlier (P1-4)
    const { viewerKindFor, visibilityOf, visible } = await import("./visibility");
    const kind = await viewerKindFor(db(), actor, file.owner_company_id);
    return visible(kind, isDocument ? "documents" : (file.kind as "logo" | "photo"), await visibilityOf(db(), file.owner_company_id)) ? file : null;
  }
  return null;
}

/** A stored file's bytes as they were taken in: a sealed one is opened here, the only place a file is read back. */
export async function readStored(file: { storage_key: string; sealed: boolean }): Promise<Buffer> {
  const raw = await storage().get(file.storage_key);
  return file.sealed ? openBytes(raw) : raw;
}
