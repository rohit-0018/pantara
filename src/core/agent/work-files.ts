// Files that go with a change to a piece Pantara AI made (call 2026-11-26, 19:06): kept sealed with the change, as a conversation keeps
// its files (thread-files), read again when the change is made, served to nobody, gone with the change row.
import { createHash } from "node:crypto";
import { db, type Tx } from "../db/client";
import { uuidv7 } from "../ids";
import { storage } from "../ports/storage";
import { sealBytes } from "../secret";
import { readStored } from "../files";
import type { Doc, ImageType } from "../documents";

const bytesOf = (d: Doc) => (d.kind === "text" ? Buffer.from(d.data, "utf8") : Buffer.from(d.data, "base64"));
const MIME: Record<Doc["kind"], string> = { pdf: "application/pdf", text: "text/plain", image: "application/octet-stream" };

/** Keep a change's files in the act's own transaction: a change is never priced with files it would then make without. */
export async function keepWorkFiles(t: Tx, workId: string, who: { personId: string; companyId: string }, docs: Doc[]): Promise<void> {
  for (const d of docs) {
    const body = bytesOf(d);
    const id = uuidv7(); const key = `${new Date().toISOString().slice(0, 7)}/${uuidv7()}`;
    const mime = d.kind === "image" ? d.media ?? MIME.image : MIME[d.kind];
    const name = d.name.replace(/["\r\n\\/]/g, "_").slice(0, 120) || "file";
    await storage().put(key, sealBytes(body), mime);
    await t.insertInto("files").values({ id, owner_company_id: who.companyId, owner_person_id: who.personId, kind: "ai_change_upload", name, mime, bytes: body.length,
      sha256: createHash("sha256").update(body).digest("hex"), storage_key: key, scan_result: "unscanned", scanned_at: null, sealed: true }).execute();
    await t.insertInto("studio_ai_work_files").values({ work_id: workId, file_id: id, name, doc_kind: d.kind, media: d.kind === "image" ? d.media ?? null : null }).execute();
  }
}

/** The change's files as the Docs the model takes, in the order attached; none when it had none. */
export async function workFiles(workId: string): Promise<Doc[]> {
  const rows = await db().selectFrom("studio_ai_work_files as wf").innerJoin("files as f", "f.id", "wf.file_id")
    .select(["wf.name", "wf.doc_kind", "wf.media", "f.storage_key", "f.sealed"]).where("wf.work_id", "=", workId).orderBy("wf.file_id").execute();
  const out: Doc[] = [];
  for (const r of rows) {
    const body = await readStored({ storage_key: r.storage_key, sealed: r.sealed });
    out.push(r.doc_kind === "text" ? { name: r.name, kind: "text", data: body.toString("utf8"), bytes: body.length }
      : { name: r.name, kind: r.doc_kind as "pdf" | "image", data: body.toString("base64"), bytes: body.length, ...(r.doc_kind === "image" && r.media ? { media: r.media as ImageType } : {}) });
  }
  return out;
}

/** The names, for the work page and the receipt. */
export async function workFileNames(workId: string): Promise<string[]> {
  return (await db().selectFrom("studio_ai_work_files").select("name").where("work_id", "=", workId).orderBy("file_id").execute()).map((r) => r.name);
}
