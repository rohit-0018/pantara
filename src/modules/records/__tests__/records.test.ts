import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { db, tx } from "@/core/db/client";
import { betaQuantile, betaCdf } from "@/core/stats";
import { visible, viewerKindFor } from "@/core/visibility";
import { noteRecordView } from "@/core/views";
import { sniffMime, loadSharp, setSharpForTests, imageSize, MAX_IMAGE_SIDE, reencodeImage, IMAGE_JOBS } from "@/core/files";
import { storage } from "@/core/ports/storage";
import "../events";
import { createCompany } from "@/modules/companies/acts/create";
import "@/modules/money/events"; // the hold a job creates on acceptance
import { uploadDocument, uploadImage, removeDocument, removeImage, declareLicence, confirmLicence } from "../acts/documents";
import { setVisibility, setSections, setHeadline, pinJob, hideJob, setScoreAudience, toggleViewers, unpinJob, unhideJob, attachPersonalProfile } from "../acts/looks";
import { makeCredential, revokeCredential } from "../acts/credentials";
import { recordFor, credentialByToken, recordSummary, cvsOf } from "../queries";
import { confirmerWords, drawnSections } from "../schema";
import { causeFor, scoreParts } from "../ui/record/Score";
import { computeScore, scoreSplit, changesSince, SCORE_RULES, type Components } from "../score";
import { recomputeScore } from "../acts/score";
import { post } from "@/modules/jobs/acts/post";

import { deliver, confirm, dispute } from "@/modules/jobs/acts/move";
import { fundHold, confirmReceipt } from "@/modules/money/acts/fund";
import { decideDispute, recordRelease } from "@/modules/money/acts/settle";
import { holdForJob } from "@/modules/money/queries";
import { updateCompany, setFields } from "@/modules/companies/acts/company";
import { inviteMember, acceptInvite, removeMember, leaveCompany } from "@/modules/companies/acts/members";
import { join as joinPantara } from "@/modules/accounts/acts/join";
import { verifyEmail } from "@/modules/accounts/acts/verify";
import { actorForToken, countryFrom } from "@/core/session";
import { trustOf } from "@/core/trust";
import { actorFor, makeCompany, makePerson, shows, lastCodeFor, acceptNow } from "../../../../tests/setup/helpers";

// a real 1 × 1 PNG: images are decoded and re-encoded on the way in, so a PNG signature on filler bytes is refused (25 I-5)
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const PDF = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(64, 2)]);
async function company(opts: { checked?: boolean; verified?: boolean } = {}) {
  const p = await makePerson(); const co = await makeCompany(p.id);
  if (opts.checked !== false) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  if (opts.verified) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), company_id: co.id, kind: "entity", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
