// The Trust Score in four parts, with deductions (Checklist 69-71; design/56): each part and its cap, the repeat-client decay, every
// deduction, nothing said counting, and one score everywhere.
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { db, tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import "../events";
import "../jobs";
import "@/modules/vouches/events";
import { computeScore, PARTS, CHECKED, DEDUCT, CONDUCT, SCORE_RULES } from "../score";
import { recomputeScore } from "../acts/score";
import { recordFor, recordSummary } from "../queries";
import { ScoreExplained } from "../ui/record/Score";
import { ownerScore } from "@/modules/projects/project-queries";
import { trustScoreOf } from "@/core/score-read";
import { credentialLines } from "../credential-lines";
import { addClaim } from "@/modules/vouches/acts/claims";
import { confirmClaim, recommend } from "@/modules/vouches/acts/vouch";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const passed = (row: { person_id?: string; company_id?: string; kind: string }) => db().insertInto("identity_checks").values({ id: crypto.randomUUID(), provider: "manual", state: "passed", checked_by: "test", checked_at: new Date(), ...row }).execute();
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
/** A company whose person passed the identity check and, unless `entity` is false, the company check: verified. */
async function company(opts: { entity?: boolean; email?: string; person?: boolean } = {}) {
  const p = await makePerson(opts.email ? { email: opts.email } : {}); const co = await makeCompany(p.id);
  if (opts.person !== false) await passed({ person_id: p.id, kind: "person" });
  if (opts.entity !== false) await passed({ company_id: co.id, kind: "entity" });
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Co = Awaited<ReturnType<typeof company>>;
const recount = (id: string) => tx((t) => recomputeScore(t, id, null));
const parts = async (id: string) => (await computeScore(db(), id)).components;
let n = 0;
/** A job `poster` posted and `holder` did, both sides ticked done; with `paid` its money released `days` after confirming. */
async function job(poster: Co, holder: Co, opts: { paid?: boolean; days?: number; state?: string } = {}) {
  await fields();
  const id = uuidv7(); const at = new Date(Date.now() - 5 * 86400_000);
  await db().insertInto("jobs").values({ id, code: `J-S${(++n).toString().padStart(4, "0")}${id.slice(-4)}`, company_id: poster.co.id, holder_company_id: holder.co.id, field_id: "PR", title: "Work", price: 1000n, currency: "GBP", state: opts.state ?? "confirmed", confirmed_at: at }).execute();
  if (opts.paid) await db().insertInto("holds").values({ id: uuidv7(), job_id: id, payer_company_id: poster.co.id, payee_company_id: holder.co.id, amount: 1000, currency: "GBP", rail: "manual", state: "released", held_at: at, released_at: new Date(at.getTime() + (opts.days ?? 1) * 86400_000) }).execute();
  return id;
}
const event = (name: string, subjectId: string, data: Record<string, unknown> = {}, actor: string | null = null, at = new Date()) =>
  db().insertInto("events").values({ id: uuidv7(), at, name, subject_type: "job", subject_id: subjectId, actor_person_id: actor, data: JSON.stringify(data) }).execute();

describe("checked officially (up to 25)", () => {
  it("email, identity, the company register, a work email at the company's own domain, a licence the register shows, a closed raise; nothing said counts", async () => {
    // @spec Checklist 69 · 1, 71
    const a = await company({ person: false, entity: false, email: "sam@acme-four.com" });
    expect((await parts(a.co.id)).identity.points).toBe(CHECKED.email);
    // what the company says about itself never counts: a description, a location, fields
    await db().updateTable("companies").set({ description: "We build careful, audited protocol software for exchanges.", location: "London" }).where("id", "=", a.co.id).execute();
    expect((await computeScore(db(), a.co.id)).score).toBe(CHECKED.email);
    await passed({ person_id: a.p.id, kind: "person" });
    await passed({ company_id: a.co.id, kind: "entity" });
    expect((await parts(a.co.id)).identity).toMatchObject({ points: CHECKED.email + CHECKED.identityCompany + CHECKED.entity, verified: true, workEmail: false });
    // the website's domain matches the confirmed email's: a work email at the company's own domain
    await db().updateTable("companies").set({ website: "https://www.acme-four.com/about" }).where("id", "=", a.co.id).execute();
    expect((await parts(a.co.id)).identity).toMatchObject({ workEmail: true, points: 19 });
    // a licence line counts only once the register marks it
    const lic = shows(await addClaim({ on: "company", kind: "licence", line: "FCA authorised, 123456" }, { actor: a.actor })).claimId;
    expect((await parts(a.co.id)).identity.licence).toBe(false);
    await db().updateTable("claims").set({ official_by: "register", official_ref: "FCA register 123456", official_at: new Date() }).where("id", "=", lic).execute();
    expect((await parts(a.co.id)).identity).toMatchObject({ licence: true, points: 22 });
    await passed({ company_id: a.co.id, kind: "raise_closed" });
    const c = await parts(a.co.id);
    expect(c.identity).toMatchObject({ raise: true, points: PARTS.checked });
    expect(c.rules).toBe(SCORE_RULES);
    expect(c.profile).toBeUndefined();
  });

  it("a personal mailbox is no work email, whatever the website says; an individual's identity check counts 10", async () => {
    // @spec Checklist 69 · 1
    const a = await company({ email: "sam@gmail.com", entity: false });
    await db().updateTable("companies").set({ website: "gmail.com", kind: "individual" }).where("id", "=", a.co.id).execute();
    expect((await parts(a.co.id)).identity).toMatchObject({ workEmail: false, points: CHECKED.email + CHECKED.identityIndividual, verified: true });
  });
});

describe("confirmed by clients (up to 40, or 60 for a member who only takes work)", () => {
  it("a repeat client's 2nd job counts half and the 3rd a third; an unverified client's job is shown and not counted", async () => {
    // @spec Checklist 69 · 2
    const holder = await company(); const repeat = await company(); const x = await company(); const y = await company();
    for (let i = 0; i < 3; i++) await job(repeat, holder);
    const c1 = await parts(holder.co.id);
    expect(c1.delivery.alpha).toBeCloseTo(2 + 1 + 1 / 2 + 1 / 3, 3);
    const t = (await computeScore(db(), holder.co.id)).trace;
    expect(t.delivery.map((d) => d.k)).toEqual([1, 2, 3]);
    const other = await company(); const spread = await company();
    for (const p of [x, y, other]) await job(p, spread);
    expect((await parts(spread.co.id)).delivery.alpha).toBe(5);
    expect((await parts(spread.co.id)).delivery.points).toBeGreaterThan(c1.delivery.points); // three clients count more than one client thrice
    const unverified = await company({ person: false, entity: false });
    await job(unverified, holder);
    expect((await parts(holder.co.id)).delivery).toMatchObject({ confirmed: 3, unverified: 1 });
  });

  it("only takes work: counts to 60; posts work (3 or more confirmed): counts to 40 and paying on time to 20; points never pass the cap", async () => {
    // @spec Checklist 69 · 2, 4
    const holder = await company();
    const clients = await Promise.all(Array.from({ length: 30 }, () => company()));
    for (const c of clients) await job(c, holder);
    const only = await parts(holder.co.id);
    expect(only.delivery).toMatchObject({ of: PARTS.clientsOnly, onlyTakes: true });
    expect(only.delivery.points).toBeGreaterThan(PARTS.clients);
    expect(only.delivery.points).toBeLessThanOrEqual(PARTS.clientsOnly);
    expect(only.paying.points).toBe(0);
    for (const c of clients.slice(0, 3)) await job(holder, c, { paid: true, days: 1 });
    const both = await parts(holder.co.id);
    expect(both.delivery).toMatchObject({ of: PARTS.clients, onlyTakes: false });
    expect(both.delivery.points).toBeLessThanOrEqual(PARTS.clients);
    expect(both.paying).toMatchObject({ points: PARTS.paying, onTime: 3, posted: 3, of: PARTS.paying });
  });

  it("paying on time is the share paid within 3 days, from the third", async () => {
    // @spec Checklist 69 · 4
    const poster = await company(); const w = await company();
    await job(poster, w, { paid: true, days: 1 }); await job(poster, w, { paid: true, days: 1 });
    expect((await parts(poster.co.id)).paying.points).toBe(0);
    await job(poster, w, { paid: true, days: 9 });
    expect((await parts(poster.co.id)).paying).toMatchObject({ points: Math.round(PARTS.paying * 2 / 3), onTime: 2, posted: 3 });
  });
});

describe("confirmed by people (up to 15)", () => {
  it("a line confirmed with a checkable link counts once, weighted by the voucher's score; a contact or an unchecked account counts nothing; capped at 15", async () => {
    // @spec Checklist 69 · 3, 87 · 1-3
    const me = await company(); const strong = await company(); const second = await company(); const unchecked = await company({ person: false }); const contact = await company();
    for (const v of [strong, second, unchecked]) await job(v, me); // a receipt between each voucher and me
    await db().updateTable("companies").set({ score: 100 }).where("id", "in", [strong.co.id, second.co.id, unchecked.co.id, contact.co.id]).execute();
    const line = shows(await addClaim({ kind: "role", line: "Head of sales at Acme", orgName: "Acme", fromYear: 2021, toYear: 2023 }, { actor: me.actor })).claimId;
    const before = (await parts(me.co.id)).people!.points;
    expect(before).toBe(0);
    shows(await confirmClaim({ claimId: line, howKnown: "I was their client at Acme" }, { actor: strong.actor }));
    expect((await parts(me.co.id)).people).toMatchObject({ points: 3, claims: 1 });
    // a second voucher on the same line: still once
    shows(await confirmClaim({ claimId: line, howKnown: "I worked beside them" }, { actor: second.actor }));
    expect((await parts(me.co.id)).people).toMatchObject({ points: 3, claims: 1 });
    // an account with no checks counts for nothing; a contact with no link is shown and not counted
    const l2 = shows(await addClaim({ kind: "work", line: "Built the Acme checkout" }, { actor: me.actor })).claimId;
    shows(await confirmClaim({ claimId: l2, howKnown: "I saw it" }, { actor: unchecked.actor }));
    const l3 = shows(await addClaim({ kind: "work", line: "Ran the Acme launch" }, { actor: me.actor })).claimId;
    const said = shows(await confirmClaim({ claimId: l3, howKnown: "A friend told me" }, { actor: contact.actor }));
    expect((await db().selectFrom("vouches").select("link").where("id", "=", said.vouchId).executeTakeFirstOrThrow()).link).toBeNull();
    expect((await parts(me.co.id)).people).toMatchObject({ points: 3, claims: 1, contacts: 1 });
    // a lower score counts less
    await db().updateTable("companies").set({ score: 20 }).where("id", "=", strong.co.id).execute();
    await db().updateTable("companies").set({ score: 20 }).where("id", "=", second.co.id).execute();
    expect((await parts(me.co.id)).people!.points).toBe(Math.round(3 * (0.25 + 0.75 * 0.2)));
    // six lines confirmed in full is 18: the part stops at 15
    await db().updateTable("companies").set({ score: 100 }).where("id", "in", [strong.co.id]).execute();
    for (let i = 0; i < 6; i++) {
      const id = shows(await addClaim({ kind: "work", line: `Shipped project ${i}` }, { actor: me.actor })).claimId;
      shows(await confirmClaim({ claimId: id, howKnown: "I paid for it" }, { actor: strong.actor }));
    }
    expect((await parts(me.co.id)).people!.points).toBe(PARTS.people);
  });

  it("recommendations and what a member says add nothing", async () => {
    // @spec Checklist 71, 86 · 2.3
    await fields();
    const me = await company(); const fan = await company();
    await job(fan, me);
    await recount(me.co.id);
    const was = (await computeScore(db(), me.co.id)).score;
    shows(await recommend({ toCompanyId: me.co.id, fieldId: "PR", body: "One of the best engineers I have worked with." }, { actor: fan.actor }));
    shows(await addClaim({ kind: "other", line: "Best protocol engineer in Europe" }, { actor: me.actor }));
    expect((await computeScore(db(), me.co.id)).score).toBe(was);
  });
});

describe("points off (Checklist 70)", () => {
  it("upheld reports 5 each to 20; withdrawn after asks 3 each; cancelled after approval 5 each; an unpaid invoice 5 each; a raise taken down 10; each capped", async () => {
    // @spec Checklist 70 · 1-5
    const co = await company(); const other = await company();
    const base = (await computeScore(db(), co.co.id)).score;
    // 1. upheld reports, one conversation once, at most 20
    await db().insertInto("reports").values(Array.from({ length: 5 }, () => ({ id: crypto.randomUUID(), kind: "conversation", subject_id: crypto.randomUUID(), by_company_id: other.co.id, by_person_id: other.p.id, reason: "Spam.", state: "decided", decision: "upheld", decision_reason: "Spam.", decided_at: new Date(), subject_company_id: co.co.id }))).execute();
    expect((await parts(co.co.id)).conduct).toMatchObject({ upheld: 5, points: -CONDUCT.most });
    await db().deleteFrom("reports").where("subject_company_id", "=", co.co.id).execute();
    // 2. a job withdrawn after another company asked to take it; one withdrawn with no ask takes nothing
    const asked = await job(co, other, { state: "withdrawn" });
    await db().insertInto("counter_offers").values({ id: uuidv7(), job_id: asked, by_company_id: other.co.id, by_person_id: other.p.id, price: null, currency: "GBP", deadline: null, created_at: new Date(Date.now() - 60_000) }).execute();
    await event("job.withdrawn", asked, { reason: "Changed my mind." }, co.p.id);
    const quiet = await job(co, other, { state: "withdrawn" });
    await event("job.withdrawn", quiet, { reason: "No longer needed." }, co.p.id);
    expect((await parts(co.co.id)).conduct).toMatchObject({ withdrawn: 1, points: -DEDUCT.withdrawn.each });
    // 3. cancelled alone after approving a worker; cancelled together takes nothing
    const alone = await job(co, other, { state: "withdrawn" }); await event("job.cancelled", alone, { by: "poster", posterCompanyId: co.co.id });
    const together = await job(co, other, { state: "withdrawn" }); await event("job.cancelled", together, { by: "both", posterCompanyId: co.co.id });
    expect((await parts(co.co.id)).conduct).toMatchObject({ cancelled: 1, points: -(DEDUCT.withdrawn.each + DEDUCT.cancelled.each) });
    // 4. an invoice past due and unpaid; paid, it stops
    const inv = uuidv7();
    await db().insertInto("invoices").values({ id: inv, number: `INV-T${inv.slice(-6)}`, job_id: alone, to_company_id: co.co.id, amount: 1000n, currency: "GBP", state: "issued", issued_at: new Date(), due_at: new Date(Date.now() - 86400_000) }).execute();
    expect((await parts(co.co.id)).conduct!.unpaid).toBe(1);
    // 5. a raise taken down for deceiving investors
    const raise = await job(co, other, { state: "withdrawn" }); await event("job.taken_down", raise, { reportId: crypto.randomUUID() });
    const c = await parts(co.co.id);
    expect(c.conduct).toMatchObject({ unpaid: 1, raises: 1, points: -(DEDUCT.withdrawn.each + DEDUCT.cancelled.each + DEDUCT.unpaid.each + DEDUCT.raise.each) });
    expect((await computeScore(db(), co.co.id)).score).toBe(Math.max(0, base + c.conduct!.points));
    await db().updateTable("invoices").set({ state: "paid", paid_at: new Date() }).where("id", "=", inv).execute();
    expect((await parts(co.co.id)).conduct!.unpaid).toBe(0);
    // each stops counting after a year
    await db().updateTable("events").set({ at: new Date(Date.now() - 400 * 86400_000) }).where("subject_id", "in", [asked, alone, raise]).execute();
    expect((await parts(co.co.id)).conduct!.points).toBe(0);
  });

  it("each deduction has its ceiling", async () => {
    // @spec Checklist 70
    const co = await company(); const other = await company();
    for (let i = 0; i < 8; i++) {
      const j = await job(co, other, { state: "withdrawn" });
      await db().insertInto("counter_offers").values({ id: uuidv7(), job_id: j, by_company_id: other.co.id, by_person_id: other.p.id, price: null, currency: "GBP", deadline: null, created_at: new Date(Date.now() - 60_000) }).execute();
      await event("job.withdrawn", j, {}, co.p.id);
      const k = await job(co, other, { state: "withdrawn" }); await event("job.cancelled", k, { by: "poster" });
    }
    expect((await parts(co.co.id)).conduct!.points).toBe(-(DEDUCT.withdrawn.most + DEDUCT.cancelled.most));
  });
});

describe("one score everywhere (Checklist 71)", () => {
  it("Home, the project head, Settings, the record and the credential print the same number, with each part and the jobs behind it", async () => {
    // @spec Checklist 71
    const holder = await company(); const client = await company();
    await job(client, holder); await job(client, holder);
    await recount(holder.co.id);
    const stored = (await db().selectFrom("companies").select("score").where("id", "=", holder.co.id).executeTakeFirstOrThrow()).score;
    expect(stored).toBeGreaterThan(0);
    const rec = (await recordFor(holder.co.handle, holder.actor))!;
    expect(rec.score!.value).toBe(stored);
    expect((await recordSummary(holder.co.id)).score).toBe(stored);
    expect(await ownerScore(holder.co.id, holder.actor)).toBe(stored);
    expect(await trustScoreOf(holder.co.id, null)).toBe(stored);
    const html = renderToStaticMarkup(createElement(ScoreExplained, { r: rec, tz: "UTC", own: true }));
    for (const w of ["Checked officially", "Confirmed by clients", "Confirmed by people", "Paying on time", "The jobs behind it"]) expect(html).toContain(w);
    expect(html).toContain("counts 1/2, the 2nd for this client");
    // the shareable credential says the same score and what it is made of
    const lines = credentialLines({ status: "valid", handle: holder.co.handle, name: "x", kind: "company", issuedAt: new Date(), expiresAt: null, checkedAt: new Date(), facts: { score: stored, scoreSelfStated: 0, scoreParts: { checked: rec.score!.components!.identity.points, said: 0, delivery: rec.score!.components!.delivery.points, people: 0, paying: 0, conduct: 0, supplied: 0 } } } as never);
    expect(lines[0]).toMatchObject({ label: "Score", value: `${stored} out of 100` });
    expect(lines[0]!.source).toContain("Nothing the company says about itself counts");
  });
});
