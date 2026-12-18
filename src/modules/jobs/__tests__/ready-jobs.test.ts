// @spec Checklist 52, 53, 54, 59 · design/53 · ready jobs: the readiness gate, the owner's tick, the access lines, Pantara AI's shortlist,
// its approval within the pot's limits, chasing, the delivery check, its release, and the 3-day automatic approval
import { describe, it, expect, beforeAll } from "vitest";
import { db, tx } from "@/core/db/client";
import { recordTerms } from "@/core/job-terms";
import { termsVersion } from "@/core/readiness";
import { post } from "../acts/post";
import { accept, decideCounterOffer } from "../acts/accept";
import { deliver, tickCriterion, dispute } from "../acts/move";
import { setAccess } from "../acts/access";
import { autoApprove, chase } from "../jobs";
import { readyPanelOf } from "../ready-queries";
import { shortlistOf } from "../shortlist-queries";
import { myAskOn } from "../ask-queries";
import "../events";
import { create } from "@/modules/projects/acts/project";
import { setPot } from "@/modules/projects/acts/pots";
import { buyWork, ASK_WINDOW_HOURS } from "@/modules/studio/buy-work";
import { undoAiAction } from "@/modules/agent/acts/undo";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

async function company(name?: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house", ...(name && { name }) });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const body = (over: Record<string, unknown> = {}) => ({ title: "Write the menu copy", description: "Five dishes, in our voice.", fieldId: "PR", price: "50000", currency: "GBP", deadline: new Date(Date.now() + 10 * 86400_000), criteria: [{ text: "Five dishes written" }, { text: "In our tone" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });
const brief = async (companyId: string, personId: string) => db().insertInto("business_notes").values([
  { id: crypto.randomUUID(), company_id: companyId, person_id: personId, kind: "fact", body: "A cafe in Leeds that bakes its own bread.", source: "owner" },
  { id: crypto.randomUUID(), company_id: companyId, person_id: personId, kind: "brand", body: "Warm, plain and short.", source: "owner" },
]).execute();

/** A job posted under the owner's tick, in a project with a pot: the shape Pantara AI buys work for. */
async function confirmedJob(o: { brief?: boolean; askAbove?: bigint; hold?: string } = {}) {
  const owner = await company("Kiln Cafe");
  if (o.brief !== false) await brief(owner.co.id, owner.p.id);
  const b = body({ paymentTerms: { hold: o.hold ?? "on_accept", kinds: ["fiat"], upfrontPct: 0 } });
  const j = shows(await post(b, { actor: owner.actor })) as { jobId: string; code: string };
  const project = shows(await create({ title: "Cafe in Leeds", jobIds: [j.jobId] }, { actor: owner.actor })) as { id: string };
  await setPot({ projectId: project.id, name: "Menu", sizeMinor: 500000n, currency: "GBP", period: "month", carryOver: false, askAboveMinor: o.askAbove ?? 100000n }, { actor: owner.actor });
  await tx((t) => recordTerms(t, { companyId: owner.co.id, kind: "post", jobId: j.jobId, byPersonId: owner.p.id, terms: { title: b.title, deliverables: b.description, criteria: b.criteria.map((c) => c.text), measures: [], price: b.price, currency: "GBP", deadline: null } }));
  return { owner, ...j, project };
}
const jobRow = (id: string) => db().selectFrom("jobs").select(["state", "holder_company_id", "code"]).where("id", "=", id).executeTakeFirstOrThrow();
const told = async (personId: string, kind: string) => (await db().selectFrom("notifications").select("body").where("person_id", "=", personId).where("kind", "=", kind).execute());
const aiActed = (companyId: string) => db().selectFrom("events").select(["id", "data"]).where("name", "=", "ai.acted").where("actor_company_id", "=", companyId).execute();
const agoHours = (h: number) => new Date(Date.now() - h * 3600_000);

describe("the readiness gate (Checklist 52)", () => {
  // @spec Checklist 52 · before anything reaches a person, it is ready: a brief from the business's memory
  it("a job posted under the owner's tick cannot reach a person while its brief is missing; once added, it can", async () => {
    const s = await confirmedJob({ brief: false });
    const a = await company("Halide");
    shows(await accept({ jobId: s.jobId }, { actor: a.actor }));
    const ask = (await myAskOn(s.jobId, a.co.id))!;
    const no = await decideCounterOffer({ offerId: ask, decision: "accept" }, { actor: s.owner.actor });
    expect(no).toMatchObject({ ok: false, code: "not-ready", says: expect.stringContaining("a brief on the business") });
    expect((await jobRow(s.jobId)).state).toBe("open");
    await brief(s.owner.co.id, s.owner.p.id);
    expect(await decideCounterOffer({ offerId: ask, decision: "accept" }, { actor: s.owner.actor })).toMatchObject({ ok: true });
    expect(await jobRow(s.jobId)).toMatchObject({ state: "accepted", holder_company_id: a.co.id });
  });
  it("a job from the job form shows its readiness but is the owner's own words, so it is not held back", async () => {
    const owner = await company(); const a = await company();
    const j = shows(await post(body(), { actor: owner.actor })) as { jobId: string };
    shows(await accept({ jobId: j.jobId }, { actor: a.actor }));
    expect(await decideCounterOffer({ offerId: (await myAskOn(j.jobId, a.co.id))!, decision: "accept" }, { actor: owner.actor })).toMatchObject({ ok: true });
  });
});

describe("the Ready to work panel (Checklist 53)", () => {
  // @spec Checklist 53 · after a worker is accepted, the job page shows the brief, draft, access, done list, price and deadline
  it("shows to the owner, and to the worker once they are accepted, never to anyone else", async () => {
    const s = await confirmedJob();
    const a = await company(); const outsider = await company();
    expect((await readyPanelOf(s.jobId, s.owner.actor))!.readiness.ready).toBe(true); // the owner sees it from posting
    shows(await accept({ jobId: s.jobId }, { actor: a.actor }));
    expect(await readyPanelOf(s.jobId, a.actor)).toBeNull(); // an ask is not a worker yet
    shows(await decideCounterOffer({ offerId: (await myAskOn(s.jobId, a.co.id))!, decision: "accept" }, { actor: s.owner.actor }));
    const mine = await readyPanelOf(s.jobId, s.owner.actor), theirs = await readyPanelOf(s.jobId, a.actor);
    expect(mine).toMatchObject({ side: "owner", criteria: ["Five dishes written", "In our tone"] });
    expect(theirs).toMatchObject({ side: "worker" });
    expect(theirs!.readiness.items.map((i) => i.key)).toEqual(["brief", "draft", "access", "done", "price", "deadline"]);
    expect(theirs!.facts.brief.about).toContain("A cafe in Leeds that bakes its own bread.");
    expect(theirs!.terms).toMatchObject({ kind: "post", byPersonId: s.owner.p.id });
    expect(await readyPanelOf(s.jobId, outsider.actor)).toBeNull();
    expect(await readyPanelOf(s.jobId, null)).toBeNull();
  });
  // @spec Checklist 52.3 · access: what the worker needs logins to, through connections or directly
  it("the owner says which access is given; the worker hears what was given; nobody else may set it", async () => {
    const s = await confirmedJob();
    const a = await company();
    shows(await accept({ jobId: s.jobId }, { actor: a.actor }));
    shows(await decideCounterOffer({ offerId: (await myAskOn(s.jobId, a.co.id))!, decision: "accept" }, { actor: s.owner.actor }));
    expect(await setAccess({ jobId: s.jobId, lines: [{ what: "Your website's admin or hosting login", given: true }] }, { actor: a.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await setAccess({ jobId: s.jobId, lines: [{ what: "Your website", given: true }, { what: "your website", given: false }] }, { actor: s.owner.actor })).toMatchObject({ ok: false, code: "input" });
    expect(await setAccess({ jobId: s.jobId, lines: [{ what: "Your website's admin or hosting login", given: false }, { what: "Your Google Business Profile", connector: "google", given: false }] }, { actor: s.owner.actor })).toMatchObject({ ok: true, says: "Saved. 2 still to give." });
    expect((await readyPanelOf(s.jobId, s.owner.actor))!.readiness.missing).toEqual(["Access"]);
    expect(await setAccess({ jobId: s.jobId, lines: [{ what: "Your website's admin or hosting login", given: true }, { what: "Your Google Business Profile", connector: "google", given: true }] }, { actor: s.owner.actor })).toMatchObject({ ok: true, says: "Saved: everything they need is given." });
    expect(await told(a.p.id, "job.access_set")).toEqual([{ body: "Your website's admin or hosting login · Your Google Business Profile" }]);
    expect((await readyPanelOf(s.jobId, a.actor))!.readiness.ready).toBe(true);
  });
});

describe("Pantara AI buys work (Checklist 59)", () => {
  // @spec Checklist 59.2 · shortlists who asks, with reasons from their records and links to the owner
  it("shortlists everyone who asks, the owner sees why; the askers do not", async () => {
    const s = await confirmedJob();
    const a = await company("Halide"); const b = await company("Newco");
    shows(await accept({ jobId: s.jobId }, { actor: a.actor }));
    shows(await accept({ jobId: s.jobId }, { actor: b.actor }));
    const list = await shortlistOf(s.jobId, s.owner.actor);
    expect(list.map((r) => r.rank)).toEqual([1, 2]);
    expect(list[0]!.name).toBe("Halide"); // equal records: the earlier ask first
    expect(list[0]!.reasons).toEqual(["New on Pantara: no confirmed work yet to go on"]);
    expect(await shortlistOf(s.jobId, a.actor)).toEqual([]);
  });
  // @spec Checklist 59.3 · approves within limits (pots); money held as the owner chose
  it("after a day of asks, approves its first pick inside the pot's per-item limit, in the owner's seat, and says so", async () => {
    const s = await confirmedJob({ askAbove: 100000n });
    const a = await company("Halide");
    shows(await accept({ jobId: s.jobId }, { actor: a.actor }));
    expect(await buyWork()).toMatchObject({ approved: [], asked: [] }); // the asks have not had their day
    await db().updateTable("counter_offers").set({ created_at: agoHours(ASK_WINDOW_HOURS + 1) }).where("job_id", "=", s.jobId).execute();
    expect((await buyWork()).approved).toEqual([s.code]);
    expect(await jobRow(s.jobId)).toMatchObject({ state: "accepted", holder_company_id: a.co.id });
    expect((await told(s.owner.p.id, "job.ai_approved"))[0]!.body).toMatch(/^Halide: New on Pantara.*within your pot's limit/);
  });
  // @spec Checklist 59.3 · above the limit, Pantara asks the owner once with its pick and why
  it("above the pot's per-item limit, or not ready, it asks the owner once and approves nobody", async () => {
    const s = await confirmedJob({ askAbove: 1000n });
    const a = await company("Halide");
    shows(await accept({ jobId: s.jobId }, { actor: a.actor }));
    await db().updateTable("counter_offers").set({ created_at: agoHours(ASK_WINDOW_HOURS + 1) }).where("job_id", "=", s.jobId).execute();
    expect(await buyWork()).toMatchObject({ approved: [], asked: [s.code] });
    expect(await buyWork()).toMatchObject({ approved: [], asked: [] }); // once
    expect((await jobRow(s.jobId)).state).toBe("open");
    expect((await told(s.owner.p.id, "job.ai_asked"))[0]!.body).toContain("It asks you because: £560 with Pantara's fee is above the £10 it may spend per item from Menu");
    const outside = await confirmedJob({ hold: "none" }); // paid outside Pantara: the owner's own choice, never Pantara AI's
    shows(await accept({ jobId: outside.jobId }, { actor: a.actor }));
    await db().updateTable("counter_offers").set({ created_at: agoHours(ASK_WINDOW_HOURS + 1) }).where("job_id", "=", outside.jobId).execute();
    expect((await buyWork()).asked).toEqual([outside.code]);
    expect((await told(outside.owner.p.id, "job.ai_asked"))[0]!.body).toContain("a fixed price, held");
  });
  // @spec Checklist 59.3, design/53 "Otherwise it asks the owner once" (QA 18 Dec E-RDY3) · a seat that may no longer approve asks the owner
  it("when the person who ticked the terms is now a viewer, it asks the owner once, saying why, instead of skipping every pass", async () => {
    const s = await confirmedJob({ askAbove: 100000n });
    const other = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), company_id: s.owner.co.id, person_id: other.id, role: "owner" }).execute();
    await db().updateTable("memberships").set({ role: "viewer" }).where("company_id", "=", s.owner.co.id).where("person_id", "=", s.owner.p.id).execute();
    const a = await company("Halide");
    shows(await accept({ jobId: s.jobId }, { actor: a.actor }));
    await db().updateTable("counter_offers").set({ created_at: agoHours(ASK_WINDOW_HOURS + 1) }).where("job_id", "=", s.jobId).execute();
    expect(await buyWork()).toMatchObject({ approved: [], asked: [s.code] });
    expect(await buyWork()).toMatchObject({ approved: [], asked: [] });
    expect((await told(other.id, "job.ai_asked"))[0]!.body).toContain("It asks you because: The person who confirmed this job can no longer approve it.");
  });
  // @spec Checklist P5 62, 59.3 (QA 18 Dec E-AG2) · its approval is logged with the pot rule that allowed it, undone only before money is held
  it("logs its approval once with the pot's rule; the undo cancels it while no money is held, and is refused once it is", async () => {
    const s = await confirmedJob({ askAbove: 100000n });
    const a = await company("Halide");
    shows(await accept({ jobId: s.jobId }, { actor: a.actor }));
    await db().updateTable("counter_offers").set({ created_at: agoHours(ASK_WINDOW_HOURS + 1) }).where("job_id", "=", s.jobId).execute();
    expect((await buyWork()).approved).toEqual([s.code]);
    const rows = await aiActed(s.owner.co.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.data).toMatchObject({ act: "jobs.decideCounterOffer", allowed: { by: "rule", rule: "Within the pot Menu: up to £1,000 per item without asking" }, undo: { act: "jobs.cancel" } });
    await db().insertInto("holds").values({ id: crypto.randomUUID(), job_id: s.jobId, payer_company_id: s.owner.co.id, amount: 50000n, currency: "GBP", rail: "manual", state: "held" }).execute();
    expect(await undoAiAction({ actionId: rows[0]!.id }, { actor: s.owner.actor })).toMatchObject({ ok: false, says: expect.stringContaining("The money is held now") });
    await db().updateTable("holds").set({ state: "pending" }).where("job_id", "=", s.jobId).execute();
    shows(await undoAiAction({ actionId: rows[0]!.id }, { actor: s.owner.actor }));
    expect((await jobRow(s.jobId)).state).toBe("withdrawn");
  });
  // @spec Checklist 59.4 · chases progress
  it("chases once at each point: halfway to the deadline and a day before it", async () => {
    const s = await confirmedJob();
    const a = await company();
    shows(await accept({ jobId: s.jobId }, { actor: a.actor }));
    shows(await decideCounterOffer({ offerId: (await myAskOn(s.jobId, a.co.id))!, decision: "accept" }, { actor: s.owner.actor }));
    await db().updateTable("jobs").set({ accepted_at: agoHours(24 * 6), deadline: new Date(Date.now() + 4 * 86400_000) }).where("id", "=", s.jobId).execute();
    await db().updateTable("holds").set({ state: "held" }).where("job_id", "=", s.jobId).execute();
    expect(await chase()).toBe(1);
    expect(await chase()).toBe(0);
    expect(await told(a.p.id, "job.chased.halfway")).toHaveLength(1);
    await db().updateTable("jobs").set({ deadline: new Date(Date.now() + 12 * 3600_000) }).where("id", "=", s.jobId).execute();
    expect(await chase()).toBe(1);
    expect(await told(a.p.id, "job.chased.due_soon")).toHaveLength(1);
    expect(await chase()).toBe(0);
  });
  // @spec Checklist 59.4, 59.5 · checks the delivery; releases when the checks pass within limits, else asks the owner
  it("checks a delivery; a pass within the limit is confirmed on the owner's side, marked as Pantara AI's", async () => {
    const s = await confirmedJob({ hold: "none" });
    const a = await company();
    shows(await accept({ jobId: s.jobId }, { actor: a.actor }));
    shows(await decideCounterOffer({ offerId: (await myAskOn(s.jobId, a.co.id))!, decision: "accept" }, { actor: s.owner.actor }));
    shows(await tickCriterion({ jobId: s.jobId, criterion: 0, on: true }, { actor: a.actor }));
    shows(await tickCriterion({ jobId: s.jobId, criterion: 1, on: true }, { actor: a.actor }));
    shows(await deliver({ jobId: s.jobId, note: "All five dishes.", link: "https://example.test/menu" }, { actor: a.actor }));
    const [checked] = await told(s.owner.p.id, "job.delivery_checked");
    expect(checked!.body).toMatch(/^Every check passed\. They ticked 2 of 2 checks\. It came with a link and a note\. Delivered on time\./);
    expect((await buyWork()).released).toEqual([s.code]);
    expect((await aiActed(s.owner.co.id)).map((r) => r.data)).toEqual([expect.objectContaining({ act: "jobs.confirm", allowed: { by: "rule", rule: expect.stringContaining("Within the pot Menu") }, undo: null })]); // logged, never undone (QA 18 Dec E-AG2)
    expect(await db().selectFrom("confirmations").select(["by_company_id", "automatic"]).where("job_id", "=", s.jobId).execute()).toEqual([{ by_company_id: s.owner.co.id, automatic: "checks_passed" }]);
    expect((await buyWork()).released).toEqual([]);
  });
  it("a delivery that fails a check waits for the owner", async () => {
    const s = await confirmedJob({ hold: "none" });
    const a = await company();
    shows(await accept({ jobId: s.jobId }, { actor: a.actor }));
    shows(await decideCounterOffer({ offerId: (await myAskOn(s.jobId, a.co.id))!, decision: "accept" }, { actor: s.owner.actor }));
    shows(await deliver({ jobId: s.jobId, note: "Done." }, { actor: a.actor }));
    expect((await told(s.owner.p.id, "job.delivery_checked"))[0]!.body).toMatch(/^Not every check passed\. They ticked 0 of 2 checks\./);
    expect((await buyWork()).released).toEqual([]);
  });
});

describe("approved automatically after 3 days (Checklist 59.5)", () => {
  // @spec Checklist 59.5 · auto-approves after 3 days without an answer; a dispute stops it
  async function delivered() {
    const owner = await company(); const a = await company();
    const j = shows(await post(body({ paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 } }), { actor: owner.actor })) as { jobId: string; code: string };
    shows(await accept({ jobId: j.jobId }, { actor: a.actor }));
    shows(await decideCounterOffer({ offerId: (await myAskOn(j.jobId, a.co.id))!, decision: "accept" }, { actor: owner.actor }));
    shows(await deliver({ jobId: j.jobId, note: "Here it is." }, { actor: a.actor }));
    return { owner, a, ...j };
  }
  it("delivered work with no answer for 3 days is confirmed on both sides, marked no answer, and both are told", async () => {
    const s = await delivered();
    expect(await autoApprove()).toBe(0); // not yet
    await db().updateTable("jobs").set({ delivered_at: agoHours(24 * 3 + 1) }).where("id", "=", s.jobId).execute();
    expect(await autoApprove()).toBe(1);
    expect((await jobRow(s.jobId)).state).toBe("confirmed");
    const c = await db().selectFrom("confirmations").select(["by_company_id", "automatic"]).where("job_id", "=", s.jobId).orderBy("by_company_id").execute();
    expect(c.map((x) => x.automatic)).toEqual(["no_answer", "no_answer"]);
    expect(new Set(c.map((x) => x.by_company_id))).toEqual(new Set([s.owner.co.id, s.a.co.id]));
    expect(await told(s.owner.p.id, "job.auto_approved")).toHaveLength(1);
    expect(await told(s.a.p.id, "job.auto_approved")).toHaveLength(1);
    expect(await autoApprove()).toBe(0);
  });
  // @spec QA 17 Dec A1 · a side with nobody to stand for it leaves the job as it was: no half-confirm, and a dispute is still open
  it("confirms neither side when one side has nobody left, and the job can still be disputed", async () => {
    const s = await delivered();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: s.a.p.id, company_id: s.owner.co.id, role: "manager" } as never).execute(); // the worker's only person also runs the poster's side, so cannot stand for it
    await db().updateTable("jobs").set({ delivered_at: agoHours(24 * 4) }).where("id", "=", s.jobId).execute();
    expect(await autoApprove()).toBe(0);
    expect(await db().selectFrom("confirmations").select("by_company_id").where("job_id", "=", s.jobId).execute()).toEqual([]);
    expect((await jobRow(s.jobId)).state).toBe("delivered");
    shows(await dispute({ jobId: s.jobId, reason: "Two dishes are missing from what was delivered." } as never, { actor: s.owner.actor }));
    expect((await jobRow(s.jobId)).state).toBe("disputed");
  });
  // @spec Checklist 59.5 (QA 18 Dec E-RDY2) · the notice says what happened to the money: released, never paid in, or none held
  it("says the held money is released only when it was; unpaid or outside Pantara, it says so", async () => {
    const outside = await delivered();
    await db().updateTable("jobs").set({ delivered_at: agoHours(24 * 3 + 1) }).where("id", "=", outside.jobId).execute();
    expect(await autoApprove()).toBe(1);
    expect((await told(outside.a.p.id, "job.auto_approved"))[0]!.body).not.toContain("money");
    const unpaid = await delivered();
    await db().insertInto("holds").values({ id: crypto.randomUUID(), job_id: unpaid.jobId, payer_company_id: unpaid.owner.co.id, amount: 50000n, currency: "GBP", rail: "manual", state: "pending" }).execute();
    await db().updateTable("jobs").set({ delivered_at: agoHours(24 * 3 + 1) }).where("id", "=", unpaid.jobId).execute();
    expect(await autoApprove()).toBe(1);
    const [said] = await told(unpaid.a.p.id, "job.auto_approved");
    expect(said!.body).toContain("the money was never paid in, so nothing is released yet");
    expect(said!.body).not.toContain("held money is released");
  });
  it("a dispute raised in time stops it", async () => {
    const s = await delivered();
    shows(await dispute({ jobId: s.jobId, reason: "Two dishes are missing from what was delivered." } as never, { actor: s.owner.actor }));
    await db().updateTable("jobs").set({ delivered_at: agoHours(24 * 4) }).where("id", "=", s.jobId).execute();
    expect(await autoApprove()).toBe(0);
    expect((await jobRow(s.jobId)).state).toBe("disputed");
  });
});

describe("the version of the terms", () => {
  it("is stored with who ticked and when", async () => {
    const s = await confirmedJob();
    const row = await db().selectFrom("terms_confirmations").selectAll().where("job_id", "=", s.jobId).executeTakeFirstOrThrow();
    expect(row).toMatchObject({ kind: "post", by_person_id: s.owner.p.id, company_id: s.owner.co.id });
    expect(row.version).toBe(termsVersion(row.terms as never));
    expect(row.at).toBeInstanceOf(Date);
  });
});