const tomorrow = () => new Date(Date.now() + 86400_000);
async function settle(poster: Awaited<ReturnType<typeof company>>, holder: Awaited<ReturnType<typeof company>>, price = "1000") {
  const j = shows(await post({ title: "Work", description: "", fieldId: "PR", price, currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
  await acceptNow({ jobId: j.jobId }, { actor: holder.actor }); await deliver({ jobId: j.jobId }, { actor: holder.actor });
  await confirm({ jobId: j.jobId }, { actor: holder.actor }); await confirm({ jobId: j.jobId }, { actor: poster.actor });
  return j;
}

describe("the resolver", () => {
  it("one rule decides what a kind of viewer sees; computed fields are exempt; preview only lowers", async () => {
    // @spec §How a record looks · 4, 5, 7, 8, U2, U3, U6
    const map = { location: "members" as const, documents: "counterparties" as const, description: "nobody" as const };
    expect(visible("public", "location", map)).toBe(false); expect(visible("member", "location", map)).toBe(true);
    expect(visible("member", "documents", map)).toBe(false); expect(visible("counterparty", "documents", map)).toBe(true);
    expect(visible("counterparty", "description", map)).toBe(false); expect(visible("self", "description", map)).toBe(true);
    expect(visible("public", "deliveries", map)).toBe(true); expect(visible("public", "concentration", { deliveries: "nobody", concentration: "nobody" })).toBe(true);
    expect(visible("public", "score", {}, "members")).toBe(false); expect(visible("member", "score", {}, "members")).toBe(true); expect(visible("member", "score", {}, "counterparties")).toBe(false);
    await fields();
    const me = await company(); const other = await company(); const stranger = await makePerson();
    expect(await viewerKindFor(db(), null, me.co.id)).toBe("public");
    expect(await viewerKindFor(db(), await actorFor(stranger.id), me.co.id)).toBe("member");
    expect(await viewerKindFor(db(), other.actor, me.co.id)).toBe("member");
    expect(await viewerKindFor(db(), me.actor, me.co.id)).toBe("self");
    expect(await viewerKindFor(db(), me.actor, me.co.id, "public")).toBe("public");
    expect(await viewerKindFor(db(), other.actor, me.co.id, "public")).toBe("member"); // a non-owner cannot preview as anything
    await settle(me, other);
    expect(await viewerKindFor(db(), other.actor, me.co.id)).toBe("counterparty");
    await setVisibility({ field: "location", audience: "counterparties" }, { actor: me.actor });
    await updateCompany({ location: "Lisbon" }, { actor: me.actor });
    expect((await recordFor(me.co.handle, null))!.company.location).toBeNull();
    expect((await recordFor(me.co.handle, await actorFor(stranger.id)))!.company.location).toBeNull();
    expect((await recordFor(me.co.handle, other.actor))!.company.location).toBe("Lisbon");
    expect((await recordFor(me.co.handle, me.actor, "member"))!.company.location).toBeNull();
    expect((await recordFor(me.co.handle, me.actor))!.company.location).toBe("Lisbon");
    await db().updateTable("companies").set({ state: "restricted" }).where("id", "=", me.co.id).execute(); // restricted: members still read the record, the public does not
    expect(await recordFor(me.co.handle, null)).toBeNull();
    expect((await recordFor(me.co.handle, other.actor))!.company.state).toBe("restricted");
    await db().updateTable("companies").set({ state: "active" }).where("id", "=", me.co.id).execute();
  });

  it("views count a kind, a country and who opened it; sections, headline, pins and hides apply on the read", async () => {
    // @spec §How a record looks · 1, 2, 3, 10, U1, U5
    await fields();
    const me = await company(); const other = await company();
    await Promise.all([noteRecordView(me.co.id, "public", "PT"), noteRecordView(me.co.id, "member", null), noteRecordView(me.co.id, "self", "GB")]);
    const rows = await db().selectFrom("record_views").selectAll().where("company_id", "=", me.co.id).execute();
    expect(rows.length).toBe(2);
    expect(Object.keys(rows[0]!).sort()).toEqual(["at", "company_id", "country", "id", "viewer_company_id", "viewer_kind", "viewer_mode", "viewer_person_id"]);
    expect((await recordFor(me.co.handle, me.actor))!.views).toBeNull();
    await toggleViewers({ on: true }, { actor: me.actor });
    expect((await recordFor(me.co.handle, me.actor))!.views).toMatchObject({ n: 2, countries: ["PT"] });
    // the country comes from the edge TRUST_PROXY names, two letters or nothing (walkthrough B9: only Vercel's header was read)
    const hdr = (o: Record<string, string>) => new Headers(o);
    expect(countryFrom(hdr({ "cf-ipcountry": "pt" }), "forwarded", "cf-ipcountry")).toBe("PT");
    expect(countryFrom(hdr({ "cloudfront-viewer-country": "GB" }), "forwarded", "cloudfront-viewer-country")).toBe("GB");
    expect(countryFrom(hdr({ "cf-ipcountry": "PT" }), "forwarded", undefined)).toBeNull(); // no edge named on the host: a typed header is not believed
    expect(countryFrom(hdr({ "cf-ipcountry": "XX" }), "forwarded", "cf-ipcountry")).toBeNull();
    expect(countryFrom(hdr({ "cf-ipcountry": "PT" }), "off", "cf-ipcountry")).toBeNull();
    expect(countryFrom(hdr({ "x-vercel-ip-country": "DE" }), "vercel")).toBeNull(); // not from Vercel without its marker
    expect(countryFrom(hdr({ "x-vercel-ip-country": "DE", "x-vercel-id": "x" }), "vercel")).toBe("DE");
    await setHeadline({ headline: "We ship indexers", summary: "Three people, one trade." }, { actor: me.actor });
    expect(await setSections({ sections: [{ section: "score", shown: true }] }, { actor: me.actor })).toMatchObject({ ok: false, code: "input" }); // the score is not an orderable section
    await setSections({ sections: [{ section: "deliveries", shown: false }, { section: "about", shown: false }] }, { actor: me.actor });
    const r = (await recordFor(me.co.handle, null))!;
    expect(r.company.headline).toBe("We ship indexers");
    // the computed delivery history cannot be hidden: the act stores it shown, and the rest follow in their default order
    expect(r.sections.map((s) => [s.section, s.shown])).toEqual([["deliveries", true], ["about", false], ["documents", true], ["vouches", true], ["people", true]]);
    // a hide stored before this rule (or written by hand) is ignored on the read, and an old "score" row is dropped
    await db().updateTable("record_sections").set({ shown: false }).where("company_id", "=", me.co.id).where("section", "=", "deliveries").execute();
    await db().insertInto("record_sections").values({ company_id: me.co.id, section: "score", position: 9, shown: false }).execute();
    expect((await recordFor(me.co.handle, null))!.sections.find((s) => s.section === "deliveries")?.shown).toBe(true);
    expect((await recordFor(me.co.handle, null))!.sections.map((s) => s.section)).not.toContain("score");
    const a = await settle(other, me); const b = await settle(other, me);
    expect(await pinJob({ jobId: a.jobId }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-yours" });
    expect((await pinJob({ jobId: b.jobId }, { actor: me.actor })).ok).toBe(true);
    expect((await hideJob({ jobId: a.jobId }, { actor: me.actor })).ok).toBe(true);
    const pub = (await recordFor(me.co.handle, null))!;
    expect(pub.deliveries.map((d) => d.code)).toEqual([b.code]);
    expect(pub.deliveriesTotal).toBe(2);
    expect((await recordFor(me.co.handle, other.actor))!.deliveries.map((d) => d.code).sort()).toEqual([a.code, b.code].sort()); // the counterparty still sees its own
    expect((await recordFor(me.co.handle, me.actor))!.deliveries.map((d) => [d.code, d.pinned, d.hidden])).toEqual([[b.code, true, false], [a.code, false, true]]);
  });
});

describe("documents, licences, credentials", () => {
  it("files are judged by bytes and capped; a licence is confirmed only by a verified outsider, and the database refuses a member", async () => {
    // @spec §A company record · 5, 6, U1, U2
    await fields();
    const me = await company();
    expect(sniffMime(Buffer.from("hello world, not a file at all"))).toBeNull();
    expect(await uploadDocument({ kind: "certificate", title: "Cert", file: Buffer.from("not a pdf at all, just text here") }, { actor: me.actor })).toMatchObject({ ok: false, code: "file-type" });
    expect(await uploadDocument({ kind: "certificate", title: "Cert", file: Buffer.concat([PDF, Buffer.alloc(11 * 1024 * 1024)]) }, { actor: me.actor })).toMatchObject({ ok: false, code: "file-too-big" });
    const doc = shows(await uploadDocument({ kind: "licence", title: "SRA certificate", file: PDF }, { actor: me.actor }));
    const file = await db().selectFrom("files").selectAll().where("id", "=", doc.fileId).executeTakeFirstOrThrow();
    expect(file).toMatchObject({ mime: "application/pdf", kind: "document", owner_company_id: me.co.id });
    expect(file.storage_key).not.toContain(me.co.id);
    const lic = shows(await declareLicence({ kind: "sra", number: "123456", documentId: doc.documentId }, { actor: me.actor }));
    expect(await confirmLicence({ licenceId: lic.licenceId }, { actor: me.actor })).toMatchObject({ ok: false, code: "self-confirm" });
    const colleague = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: colleague.id, company_id: me.co.id, role: "manager" }).execute();
    await expect(db().updateTable("licences").set({ confirmed_by_person_id: colleague.id, confirmed_at: new Date() }).where("id", "=", lic.licenceId).execute()).rejects.toThrow(/member of the company/);
    const unchecked = await company({ checked: false });
    expect(await confirmLicence({ licenceId: lic.licenceId }, { actor: unchecked.actor })).toMatchObject({ ok: false, code: "unverified-confirmer" });
    // a viewer reads only, and a suspended company confirms nothing in its name (24 A-1, A-3)
    const viewerCo = await company(); const v = await makePerson();
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: v.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: v.id, company_id: viewerCo.co.id, role: "viewer" }).execute();
    expect(await confirmLicence({ licenceId: lic.licenceId }, { actor: await actorFor(v.id, viewerCo.co.id, "viewer") })).toMatchObject({ ok: false, code: "not-allowed" });
    const paused = await company();
    await db().updateTable("companies").set({ state: "suspended", state_reason: "Fake invoices" }).where("id", "=", paused.co.id).execute();
    expect(await confirmLicence({ licenceId: lic.licenceId }, { actor: await actorFor(paused.p.id, paused.co.id, "owner") })).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await db().selectFrom("licences").select("confirmed_at").where("id", "=", lic.licenceId).executeTakeFirstOrThrow()).confirmed_at).toBeNull();
    const outsider = await company();
    expect(await confirmLicence({ licenceId: lic.licenceId }, { actor: outsider.actor })).toMatchObject({ ok: false, code: "no-work-together" }); // Milestones p1 §5
    await settle(outsider, me);
    expect((await confirmLicence({ licenceId: lic.licenceId }, { actor: outsider.actor })).ok).toBe(true);
    const r = (await recordFor(me.co.handle, null))!;
    expect(r.licences[0]).toMatchObject({ kind: "sra", number: "123456" });
    expect(r.licences[0]!.confirmed_at).toBeInstanceOf(Date);
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", me.p.id).execute()).map((n) => n.kind)).toContain("licence.confirmed");
    expect((await db().selectFrom("notifications").select("href").where("person_id", "=", me.p.id).where("kind", "=", "licence.confirmed").executeTakeFirstOrThrow()).href).toBe(`/record/${me.co.handle}#licences`); // gap P4-8
    // the confirmer is named with the company they acted for; with no person name on file the company stands in (walkthrough B3)
    const outsiderCo = await db().selectFrom("companies").select("name").where("id", "=", outsider.co.id).executeTakeFirstOrThrow();
    expect(r.licences[0]).toMatchObject({ confirmed_by_name: null, confirmed_by_company: outsiderCo.name });
    expect(confirmerWords(r.licences[0]!.confirmed_by_name, r.licences[0]!.confirmed_by_company)).toBe(outsiderCo.name);
    await db().updateTable("persons").set({ name: "Ada Okafor" }).where("id", "=", outsider.p.id).execute();
    const named = (await recordFor(me.co.handle, null))!.licences[0]!;
    expect(confirmerWords(named.confirmed_by_name, named.confirmed_by_company)).toBe(`Ada Okafor of ${outsiderCo.name}`);
    // the owner's notice (and so the mail's subject) never carries the confirmer's email address
    const notice = await db().selectFrom("notifications").select("title").where("person_id", "=", me.p.id).where("kind", "=", "licence.confirmed").executeTakeFirstOrThrow();
    expect(notice.title).not.toContain(outsider.p.email);
    expect(notice.title).toBe(`${outsiderCo.name} confirmed your SRA licence`);
    expect(await uploadDocument({ kind: "other", title: "Logo-ish", file: PNG }, { actor: me.actor })).toMatchObject({ ok: true, says: expect.stringContaining("under 1 KB") }); // not "0 KB"
  });

  it("a document, a logo or a photo uploaded by mistake can be removed, file and all, by the company only", async () => {
    const me = await company(); const other = await company();
    const doc = shows(await uploadDocument({ kind: "licence", title: "Wrong file", file: PDF }, { actor: me.actor }));
    const lic = shows(await declareLicence({ kind: "sra", number: "42", documentId: doc.documentId }, { actor: me.actor }));
    const key = (await db().selectFrom("files").select("storage_key").where("id", "=", doc.fileId).executeTakeFirstOrThrow()).storage_key;
    expect(await removeDocument({ documentId: doc.documentId }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    const v = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: v.id, company_id: me.co.id, role: "viewer" }).execute();
    expect(await removeDocument({ documentId: doc.documentId }, { actor: await actorFor(v.id, me.co.id, "viewer") })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await removeDocument({ documentId: doc.documentId }, { actor: me.actor })).toMatchObject({ ok: true, says: "Wrong file is off your record." });
    expect(await db().selectFrom("documents").select("id").where("id", "=", doc.documentId).executeTakeFirst()).toBeUndefined();
    expect(await db().selectFrom("files").select("id").where("id", "=", doc.fileId).executeTakeFirst()).toBeUndefined();
    await expect(storage().get(key)).rejects.toThrow();
    expect(await db().selectFrom("licences").select(["document_id", "number"]).where("id", "=", lic.licenceId).executeTakeFirstOrThrow()).toEqual({ document_id: null, number: "42" });

    const logo = shows(await uploadImage({ kind: "logo", file: PNG }, { actor: me.actor }));
    expect(await removeImage({ kind: "photo" }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await removeImage({ kind: "logo" }, { actor: me.actor })).toMatchObject({ ok: true, says: "Logo removed." });
    expect((await db().selectFrom("companies").select("logo_file_id").where("id", "=", me.co.id).executeTakeFirstOrThrow()).logo_file_id).toBeNull();
    expect(await db().selectFrom("files").select("id").where("id", "=", logo.fileId).executeTakeFirst()).toBeUndefined();
    expect(await removeImage({ kind: "logo" }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-found" });
  });

  it("the joining wizard's CVs are listed on a person's own account, each removable on its own; a shared company's are nobody's", async () => {
    const me = await company();
    await db().updateTable("companies").set({ kind: "individual" }).where("id", "=", me.co.id).execute();
    const one = shows(await uploadDocument({ kind: "other", title: "CV", file: PDF }, { actor: me.actor }));
    const two = shows(await uploadDocument({ kind: "other", title: "CV", file: Buffer.concat([PDF, Buffer.from("v2")]) }, { actor: me.actor }));
    expect((await cvsOf(me.co.id)).map((c) => c.id)).toEqual([two.documentId, one.documentId]); // a second upload adds, as before; nothing is replaced
    expect((await removeDocument({ documentId: one.documentId }, { actor: me.actor })).ok).toBe(true);
    expect((await cvsOf(me.co.id)).map((c) => c.id)).toEqual([two.documentId]);
    const shared = await company();
    await uploadDocument({ kind: "other", title: "CV", file: PDF }, { actor: shared.actor });
    expect(await cvsOf(shared.co.id)).toHaveLength(0);
  });

  it("a credential is checkable with no account, reads the live record, and says when it is revoked or expired", async () => {
    // @spec §A company record · 8, U4
    await fields();
    const me = await company(); const other = await company();
    await settle(other, me);
    const c = shows(await makeCredential({ fields: ["name", "score", "deliveries", "fields"], expiresInDays: 30 }, { actor: me.actor }));
    const checked = (await credentialByToken(c.token))!;
    expect(checked.status).toBe("valid");
    expect(checked.facts).toMatchObject({ name: me.co.handle ? expect.any(String) : "", deliveries: 1 });
    expect("licences" in checked.facts).toBe(false);
    expect(await credentialByToken("nope-nope-nope")).toBeNull();
    await revokeCredential({ credentialId: c.credentialId }, { actor: me.actor });
    // revoked, expired or inactive: the status and whose it is, never the live facts (24 A-5)
    const rv = (await credentialByToken(c.token))!;
    expect(rv).toMatchObject({ status: "revoked", handle: me.co.handle }); expect(rv.facts).toEqual({});
    const e = shows(await makeCredential({ fields: ["score"] }, { actor: me.actor }));
    await db().updateTable("credentials").set({ expires_at: new Date(Date.now() - 1000) }).where("id", "=", e.credentialId).execute();
    const ex = (await credentialByToken(e.token))!;
    expect(ex.status).toBe("expired"); expect(ex.facts).toEqual({});
    const sus = shows(await makeCredential({ fields: ["score", "deliveries"] }, { actor: me.actor }));
    await db().updateTable("companies").set({ state: "suspended", state_reason: "Fake invoices" }).where("id", "=", me.co.id).execute();
    const inactive = (await credentialByToken(sus.token))!;
    expect(inactive.status).toBe("company-inactive"); expect(inactive.facts).toEqual({});
    await db().updateTable("companies").set({ state: "active", state_reason: null }).where("id", "=", me.co.id).execute();
    // "identity" is the person check of somebody on the account (company() passes one), with the company's own check beside it
    const id = shows(await makeCredential({ fields: ["name", "identity"] }, { actor: me.actor }));
    const idFacts = (await credentialByToken(id.token))!.facts;
    expect(idFacts.identity?.personPassedAt).toBeInstanceOf(Date);
    expect(idFacts.identity?.entityPassedAt).toBeNull();
  });
});

describe("the score", () => {
  it("one split of the self-supplied part everywhere: checks others made apart from the record's own facts, the two capped at 50 together (26 C-8)", () => {
    const c = (id: number, pr: number) => ({ identity: { points: id } as Components["identity"], profile: { points: pr } as Components["profile"] });
    expect(scoreSplit(c(14, 15))).toMatchObject({ checked: 14, said: 15 });
    expect(scoreSplit(c(20, 30))).toMatchObject({ checked: 20, said: 30 });
    expect(scoreSplit(c(20, 40))).toMatchObject({ checked: 20, said: 30, supplied: 60 }); // capped: the record's own facts give way, checks stay
  });

  it("quantile maths", () => {
    expect(betaCdf(0.5, 1, 1)).toBeCloseTo(0.5, 6);
    expect(betaQuantile(0.05, 1, 1)).toBeCloseTo(0.05, 5);
    expect(betaQuantile(0.05, 2, 2)).toBeCloseTo(0.1354, 3);
    expect(betaQuantile(0.05, 12, 2)).toBeGreaterThan(0.6);
  });

  it("every component traces to rows, nothing said counts, each change writes history naming its cause, and a recommendation never enters it", async () => {
    // @spec §A company record · 2, 3, U6; Checklist 69, 71; design/04 §The score
    await fields();
    const me = await company(); // email 5 + person check 6 (company kind), rules 6
    let s = await computeScore(db(), me.co.id);
    expect(s.components.identity).toMatchObject({ points: 11, emailProven: true, identityPassed: true, entityPassed: false });
    expect(s.components.profile).toBeUndefined();
    expect(s.score).toBe(11);
    await updateCompany({ description: "We build and operate indexers for protocol teams across three chains.", location: "Lisbon" }, { actor: me.actor });
    await setFields({ worked: ["PR"], wanted: [] }, { actor: me.actor });
    s = await computeScore(db(), me.co.id);
    expect(s.score).toBe(11); // what the company says about itself never counts (Checklist 69)
    const hist = await db().selectFrom("score_history").select(["score", "cause_event_id"]).where("company_id", "=", me.co.id).orderBy("at").execute();
    expect(hist.map((h) => h.score)).toEqual([11]); // the seed wrote no events; the first recompute runs on the first act, and saying more moves nothing
    expect(hist.every((h) => h.cause_event_id !== null)).toBe(true);
    const r = (await recordFor(me.co.handle, null))!;
    expect(r.score!.value).toBe(11);

    const widthBefore = s.components.band!.hi - s.components.band!.lo; // Figure 5: the 90% band narrows as confirmed work grows
    const posters = await Promise.all([company({ verified: true }), company({ verified: true }), company({ verified: true })]); // work counts from a verified client
    await settle(posters[0]!, me); await settle(posters[0]!, me); await settle(posters[1]!, me);
    s = await computeScore(db(), me.co.id);
    expect(s.components.band!.lo).toBe(s.score);
    expect(s.components.band!.hi).toBeGreaterThanOrEqual(s.score);
    expect(s.components.band!.hi - s.components.band!.lo).toBeLessThan(widthBefore);
    expect(s.components.delivery).toMatchObject({ confirmed: 3, failures: 0, counterparties: 2, of: 60, onlyTakes: true });
    expect(s.components.delivery.alpha).toBeCloseTo(2 + 1 + 0.5 + 1, 3);
    expect(s.components.delivery.points).toBeGreaterThan(5);
    expect(s.score).toBe(11 + s.components.delivery.points);
    expect((await db().selectFrom("companies").select("score").where("id", "=", me.co.id).executeTakeFirstOrThrow()).score).toBe(s.score);
    // the score reads vouches only as confirmations of a line: a recommendation is praise, never points
    const src = readFileSync(join(process.cwd(), "src/modules/records/score.ts"), "utf8");
    expect(src).toContain(`.where("v.kind", "=", "confirmation")`);
    expect(src).not.toMatch(/"recommendation"/);
    expect(await tx((t) => recomputeScore(t, me.co.id, null))).toBe(s.score);
  });
});

describe("an operator-decided dispute", () => {
  it("a split decision raises no score, is not on the wall as counter-signed, and is not counted as a delivery (verify-CD MUST-2)", async () => {
    // design/08 §Disputes; 0024_decided_jobs
    await fields();
    const poster = await company(); const holder = await company();
    const op = await actorFor((await makePerson({ operator: true })).id);
    const before = await computeScore(db(), holder.co.id);
    const j = shows(await post({ title: "Disputed work", description: "", fieldId: "PR", price: "100000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: poster.actor }));
    expect((await acceptNow({ jobId: j.jobId }, { actor: holder.actor })).ok).toBe(true);
    const hold = (await holdForJob(j.jobId))!;
    await fundHold({ holdId: hold.id }, { actor: poster.actor });
    await confirmReceipt({ holdId: hold.id, reference: "R-REC" }, { actor: op });
    await deliver({ jobId: j.jobId }, { actor: holder.actor });
    await dispute({ jobId: j.jobId, reason: "Half the events are missing" }, { actor: poster.actor });
    expect((await decideDispute({ holdId: hold.id, decision: "split", payeeMinor: "60000", reason: "Six of ten criteria met" }, { actor: op })).ok).toBe(true);
    await recordRelease({ holdId: hold.id, reference: "TRF-REC" }, { actor: op });
    const after = await computeScore(db(), holder.co.id);
    expect(after.components.delivery).toMatchObject({ confirmed: 0, counterparties: 0, failures: 0 });
    expect(after.components.delivery.alpha).toBe(before.components.delivery.alpha);
    expect(after.score).toBe(before.score);
    expect((await computeScore(db(), poster.co.id)).components.paying.posted).toBe(0); // nor does it count as the poster paying
    for (const viewer of [null, poster.actor, holder.actor]) {
      const r = (await recordFor(holder.co.handle, viewer))!;
      expect(r.deliveries.map((d) => d.code)).not.toContain(j.code);
      expect(r.tallies.delivered).toBe(0);
    }
    expect((await recordSummary(holder.co.id)).confirmed).toBe(0);
    expect(await pinJob({ jobId: j.jobId }, { actor: holder.actor })).toMatchObject({ ok: false, code: "not-yours" });
  });
});

describe("demo work on a real record (24 E-8)", () => {
  it("a job posted by a demo company shows with its mark, counts toward no figure or score, and the counter-signer is named only to the two sides", async () => {
    await fields();
    const holder = await company(); const realPoster = await company(); const demoPoster = await company(); const stranger = await company();
    await db().updateTable("persons").set({ name: "Sam Signer" }).where("id", "=", realPoster.p.id).execute();
    const real = await settle(realPoster, holder);
    const before = await computeScore(db(), holder.co.id);
    await db().updateTable("companies").set({ demo: true }).where("id", "=", demoPoster.co.id).execute();
    const fake = await settle(demoPoster, holder, "250000");
    const after = await computeScore(db(), holder.co.id);
    expect(after.components.delivery).toMatchObject({ confirmed: before.components.delivery.confirmed, counterparties: before.components.delivery.counterparties });
    const pub = (await recordFor(holder.co.handle, null))!;
    expect(pub.deliveries.find((d) => d.code === fake.code)).toMatchObject({ demo: true });
    expect(pub.deliveries.find((d) => d.code === real.code)).toMatchObject({ demo: false, signed_by: `Company ${realPoster.co.handle}` }); // the company, not the person
    expect(pub.deliveriesTotal).toBe(1); expect(pub.tallies).toMatchObject({ delivered: 1, accepted: 1 });
    expect(pub.concentration).toBe(1);
    expect((await recordFor(holder.co.handle, stranger.actor))!.deliveries.find((d) => d.code === real.code)!.signed_by).toBe(`Company ${realPoster.co.handle}`);
    expect((await recordFor(holder.co.handle, realPoster.actor))!.deliveries.find((d) => d.code === real.code)!.signed_by).toBe("Sam Signer");
    expect((await recordFor(holder.co.handle, holder.actor))!.deliveries.find((d) => d.code === real.code)!.signed_by).toBe("Sam Signer");
    expect((await recordSummary(holder.co.id)).confirmed).toBe(1);
  });
});

describe("a demo company's licence confirmation (26 C-3)", () => {
  it("is refused for a real company's licence; one already on file is marked and never counts toward the real company's score or licence gate", async () => {
    const me = await company(); const demo = await company();
    await db().updateTable("companies").set({ demo: true }).where("id", "=", demo.co.id).execute();
    const lic = shows(await declareLicence({ kind: "sra", number: "C3-1" }, { actor: me.actor }));
    expect(await confirmLicence({ licenceId: lic.licenceId }, { actor: demo.actor })).toMatchObject({ ok: false, code: "demo-confirmer" });
    // a row written before the refusal (the seed did so): marked, and not counted
    await db().updateTable("licences").set({ confirmed_at: new Date(), confirmed_by_person_id: demo.p.id, confirmed_by_company_id: demo.co.id }).where("id", "=", lic.licenceId).execute();
    expect((await computeScore(db(), me.co.id)).components.identity.licence).toBe(false); // rules 6: only the register marks a licence (design/56)
    expect((await trustOf(db(), me.p.id, me.co.id)).licences).toEqual([]);
    expect((await recordFor(me.co.handle, null))!.licences[0]).toMatchObject({ confirmed_by_demo: true });
    // a real outsider's confirmation counts
    const other = shows(await declareLicence({ kind: "fca", number: "C3-2" }, { actor: me.actor }));
    await fields(); const outsider = await company(); await settle(me, outsider); // a confirmer has worked with them (Milestones p1 §5)
    expect((await confirmLicence({ licenceId: other.licenceId }, { actor: outsider.actor })).ok).toBe(true);
    expect((await computeScore(db(), me.co.id, 5)).components.profile!.grounds.licence).toBe(true); // counted under the rules before 6
    expect((await computeScore(db(), me.co.id)).components.identity.licence).toBe(false); // and under rules 6 only the register marks it
    expect((await trustOf(db(), me.p.id, me.co.id)).licences).toEqual(["fca"]);
  });
});

describe("a rule change is its own history row, never blamed on a job (27 R-3)", () => {
  it("the first count after a rule changed splits the move: the job's points to the job, the rule's to a recount that says why", async () => {
    await fields();
    const me = await company(); const demo = await company(); const poster = await company({ verified: true });
    await db().updateTable("companies").set({ demo: true }).where("id", "=", demo.co.id).execute();
    const lic = shows(await declareLicence({ kind: "sra", number: "R3-1" }, { actor: me.actor }));
    await db().updateTable("licences").set({ confirmed_at: new Date(), confirmed_by_person_id: demo.p.id, confirmed_by_company_id: demo.co.id }).where("id", "=", lic.licenceId).execute();
    // as it stood before 26 C-3: counted under rules 1 (no rules key), the demo confirmation worth a profile ground
    const { rules: _r, ...was } = (await computeScore(db(), me.co.id, 1)).components; void _r;
    const old = (await computeScore(db(), me.co.id, 1)).score;
    const now = (await computeScore(db(), me.co.id)).score;
    expect(old - now).toBeGreaterThan(0); // the demo confirmation no longer counts, and since rules 6 nothing said does
    await db().updateTable("companies").set({ score: old, score_components: JSON.stringify(was) }).where("id", "=", me.co.id).execute();
    await db().insertInto("score_history").values({ id: crypto.randomUUID(), company_id: me.co.id, score: old, components: JSON.stringify(was), cause_event_id: null, at: new Date(Date.now() - 60_000) }).execute();
    const j = await settle(poster, me);
    const view = (await recordFor(me.co.handle, me.actor))!;
    const h = view.scoreHistory; // newest first
    const recount = h.find((x) => x.components.recomputed);
    expect(recount).toMatchObject({ cause_name: null, components: { recomputed: changesSince(1), rules: SCORE_RULES } });
    expect(changesSince(1)).toMatch(/^a demonstration company's confirmation no longer counts; a verified company's/); // every rule crossed, in order
    const i = h.indexOf(recount!);
    expect(recount!.score - h[i + 1]!.score).toBeLessThan(0); // the rules' share, never the job's
    const job = h.find((x) => x.cause_name === "job.confirmed" && (x.cause_data as { code?: string }).code === j.code)!;
    expect(job).toBeTruthy();
    expect(job.score - h[h.indexOf(job) + 1]!.score).toBeGreaterThan(0); // confirming work only adds
    expect(job.components.rules ?? 1).toBe(1); // the job's own points, counted under the rules it had
    expect((await db().selectFrom("companies").select("score").where("id", "=", me.co.id).executeTakeFirstOrThrow()).score).toBe(h[0]!.score);
    // counted under the new rules now: the next move is one row again
    const before = h.length;
    await settle(poster, me);
    const after = (await recordFor(me.co.handle, me.actor))!.scoreHistory;
    expect(after.length - before).toBeLessThanOrEqual(1);
    expect(after.filter((x) => x.components.recomputed).length).toBe(1);
  });
});

describe("a new record", () => {
  it("counts the confirmed email the moment the code is entered, with history naming the cause", async () => {
    // @spec §A company record · 2, U6; usability pass 2026-10-17: a new record read 0 / "not counted" after confirming
    const handle = `nr${crypto.randomUUID().slice(-8)}`;
    const out = await joinPantara({ acceptTerms: true, email: `${handle}@example.test`, password: "a-long-enough-password-1", handle, companyName: "New Record Co", personName: "Test Person", device: { ua: "test", ip: `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250) + 1}`, country: null } }, { actor: null });
    if (!out.ok || !out.shows || !("sessionToken" in out.shows)) throw new Error(`join failed: ${JSON.stringify(out)}`);
    const { personId, sessionToken } = out.shows;
    await verifyEmail({ code: (await lastCodeFor(personId, "verify"))! }, { actor: (await actorForToken(sessionToken))! });
    const made = await createCompany({ kind: "company", name: "New Record Co", handle: `${handle}co` }, { actor: (await actorForToken(sessionToken))! }); // the record comes after the code now (Kirill 2026-10-21, stage 3)
    if (!made.ok) throw new Error(`create failed: ${JSON.stringify(made)}`);
    const companyId = (await db().selectFrom("memberships").select("company_id").where("person_id", "=", personId).executeTakeFirstOrThrow()).company_id;
    const co = await db().selectFrom("companies").select(["score", "score_components"]).where("id", "=", companyId).executeTakeFirstOrThrow();
    expect(co.score).toBe(5); // rules 6: a confirmed email is 5 of the 25 checked officially
    expect((co.score_components as { identity?: { emailProven: boolean } }).identity?.emailProven).toBe(true);
    const hist = await db().selectFrom("score_history as h").innerJoin("events as e", "e.id", "h.cause_event_id").select(["h.score", "e.name"]).where("h.company_id", "=", companyId).execute();
    expect(hist).toEqual([{ score: 5, name: "company.created" }]);
  });
});

describe("images taken in (25 I-5)", () => {
  const make = (w: number, h: number) => (loadSharp() as any)({ create: { width: w, height: h, channels: 3, background: "#c04020" } });

  it("are decoded and written afresh: metadata (EXIF GPS, camera) is gone, bytes glued on are gone, and a file that is not an image is refused", async () => {
    expect(loadSharp()).not.toBeNull(); // shipped with Next
    const me = await company();
    const exif: Buffer = await make(40, 20).jpeg().withExif({ IFD0: { Make: "CamCo R25X", Copyright: "serial 0042" } }).toBuffer();
    expect(exif.includes("CamCo R25X")).toBe(true);
    const out = shows(await uploadImage({ kind: "photo", file: exif }, { actor: me.actor }));
    const row = await db().selectFrom("files").selectAll().where("id", "=", out.fileId).executeTakeFirstOrThrow();
    const stored = await storage().get(row.storage_key);
    expect(row.mime).toBe("image/jpeg");
    expect(stored.includes("CamCo R25X")).toBe(false);
    expect(stored.includes("serial 0042")).toBe(false);
    expect(imageSize(stored, "image/jpeg")).toEqual({ width: 40, height: 20 });
    expect(Number(row.bytes)).toBe(stored.length);
    const poly = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from("<html><script>alert(1)</script></html>".repeat(4))]);
    expect(await uploadImage({ kind: "photo", file: poly }, { actor: me.actor })).toMatchObject({ ok: false, code: "file-type", says: expect.stringContaining("could not be read") });
    const tail = Buffer.concat([await make(8, 8).png().toBuffer(), Buffer.from("<script>alert(1)</script>")]);
    const kept = shows(await uploadImage({ kind: "logo", file: tail }, { actor: me.actor }));
    const keptRow = await db().selectFrom("files").select("storage_key").where("id", "=", kept.fileId).executeTakeFirstOrThrow();
    expect((await storage().get(keptRow.storage_key)).includes("<script>")).toBe(false);
  });

  it("over 8000 pixels a side is refused before decoding, with the size in words, whether or not sharp is installed", async () => {
    const me = await company();
    const wide: Buffer = await make(MAX_IMAGE_SIDE + 1, 4).png().toBuffer();
    expect(await uploadImage({ kind: "photo", file: wide }, { actor: me.actor })).toMatchObject({ ok: false, code: "file-too-big", says: expect.stringContaining(`${MAX_IMAGE_SIDE + 1} × 4`) });
    setSharpForTests(null); // the structural check that stands in without sharp
    try {
      expect(await uploadImage({ kind: "photo", file: wide }, { actor: me.actor })).toMatchObject({ ok: false, code: "file-too-big" });
      const poly = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from("<html>".repeat(20))]);
      expect(await uploadImage({ kind: "photo", file: poly }, { actor: me.actor })).toMatchObject({ ok: false, code: "file-type" });
      expect((await uploadImage({ kind: "photo", file: PNG }, { actor: me.actor })).ok).toBe(true);
    } finally { setSharpForTests(undefined); }
  });
});

describe("images taken in without holding the DB (28 K-2, K-9)", () => {
  /** A stand-in for sharp that counts encodes and how many run at once. */
  function fakeSharp(ms = 20) {
    const seen = { encodes: 0, now: 0, most: 0 };
    const img: any = { metadata: async () => ({ width: 1, height: 1 }), autoOrient: () => img, png: () => img, jpeg: () => img, webp: () => img,
      toBuffer: async () => { seen.encodes++; seen.now++; seen.most = Math.max(seen.most, seen.now); await new Promise((r) => setTimeout(r, ms)); seen.now--; return Buffer.from(PNG); } };
    return { fn: (() => img) as any, seen };
  }

  it("an upload's image is encoded once, before the act's transaction, and no more than a few at once in the process", async () => {
    const me = await company();
    const f = fakeSharp();
    setSharpForTests(f.fn);
    try {
      shows(await uploadImage({ kind: "logo", file: PNG }, { actor: me.actor }));
      expect(f.seen.encodes).toBe(1); // prepared before the transaction; takeFile did not encode it again
      await Promise.all(Array.from({ length: 6 }, () => reencodeImage(PNG, "image/png")));
      expect(f.seen.most).toBeLessThanOrEqual(IMAGE_JOBS);
      expect(f.seen.encodes).toBe(7);
    } finally { setSharpForTests(undefined); }
  });

  it("uploads are capped at 20 an hour a person, documents and images together", async () => {
    const me = await company();
    for (let i = 0; i < 20; i++) shows(await uploadDocument({ kind: "certificate", title: `Cert ${i}`, file: PDF }, { actor: me.actor }));
    expect(await uploadDocument({ kind: "certificate", title: "One more", file: PDF }, { actor: me.actor })).toMatchObject({ ok: false, code: "rate-limited" });
    expect(await uploadImage({ kind: "logo", file: PNG }, { actor: me.actor })).toMatchObject({ ok: false, code: "rate-limited" });
  });

  it("without sharp, production refuses an image in words rather than keep it as sent; a PDF is still taken", async () => {
    const me = await company();
    setSharpForTests(null, true);
    try {
      expect(await uploadImage({ kind: "photo", file: PNG }, { actor: me.actor })).toMatchObject({ ok: false, code: "images-off", says: expect.stringContaining("Images cannot be taken right now") });
      expect((await uploadDocument({ kind: "certificate", title: "Cert", file: PDF }, { actor: me.actor })).ok).toBe(true);
    } finally { setSharpForTests(undefined); }
  });
});

describe("record looks: unpin, unhide, personal profiles (26 Q-24)", () => {
  it("unpin and unhide remove only the company's own row and say so; personal profiles toggle; a viewer is refused each", async () => {
    // @spec §How a record looks · 2, 3; GUIDELINES §66
    await fields();
    const poster = await company(); const me = await company(); const other = await company();
    const j = await settle(poster, me);
    const viewer = await actorFor(me.p.id, me.co.id, "viewer");
    for (const o of [await unpinJob({ jobId: j.jobId }, { actor: viewer }), await unhideJob({ jobId: j.jobId }, { actor: viewer }), await attachPersonalProfile({ on: true }, { actor: viewer })])
      expect(o).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await pinJob({ jobId: j.jobId }, { actor: me.actor })).ok).toBe(true);
    expect(await unpinJob({ jobId: j.jobId }, { actor: other.actor })).toMatchObject({ ok: true }); // another company's unpin touches only its own rows
    expect(await db().selectFrom("record_pins").select("job_id").where("company_id", "=", me.co.id).execute()).toHaveLength(1);
    expect(await unpinJob({ jobId: j.jobId }, { actor: me.actor })).toMatchObject({ ok: true, says: "Unpinned." });
    expect(await db().selectFrom("record_pins").select("job_id").where("company_id", "=", me.co.id).execute()).toHaveLength(0);
    expect((await hideJob({ jobId: j.jobId }, { actor: me.actor })).ok).toBe(true);
    expect(await unhideJob({ jobId: j.jobId }, { actor: me.actor })).toMatchObject({ ok: true, says: "Shown again." });
    expect(await db().selectFrom("record_hidden_jobs").select("job_id").where("company_id", "=", me.co.id).execute()).toHaveLength(0);
    expect(await attachPersonalProfile({ on: true }, { actor: me.actor })).toMatchObject({ ok: true, says: "Personal profiles are shown alongside the company record." });
    expect((await db().selectFrom("companies").select("personal_profile_attached").where("id", "=", me.co.id).executeTakeFirstOrThrow()).personal_profile_attached).toBe(true);
    expect(await attachPersonalProfile({ on: false }, { actor: me.actor })).toMatchObject({ ok: true, says: "Personal profiles are kept separate." });
    expect((await db().selectFrom("companies").select("personal_profile_attached").where("id", "=", me.co.id).executeTakeFirstOrThrow()).personal_profile_attached).toBe(false);
    const ev = await db().selectFrom("events").select("data").where("subject_id", "=", me.co.id).where("name", "=", "record.changed").execute();
    expect(ev.map((e) => Object.keys(e.data as object)[0])).toEqual(expect.arrayContaining(["unpinned", "unhidden", "personalProfileAttached"]));
  });
});

