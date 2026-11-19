// projects.addDocument / removeDocument: a project's own documents (client call 2026-11-07, 16:18 and 16:50: "the ability to attach
// documents", so an existing business gives the Studio its context). Kept sealed, served to the project's own company only (core/files);
// read once in the background (projects.readDocument), and what was read is what the project's conversation sees every turn.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { takeFile, prepareFile } from "@/core/files";
import { enqueue } from "@/core/jobs";
import { storage } from "@/core/ports/storage";
import { priceFor, creditsAvailable } from "@/core/ports/engine";
import { afterCommit } from "@/core/db/client";
import { log } from "@/core/log";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { docName } from "@/core/documents";

/** At most this many documents on one project; a PDF is read by the model for READ_KIND's price, a text file is free. */
export const PROJECT_DOCS = 10;
export const READ_KIND = "answer_doc";
export const DOC_TYPES = ["application/pdf", "text/plain"];

const AddInput = z.object({ projectId: z.string().uuid(), name: z.string().trim().max(200).default(""), file: z.instanceof(Buffer).or(z.instanceof(Uint8Array)).transform((b) => Buffer.from(b)) });
const RemoveInput = z.object({ documentId: z.string().uuid() });

async function ownProject(tx: Tx, actor: Actor, projectId: string) {
  const p = await tx.selectFrom("projects").select(["id", "code", "title", "company_id"]).where("id", "=", projectId).forUpdate().executeTakeFirst();
  if (!p) throw new Refused("No such project.", "not-found");
  may(actor, "job.poster", { companyId: p.company_id });
  return p;
}

export const addDocument = defineAct({
  name: "projects.addDocument",
  input: AddInput,
  requires: "company",
  rate: { gate: "files.upload", subject: (_, a) => a.personId },
  async prepare(input) { return { ...input, file: await prepareFile(input.file, DOC_TYPES) }; },
  async run({ input, actor, tx, emit }) {
    const p = await ownProject(tx, actor, input.projectId);
    const n = await tx.selectFrom("project_documents").select((eb) => eb.fn.countAll<number>().as("n")).where("project_id", "=", p.id).executeTakeFirstOrThrow();
    if (Number(n.n) >= PROJECT_DOCS) throw new Refused(`A project keeps at most ${PROJECT_DOCS} documents. Remove one to add another.`, "cap");
    const f = await takeFile(tx, input.file, { kind: "project_document", ownerCompanyId: p.company_id, allow: DOC_TYPES, seal: true });
    const kind = f.mime === "application/pdf" ? "pdf" : "text";
    // a PDF is read by the model: refused here, before anything is kept, when the credits are not there (a text file is read as it is)
    let price = 0;
    if (kind === "pdf") {
      price = await priceFor(tx, p.company_id, READ_KIND);
      const have = await creditsAvailable(tx, p.company_id);
      if (price > 0 && have < price) throw new Refused(`Reading a PDF costs ${price} credits; you have ${have}. A text file (.txt, .md, .csv) is read for nothing.`, "no-credits", { href: "/premium#credits" });
    }
    const name = docName(input.name) || (kind === "pdf" ? "Document.pdf" : "Document.txt");
    const id = uuidv7();
    await tx.insertInto("project_documents").values({ id, project_id: p.id, file_id: f.id, name, kind, added_by_person_id: actor.personId, credits: price }).execute(); // the quote until read, so the job runs on the key it was quoted on (review 2026-11-17)
    await enqueue("projects.readDocument", { documentId: id }, { tx, maxAttempts: 2 });
    await emit({ name: "project.document_added", subjectType: "project", subjectId: p.id, data: { documentId: id, kind, bytes: f.bytes } });
    return did(kind === "pdf" ? `${name} is on ${p.title}. Pantara AI is reading it; the Studio uses what it finds in this project's conversations.` : `${name} is on ${p.title}; the Studio reads it in this project's conversations.`, { href: `/projects/${p.code}#documents`, shows: { documentId: id } });
  },
});

export const removeDocument = defineAct({
  name: "projects.removeDocument",
  input: RemoveInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const d = await tx.selectFrom("project_documents as d").innerJoin("files as f", "f.id", "d.file_id").select(["d.id", "d.name", "d.project_id", "f.id as file_id", "f.storage_key"]).where("d.id", "=", input.documentId).executeTakeFirst();
    if (!d) throw new Refused("No such document.", "not-found");
    const p = await ownProject(tx, actor, d.project_id);
    await tx.deleteFrom("project_documents").where("id", "=", d.id).execute();
    await tx.deleteFrom("files").where("id", "=", d.file_id).execute();
    await emit({ name: "project.document_removed", subjectType: "project", subjectId: p.id, data: { documentId: d.id } });
    afterCommit(tx, () => storage().remove(d.storage_key).catch((e) => log.error({ err: String(e) }, "stored file left after removal")));
    return did(`${d.name} is removed from ${p.title}, and the Studio no longer reads it.`, { href: `/projects/${p.code}#documents` });
  },
});
