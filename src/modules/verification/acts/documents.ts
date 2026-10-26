// verification.attachDocument / removeDocument — documents for a check under review (client call 2026-10-19, items 21–22; 0048).
// Stored sealed; served only to the person who attached them and to Pantara's reviewers (core/files.ts fileForViewer).
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { takeFile, prepareFile } from "@/core/files";
import { storage } from "@/core/ports/storage";
import type { Actor } from "@/core/session";
import type { Tx } from "@/core/db/client";
import { KIND_LABEL } from "../schema";

/** PDF or a photo; a photo is re-encoded on the way in, which also drops its camera and location metadata. */
const CHECK_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
export const MAX_CHECK_DOCUMENTS = 6;

const file = z.instanceof(Buffer).or(z.instanceof(Uint8Array)).transform((b) => Buffer.from(b));
export const AttachDocumentInput = z.object({ checkId: z.string().uuid(), label: z.string().trim().min(1, "Say what the document is.").max(80), file });

/** The check, if it is the actor's own to add to: their identity check, or their company's check when they may edit the company. */
async function ownCheck(tx: Tx, actor: Actor, checkId: string) {
  const c = await tx.selectFrom("identity_checks").select(["id", "kind", "state", "person_id", "company_id"]).where("id", "=", checkId).forUpdate().executeTakeFirst();
  const mine = c && (c.person_id === actor.personId || (c.company_id !== null && c.company_id === actor.companyId));
  if (!c || !mine) throw new Refused("That check is not yours.", "not-found");
  if (c.company_id) may(actor, "company.record", null);
  if (c.state !== "started") throw new Refused(`The ${KIND_LABEL[c.kind as keyof typeof KIND_LABEL].toLowerCase()} is ${c.state === "passed" ? "already passed" : "closed"}; documents go with a check under review. Start it again to send new ones.`, "not-open");
  return c;
}

export const attachDocument = defineAct({
  name: "verification.attachDocument",
  input: AttachDocumentInput,
  requires: "verified",
  rate: { gate: "files.upload", subject: (_, a) => a.personId },
  async prepare(input) { return { ...input, file: await prepareFile(input.file, CHECK_TYPES) }; },
  async run({ input, actor, tx, emit }) {
    const c = await ownCheck(tx, actor, input.checkId);
    const n = await tx.selectFrom("check_documents").select((eb) => eb.fn.countAll<number>().as("n")).where("check_id", "=", c.id).executeTakeFirst();
    if (Number(n?.n ?? 0) >= MAX_CHECK_DOCUMENTS) throw new Refused(`A check takes up to ${MAX_CHECK_DOCUMENTS} documents. Remove one first.`, "too-many");
    // owned by the person, never the company: nobody else on the company may open someone's passport
    const f = await takeFile(tx, input.file, { kind: "check_document", ownerPersonId: actor.personId, allow: CHECK_TYPES, seal: true });
    const id = uuidv7();
    await tx.insertInto("check_documents").values({ id, check_id: c.id, file_id: f.id, label: input.label, added_by: actor.personId }).execute();
    await emit({ name: "identity.document_added", subjectType: c.company_id ? "company" : "person", subjectId: c.company_id ?? c.person_id!, data: { checkId: c.id, documentId: id, mime: f.mime, bytes: f.bytes } });
    return did(`${input.label} is attached, encrypted, for the reviewer.`, { href: "/settings#verification", shows: { documentId: id } });
  },
});

export const removeDocument = defineAct({
  name: "verification.removeDocument",
  input: z.object({ documentId: z.string().uuid() }),
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    const d = await tx.selectFrom("check_documents as d").innerJoin("files as f", "f.id", "d.file_id").select(["d.id", "d.check_id", "d.label", "d.added_by", "f.id as file_id", "f.storage_key"])
      .where("d.id", "=", input.documentId).executeTakeFirst();
    if (!d || d.added_by !== actor.personId) throw new Refused("That document is not yours.", "not-found");
    const c = await ownCheck(tx, actor, d.check_id);
    await tx.deleteFrom("files").where("id", "=", d.file_id).execute(); // the document row goes with it (on delete cascade)
    await emit({ name: "identity.document_removed", subjectType: c.company_id ? "company" : "person", subjectId: c.company_id ?? c.person_id!, data: { checkId: c.id, documentId: d.id } });
    await storage().remove(d.storage_key); // last: nothing after it can roll the rows back over a file already gone
    return did(`${d.label} removed.`, { href: "/settings#verification" });
  },
});