describe("the score's words agree with its figures (26 V-14)", () => {
  it("a job the company posted is told as one it posted, never as work confirmed for it; paying under three says it scores from the third", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    await settle(poster, holder);
    const mine = (await recordFor(poster.co.handle, poster.actor))!;
    const cause = mine.scoreHistory.find((h) => h.cause_name === "job.confirmed");
    expect(cause).toBeTruthy();
    expect(causeFor(cause!.cause_name!, cause!.cause_data, mine.company.id)).toBe("a job they posted, confirmed by both sides");
    expect(mine.score!.components!.delivery.confirmed).toBe(0); // nothing they did was confirmed: the cause line must not say so
    const theirs = (await recordFor(holder.co.handle, holder.actor))!;
    const hc = theirs.scoreHistory.find((h) => h.cause_name === "job.confirmed")!;
    expect(causeFor(hc.cause_name!, hc.cause_data, theirs.company.id)).toBe("a job they did, confirmed by both sides");
    const paying = scoreParts(mine.score!.components!, mine.company.kind).parts.find((p) => p.key === "paying")!;
    expect(paying.pts).toBe(0);
    expect(paying.facts[0]!.label).toMatch(/scores from the third \(2 to go\)$/);
  });

  it("a credential marks a licence a demonstration company confirmed as not counted, as the record does (27 S-11)", async () => {
    // @spec §A company record L63, L78 × DEVIATIONS 2026-10-18
    await fields();
    const me = await company(); const real = await company(); const demo = await company();
    await db().updateTable("companies").set({ demo: true }).where("id", "=", demo.co.id).execute();
    await db().insertInto("licences").values([
      { id: crypto.randomUUID(), company_id: me.co.id, kind: "sra", number: "SRA-REAL", confirmed_at: new Date(), confirmed_by_person_id: real.p.id, confirmed_by_company_id: real.co.id },
      { id: crypto.randomUUID(), company_id: me.co.id, kind: "fca", number: "FCA-DEMO", confirmed_at: new Date(), confirmed_by_person_id: demo.p.id, confirmed_by_company_id: demo.co.id },
    ]).execute();
    const c = shows(await makeCredential({ fields: ["name", "licences"] }, { actor: me.actor }));
    expect([...(await credentialByToken(c.token))!.facts.licences!].sort()).toEqual(["FCA FCA-DEMO · a demonstration company's confirmation, not counted", "SRA SRA-REAL"]);
  });
});

