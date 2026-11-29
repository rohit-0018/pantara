// jobs.attachRaiseDocument / removeRaiseDocument — a raise's documents (Capital Tab: the full view carries the documents; the card shows how
// complete they are). The raiser attaches the pitch deck, the financials and the cap table (one of each; another replaces it) and any other;
// each is served only to the raiser and to checked investors whose plan reads the raise (0116, core/files).
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { takeFile, prepareFile } from "@/core/files";
import { afterCommit } from "@/core/db/client";
import { storage } from "@/core/ports/storage";
import { log } from "@/core/log";
import { CAPITAL_FIELD } from "../queries";

export const RAISE_DOC_KINDS = ["pitch", "financials", "cap_table", "other"] as const;
export const RAISE_DOC_WORDS: Record<(typeof RAISE_DOC_KINDS)[number], string> = { pitch: "Pitch deck", financials: "Financials", cap_table: "Cap table", other: "Other" };
/** What a raise needs to be complete (Capital Tab: "only raises with every required document"). */
export const RAISE_DOCS_NEEDED = ["pitch", "financials", "cap_table"] as const;
const TYPES = ["application/pdf", "image/png", "image/jpeg"];

const AttachInput = z.object({ jobId: z.string().uuid(), kind: z.enum(RAISE_DOC_KINDS), title: z.string().trim().min(2).max(160), file: z.instanceof(Buffer).or(z.instanceof(Uint8Array)).transform((b) => Buffer.from(b)) });
const RemoveInput = z.object({ documentId: z.string().uuid() });

export const attachRaiseDocument = defineAct({
  name: "jobs.attachRaiseDocument",
  input: AttachInput,
  requires: "company",
  rate: { gate: "files.upload", subject: (_, a) => a.personId },
  async prepare(input, actor) { may(actor, "job.post", null); return { ...input, file: await prepareFile(input.file, TYPES) }; },
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const job = await tx.selectFrom("jobs").select(["id", "code", "company_id", "field_id", "state"]).where("id", "=", input.jobId).forUpdate().executeTakeFirst();
    if (!job || job.company_id !== actor.companyId) throw new Refused("No such raise of yours.", "not-found");
    may(actor, "job.poster", { companyId: job.company_id });
    if (job.field_id !== CAPITAL_FIELD) throw new Refused("Documents like these belong to a raise in Capital.", "not-a-raise");
    if (!["open", "draft"].includes(job.state) && job.state !== "accepted") throw new Refused("This raise is closed; its documents are kept as they were.", "closed");
    const f = await takeFile(tx, input.file, { kind: "raise_document", ownerCompanyId: actor.companyId, allow: TYPES });
    const old = input.kind === "other" ? null : await tx.selectFrom("raise_documents as d").innerJoin("files as f", "f.id", "d.file_id").select(["d.id", "f.id as file_id", "f.storage_key"]).where("d.job_id", "=", job.id).where("d.kind", "=", input.kind).executeTakeFirst();
    if (old) { await tx.deleteFrom("raise_documents").where("id", "=", old.id).execute(); await tx.deleteFrom("files").where("id", "=", old.file_id).execute(); afterCommit(tx, () => storage().remove(old.storage_key).catch((e) => log.error({ err: String(e) }, "stored file left after replacing"))); }
    const id = uuidv7();
    await tx.insertInto("raise_documents").values({ id, job_id: job.id, kind: input.kind, file_id: f.id, title: input.title, added_by: actor.personId }).execute();
    await emit({ name: "raise.document_added", subjectType: "job", subjectId: job.id, data: { code: job.code, kind: input.kind, replaced: !!old } });
    return did(`${RAISE_DOC_WORDS[input.kind]} ${old ? "replaced" : "added"} on ${job.code}.`, { href: `/jobs/${job.code}#raise-docs`, shows: { documentId: id } });
  },
});

export const removeRaiseDocument = defineAct({
  name: "jobs.removeRaiseDocument",
  input: RemoveInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "job.post", null);
    const d = await tx.selectFrom("raise_documents as d").innerJoin("jobs as j", "j.id", "d.job_id").innerJoin("files as f", "f.id", "d.file_id")
      .select(["d.id", "d.kind", "j.id as job_id", "j.code", "j.company_id", "f.id as file_id", "f.storage_key"]).where("d.id", "=", input.documentId).executeTakeFirst();
    if (!d || d.company_id !== actor.companyId) throw new Refused("No such document on a raise of yours.", "not-found");
    may(actor, "job.poster", { companyId: d.company_id });
    await tx.deleteFrom("raise_documents").where("id", "=", d.id).execute();
    await tx.deleteFrom("files").where("id", "=", d.file_id).execute();
    await emit({ name: "raise.document_removed", subjectType: "job", subjectId: d.job_id, data: { code: d.code, kind: d.kind } });
    afterCommit(tx, () => storage().remove(d.storage_key).catch((e) => log.error({ err: String(e) }, "stored file left after removal")));
    return did("Document removed.", { href: `/jobs/${d.code}#raise-docs` });
  },
});
