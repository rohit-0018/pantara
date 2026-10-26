// records.uploadDocument / removeDocument / uploadImage / removeImage / declareLicence / confirmLicence — SPEC §A company record · 5, 6, U1, U2
import { z } from "zod";
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused, isDbError } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { takeFile, prepareFile } from "@/core/files";
import { notifyCompany } from "@/core/notify";
import { storage } from "@/core/ports/storage";
import { afterCommit } from "@/core/db/client";
import { log } from "@/core/log";
import { workedWith } from "@/core/trust";
import { UploadDocumentInput, UploadImageInput, DocumentIdInput, DeclareLicenceInput, LicenceIdInput, confirmerWords } from "../schema";

/** "under 1 KB", "640 KB", "2.4 MB": a small file was reported as "0 KB" (walkthrough B2). */
function sizeWords(bytes: number): string {
  if (bytes < 1024) return "under 1 KB";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const WithFile = <T extends z.ZodRawShape>(s: z.ZodObject<T>) => s.extend({ file: z.instanceof(Buffer).or(z.instanceof(Uint8Array)).transform((b) => Buffer.from(b)) });

const DOCUMENT_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"], IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export const uploadDocument = defineAct({
  name: "records.uploadDocument",
  input: WithFile(UploadDocumentInput),
  requires: "company",
  rate: { gate: "files.upload", subject: (_, a) => a.personId }, // 28 K-2
  // decoded before the transaction, a few at a time (28 K-2); the role is checked first so a viewer costs no decode
  async prepare(input, actor) { may(actor, "company.record", null); return { ...input, file: await prepareFile(input.file, DOCUMENT_TYPES) }; },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    const f = await takeFile(tx, input.file, { kind: "document", ownerCompanyId: actor.companyId, allow: DOCUMENT_TYPES });
    const id = uuidv7();
    await tx.insertInto("documents").values({ id, company_id: actor.companyId!, kind: input.kind, file_id: f.id, title: input.title, issued_by: input.issuedBy || null, valid_until: input.validUntil ?? null }).execute();
    await emit({ name: "document.uploaded", subjectType: "company", subjectId: actor.companyId!, data: { documentId: id, kind: input.kind, mime: f.mime, bytes: f.bytes } });
    return did(`${input.title} is on your record (${f.mime.split("/")[1]}, ${sizeWords(f.bytes)}).`, { href: "/record", shows: { documentId: id, fileId: f.id } });
  },
});

/** The removal is already committed; a storage error only leaves an unreferenced file behind, so it is logged, not reported. */
const dropStored = (key: string) => storage().remove(key).catch((e) => log.error({ err: String(e) }, "stored file left after removal"));

export const removeDocument = defineAct({
  name: "records.removeDocument",
  input: DocumentIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    const d = await tx.selectFrom("documents as d").innerJoin("files as f", "f.id", "d.file_id").select(["d.id", "d.title", "f.id as file_id", "f.storage_key"])
      .where("d.id", "=", input.documentId).where("d.company_id", "=", actor.companyId!).executeTakeFirst();
    if (!d) throw new Refused("That document is not on your record.", "not-found");
    await tx.updateTable("licences").set({ document_id: null }).where("document_id", "=", d.id).execute(); // the licence stays declared, without the file
    await tx.deleteFrom("documents").where("id", "=", d.id).execute();
    await tx.deleteFrom("files").where("id", "=", d.file_id).execute();
    await emit({ name: "document.removed", subjectType: "company", subjectId: actor.companyId!, data: { documentId: d.id } });
    afterCommit(tx, () => dropStored(d.storage_key)); // only once the rows are gone for good; a rollback keeps the file
    return did(`${d.title} is off your record.`, { href: "/record" });
  },
});

export const uploadImage = defineAct({
  name: "records.uploadImage",
  input: WithFile(UploadImageInput),
  requires: "company",
  rate: { gate: "files.upload", subject: (_, a) => a.personId }, // 28 K-2
  async prepare(input, actor) { may(actor, "company.record", null); return { ...input, file: await prepareFile(input.file, IMAGE_TYPES) }; },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    const f = await takeFile(tx, input.file, { kind: input.kind, ownerCompanyId: actor.companyId, allow: IMAGE_TYPES });
    await tx.updateTable("companies").set(input.kind === "logo" ? { logo_file_id: f.id } : { photo_file_id: f.id }).where("id", "=", actor.companyId!).execute();
    await emit({ name: "record.changed", subjectType: "company", subjectId: actor.companyId!, data: { [input.kind]: f.id } });
    return did(`${input.kind === "logo" ? "Logo" : "Photo"} updated.`, { href: "/record", shows: { fileId: f.id } });
  },
});

