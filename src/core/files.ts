// Files: who may read one, and how one is taken in (type sniffed, size ceiling, hashed, key never reveals the owner) (SPEC §A company record · U1; design/07 §Files).
import { createHash } from "node:crypto";
import { sql } from "kysely";
import { db, type Tx } from "./db/client";
import { uuidv7 } from "./ids";
import { storage } from "./ports/storage";
import { Refused } from "./errors";
import type { Actor } from "./session";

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

/** Take a file in: refuse by size or type, hash it, store it under a random key, write the row. */
export async function takeFile(tx: Tx, body: Buffer, opts: { kind: string; ownerCompanyId?: string | null; ownerPersonId?: string | null; allow?: string[] }): Promise<{ id: string; mime: string; bytes: number }> {
  if (!body.length) throw new Refused("The file is empty.", "file-empty");
  if (body.length > MAX_FILE_BYTES) throw new Refused(`Files are capped at ${MAX_FILE_BYTES / 1024 / 1024} MB.`, "file-too-big");
  const mime = sniffMime(body);
  if (!mime || (opts.allow && !opts.allow.includes(mime))) throw new Refused(`Only ${(opts.allow ?? SNIFF.map(([m]) => m)).map((m) => m.split("/")[1]).join(", ")} files are taken, judged by their bytes, not their name.`, "file-type");
  const id = uuidv7();
  const key = `${new Date().toISOString().slice(0, 7)}/${uuidv7()}`;
  await storage().put(key, body, mime);
  await tx.insertInto("files").values({ id, owner_company_id: opts.ownerCompanyId ?? null, owner_person_id: opts.ownerPersonId ?? null, kind: opts.kind, mime, bytes: body.length, sha256: createHash("sha256").update(body).digest("hex"), storage_key: key, scan_result: "clean", scanned_at: new Date() }).execute();
  return { id, mime, bytes: body.length };
}

/** How a served file may be kept by the browser that asked (25 F-18). A file's bytes never change under its id, so:
 *  "shared"  a logo or photo anybody may see: kept a day (private: never in a shared cache);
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
export function fileCaching(policy: "shared" | "gated" | "none", fileId: string, ifNoneMatch: string | null) {
  const etag = `"${fileId}"`; // a file's bytes never change under its id
  const cacheControl = policy === "shared" ? "private, max-age=86400, immutable" : policy === "gated" ? "private, no-cache" : "private, no-store";
  const notModified = policy !== "none" && !!ifNoneMatch && ifNoneMatch.split(",").some((t) => t.trim().replace(/^W\//, "") === etag);
  return { notModified, headers: { "cache-control": cacheControl, ...(policy !== "none" ? { etag } : {}) } as Record<string, string> };
}

export async function fileForViewer(id: string, actor: Actor | null) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const file = await db().selectFrom("files").selectAll().where("id", "=", id).executeTakeFirst();
  if (!file) return null;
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
  if ((isDocument || isImage) && file.owner_company_id) {
    // a document, logo or photo follows its record's visibility (default public), decided by the resolver: a logo hidden from strangers
    // is not served at its /f/ address either, even from a link copied earlier (P1-4)
    const { viewerKindFor, visibilityOf, visible } = await import("./visibility");
    const kind = await viewerKindFor(db(), actor, file.owner_company_id);
    return visible(kind, isDocument ? "documents" : (file.kind as "logo" | "photo"), await visibilityOf(db(), file.owner_company_id)) ? file : null;
  }
  return null;
}
