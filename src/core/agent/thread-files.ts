// Files that stay with a Studio conversation (design/31 G4): what a member attached is kept, sealed, as a file of kind studio_upload tied to
// the thread, so a later turn reads it again (files_read) and every code run has it. Served to nobody: there is no download route for
// these, and fileForViewer answers only the person who attached them. Gone with the conversation (forgetThreads).
import { createHash } from "node:crypto";
import { db, tx, type Tx } from "../db/client";
import { uuidv7 } from "../ids";
import { storage } from "../ports/storage";
import { sealBytes } from "../secret";
import { readStored } from "../files";
import type { Doc, ImageType } from "../documents";
import { log } from "../log";

/** Files one conversation keeps; past it the oldest are still kept but no longer offered. */
export const THREAD_FILES = 20;

const bytesOf = (d: Doc) => (d.kind === "text" ? Buffer.from(d.data, "utf8") : Buffer.from(d.data, "base64"));
const MIME: Record<Doc["kind"], string> = { pdf: "application/pdf", text: "text/plain", image: "application/octet-stream" };

/** Keep this turn's files with the conversation. A failure is logged and the turn goes on: the files still reach the model this once. */
export async function keepThreadFiles(threadId: string, who: { personId: string; companyId: string }, docs: Doc[]): Promise<void> {
  if (!docs.length) return;
  try {
    await tx(async (t) => {
      const own = await t.selectFrom("assistant_threads").select("id").where("id", "=", threadId).where("person_id", "=", who.personId).where("company_id", "=", who.companyId).executeTakeFirst();
      if (!own) return;
      for (const d of docs) {
        const body = bytesOf(d);
        const id = uuidv7(); const key = `${new Date().toISOString().slice(0, 7)}/${uuidv7()}`;
        const mime = d.kind === "image" ? d.media ?? MIME.image : MIME[d.kind];
        await storage().put(key, sealBytes(body), mime);
        await t.insertInto("files").values({ id, owner_company_id: who.companyId, owner_person_id: who.personId, kind: "studio_upload", name: d.name.replace(/["\r\n\\/]/g, "_").slice(0, 120) || "file", mime, bytes: body.length, sha256: createHash("sha256").update(body).digest("hex"), storage_key: key, scan_result: "unscanned", scanned_at: null, sealed: true }).execute();
        await t.insertInto("assistant_thread_files").values({ thread_id: threadId, file_id: id, name: d.name, doc_kind: d.kind, media: d.kind === "image" ? d.media ?? null : null }).execute();
      }
    });
  } catch (e) { log.error({ err: String(e) }, "studio files not kept"); }
}

export type ThreadFile = { fileId: string; name: string; kind: Doc["kind"]; media: string | null; bytes: number; at: Date };

/** The conversation's files, newest last, at most THREAD_FILES; another person's conversation has none. */
export async function threadFiles(threadId: string, who: { personId: string; companyId: string | null }): Promise<ThreadFile[]> {
  if (!who.companyId) return [];
  const rows = await db().selectFrom("assistant_thread_files as tf").innerJoin("assistant_threads as t", "t.id", "tf.thread_id").innerJoin("files as f", "f.id", "tf.file_id")
    .select(["tf.file_id", "tf.name", "tf.doc_kind", "tf.media", "f.bytes", "tf.created_at"])
    .where("tf.thread_id", "=", threadId).where("t.person_id", "=", who.personId).where("t.company_id", "=", who.companyId)
    .orderBy("tf.created_at", "desc").orderBy("tf.file_id", "desc").limit(THREAD_FILES).execute(); // ids are uuidv7: one message's files in the order sent
  return rows.reverse().map((r) => ({ fileId: r.file_id, name: r.name, kind: r.doc_kind as Doc["kind"], media: r.media, bytes: Number(r.bytes), at: r.created_at }));
}

/** One kept file as the Doc the model and the sandbox take. */
export async function threadDoc(f: ThreadFile): Promise<Doc | null> {
  const file = await db().selectFrom("files").select(["storage_key", "sealed"]).where("id", "=", f.fileId).executeTakeFirst();
  if (!file) return null;
  const body = await readStored(file);
  return f.kind === "text" ? { name: f.name, kind: "text", data: body.toString("utf8"), bytes: body.length } : { name: f.name, kind: f.kind, data: body.toString("base64"), bytes: body.length, ...(f.kind === "image" && f.media ? { media: f.media as ImageType } : {}) };
}

/** With the conversations: the kept files' bytes and rows (the join rows go with the thread). */
export async function dropThreadFiles(t: Tx, threadIds: string[]): Promise<void> {
  if (!threadIds.length) return;
  const rows = await t.selectFrom("assistant_thread_files as tf").innerJoin("files as f", "f.id", "tf.file_id").select(["f.id", "f.storage_key"]).where("tf.thread_id", "in", threadIds).execute();
  if (!rows.length) return;
  await t.deleteFrom("assistant_thread_files").where("thread_id", "in", threadIds).execute();
  await t.deleteFrom("files").where("id", "in", rows.map((r) => r.id)).execute();
  for (const r of rows) await storage().remove(r.storage_key).catch(() => {}); // a missing object is no reason to keep the conversation
}