describe("the poster's score on the wall", () => {
  it("is read as each poster shows it: a score kept to members is none for a stranger, the figure for a member", async () => {
    const { posterScores } = await import("../record-queries");
    const shown = await company(); const kept = await company(); const member = await company();
    await db().updateTable("companies").set({ score: 61 }).where("id", "=", shown.co.id).execute();
    await db().updateTable("companies").set({ score: 47, score_audience: "members" }).where("id", "=", kept.co.id).execute();
    const stranger = await posterScores(null, [shown.co.handle, kept.co.handle, shown.co.handle]);
    expect(stranger.get(shown.co.handle)).toBe(61);
    expect(stranger.get(kept.co.handle)).toBeNull();
    expect((await posterScores(member.actor, [kept.co.handle])).get(kept.co.handle)).toBe(47);
    expect((await posterScores(null, [])).size).toBe(0);
  });
});

describe("record looks follow what the company set (QA W3)", () => {
  it("the record draws its sections in the stored order, a switched-off one only for the company itself (W3-4)", async () => {
    // @spec §How a record looks · 1, U1
    const me = await company();
    await setSections({ sections: [{ section: "vouches", shown: true }, { section: "documents", shown: true }, { section: "deliveries", shown: true }, { section: "about", shown: false }, { section: "people", shown: true }] }, { actor: me.actor });
    expect(drawnSections((await recordFor(me.co.handle, null))!.sections, false)).toEqual(["vouches", "documents", "deliveries", "people"]);
    expect(drawnSections((await recordFor(me.co.handle, me.actor))!.sections, true)).toEqual(["vouches", "documents", "deliveries", "about", "people"]);
  });

  it("a pin after an unpin takes a position no other pin has (W3-10a)", async () => {
    await fields();
    const poster = await company(); const me = await company();
    const [a, b, c] = [await settle(poster, me), await settle(poster, me), await settle(poster, me)];
    for (const j of [a, b]) expect((await pinJob({ jobId: j.jobId }, { actor: me.actor })).ok).toBe(true);
    await unpinJob({ jobId: a.jobId }, { actor: me.actor });
    expect((await pinJob({ jobId: c.jobId }, { actor: me.actor })).ok).toBe(true);
    const pins = await db().selectFrom("record_pins").select(["job_id", "position"]).where("company_id", "=", me.co.id).orderBy("position").execute();
    expect(new Set(pins.map((p) => p.position)).size).toBe(2);
    expect(pins.at(-1)!.job_id).toBe(c.jobId);
    const more = [await settle(poster, me), await settle(poster, me), await settle(poster, me), await settle(poster, me), await settle(poster, me)];
    const ok = (await Promise.all(more.map((j) => pinJob({ jobId: j.jobId }, { actor: me.actor })))).filter((o) => o.ok).length;
    const after = (await db().selectFrom("record_pins").select("position").where("company_id", "=", me.co.id).execute()).map((p) => p.position);
    expect([ok, after.length, new Set(after).size]).toEqual([3, 5, 5]); // pins at once still stop at five, each in its own place
  });

  it("revoking a credential that is another company's or already revoked is refused, with no event (W3-10b)", async () => {
    const me = await company(); const other = await company();
    const c = shows(await makeCredential({ fields: ["name"] }, { actor: me.actor }));
    expect(await revokeCredential({ credentialId: c.credentialId }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await revokeCredential({ credentialId: c.credentialId }, { actor: me.actor })).ok).toBe(true);
    expect(await revokeCredential({ credentialId: c.credentialId }, { actor: me.actor })).toMatchObject({ ok: false, code: "already-revoked" });
    const ev = await db().selectFrom("events").select("subject_id").where("name", "=", "credential.revoked").where("data", "@>", JSON.stringify({ credentialId: c.credentialId })).execute();
    expect(ev.map((e) => e.subject_id)).toEqual([me.co.id]);
  });

  it("the score is recounted when a colleague with a passed identity check joins, and again when removed or when they leave (W3-5)", async () => {
    // @spec §A company record · U6
    const me = await company({ checked: false });
    const colleague = await makePerson();
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: colleague.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    await tx((t) => recomputeScore(t, me.co.id, null)); // counted once before anyone joins
    const score = async () => (await db().selectFrom("companies").select("score").where("id", "=", me.co.id).executeTakeFirstOrThrow()).score;
    const rows = async () => (await db().selectFrom("score_history").select("id").where("company_id", "=", me.co.id).execute()).length;
    const [s0, h0] = [await score(), await rows()];
    shows(await inviteMember({ email: colleague.email, role: "manager" }, { actor: me.actor }));
    const mail = await db().selectFrom("mail_outbox").select("data").where("template", "=", "member-invite").where("to_email", "=", colleague.email).executeTakeFirstOrThrow();
    expect((await acceptInvite({ token: (mail.data as { token: string }).token }, { actor: await actorFor(colleague.id) })).ok).toBe(true);
    const [s1, h1] = [await score(), await rows()];
    expect(s1).toBeGreaterThan(s0!); expect(h1).toBe(h0 + 1);
    expect((await removeMember({ personId: colleague.id }, { actor: me.actor })).ok).toBe(true);
    expect(await score()).toBe(s0); expect(await rows()).toBe(h1 + 1);
    await db().updateTable("memberships").set({ removed_at: null }).where("person_id", "=", colleague.id).where("company_id", "=", me.co.id).execute();
    await tx((t) => recomputeScore(t, me.co.id, null)); // back on, counted
    const h2 = await rows();
    expect((await leaveCompany({}, { actor: await actorFor(colleague.id, me.co.id, "manager") })).ok).toBe(true);
    expect(await score()).toBe(s0); expect(await rows()).toBe(h2 + 1);
  });
});