export const removeImage = defineAct({
  name: "records.removeImage",
  input: UploadImageInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    const c = await tx.selectFrom("companies").select(["logo_file_id", "photo_file_id"]).where("id", "=", actor.companyId!).forUpdate().executeTakeFirstOrThrow();
    const fileId = input.kind === "logo" ? c.logo_file_id : c.photo_file_id;
    const words = input.kind === "logo" ? "Logo" : "Photo";
    if (!fileId) throw new Refused(`There is no ${input.kind} to remove.`, "not-found");
    const f = await tx.selectFrom("files").select("storage_key").where("id", "=", fileId).executeTakeFirst();
    await tx.updateTable("companies").set(input.kind === "logo" ? { logo_file_id: null } : { photo_file_id: null }).where("id", "=", actor.companyId!).execute();
    if (f) await tx.deleteFrom("files").where("id", "=", fileId).execute();
    await emit({ name: "record.changed", subjectType: "company", subjectId: actor.companyId!, data: { [input.kind]: null } });
    if (f) afterCommit(tx, () => dropStored(f.storage_key)); // after commit, as in removeDocument
    return did(`${words} removed.`, { href: "/record" });
  },
});

export const declareLicence = defineAct({
  name: "records.declareLicence",
  input: DeclareLicenceInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    if (input.documentId) {
      const doc = await tx.selectFrom("documents").select("id").where("id", "=", input.documentId).where("company_id", "=", actor.companyId!).executeTakeFirst();
      if (!doc) throw new Refused("That document is not on your record.", "not-found");
    }
    const id = uuidv7();
    await tx.insertInto("licences").values({ id, company_id: actor.companyId!, kind: input.kind, number: input.number, document_id: input.documentId ?? null }).execute();
    await emit({ name: "licence.declared", subjectType: "company", subjectId: actor.companyId!, data: { licenceId: id, kind: input.kind } });
    return did(`${input.kind.toUpperCase()} ${input.number} declared. It counts once somebody outside your company confirms it.`, { href: "/record", shows: { licenceId: id } });
  },
});

export const confirmLicence = defineAct({
  name: "records.confirmLicence",
  input: LicenceIdInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    // the confirmation names the company the session acts for: a viewer reads only, and a dead company confirms nothing (24 A-1, A-3)
    if (actor.companyId) { may(actor, "company.act", null); may(actor, "company.live", null); }
    const l = await tx.selectFrom("licences").innerJoin("companies", "companies.id", "licences.company_id").selectAll("licences").select(["companies.name", "companies.handle"]).where("licences.id", "=", input.licenceId).forUpdate("licences").executeTakeFirst();
    if (!l) throw new Refused("No such licence.", "not-found");
    if (l.confirmed_at) throw new Refused("It is already confirmed.", "already-confirmed");
    const mine = await tx.selectFrom("memberships").select("id").where("person_id", "=", actor.personId).where("company_id", "=", l.company_id).where("removed_at", "is", null).executeTakeFirst();
    if (mine) throw new Refused("A licence is confirmed by somebody outside the company it belongs to.", "self-confirm");
    // a demonstration company's word is not a confirmation of a real company's licence (26 C-3; SPEC L61, L577)
    const demoSide = await tx.selectFrom("companies").select(["id", "demo"]).where("id", "in", [l.company_id, ...(actor.companyId ? [actor.companyId] : [])]).execute();
    if (actor.companyId && demoSide.find((c) => c.id === actor.companyId)?.demo && !demoSide.find((c) => c.id === l.company_id)?.demo) throw new Refused("A demonstration company cannot confirm a real company's licence.", "demo-confirmer");
    const trust = await tx.selectFrom("identity_checks").select("id").where("person_id", "=", actor.personId).where("kind", "=", "person").where("state", "=", "passed").executeTakeFirst();
    if (!trust) throw new Refused("Pass an identity check before confirming somebody's licence; the confirmation names you.", "unverified-confirmer");
    // only a company that has settled work with the holder, either side, can confirm its licence (Milestones p1 §5 anti-gaming)
    const worked = actor.companyId ? (await sql<{ ok: boolean }>`select ${workedWith(actor.companyId, l.company_id)} as ok`.execute(tx)).rows[0]?.ok : false;
    if (!worked) throw new Refused(`Only a company that has finished work with ${l.name}, for them or with them as the client, can confirm its licence.`, "no-work-together");
    try {
      await tx.updateTable("licences").set({ confirmed_by_person_id: actor.personId, confirmed_by_company_id: actor.companyId, confirmed_at: new Date() }).where("id", "=", l.id).execute();
    } catch (e) {
      if (isDbError(e, { code: "23514", constraint: "licences_self_confirm" })) throw new Refused("You are on that company's account, so you cannot confirm its licence.", "self-confirm");
      throw e;
    }
    const ev = await emit({ name: "licence.confirmed", subjectType: "company", subjectId: l.company_id, data: { licenceId: l.id, kind: l.kind, byPersonId: actor.personId } });
    // named the way the record names them; never their email address, which would also land in the mail's subject (walkthrough B23).
    // Owners and managers, as every other company notice (26 N-22), under the record's own category (26 N-9)
    const who = confirmerWords(actor.personName, actor.companyName) ?? "A verified member";
    await notifyCompany(tx, l.company_id, { category: "records", kind: "licence.confirmed", title: `${who} confirmed your ${l.kind.toUpperCase()} licence`, href: `/record/${l.handle}#licences`, names: [actor.personName, actor.companyName], eventId: ev.id });
    return did(`Confirmed. ${l.name}'s record names you as the confirmer.`, { href: `/record` });
  },
});
