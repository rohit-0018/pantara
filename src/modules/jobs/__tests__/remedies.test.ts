// Where two sections meet (design/27-gaps/spec2.md): overdue taken work and a holder who can no longer act (S-2), re-posting with money
// and projects (S-3), one person on both sides (S-4), counter-offers on a waiting step (S-7), and who hears a job was taken (S-8).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { enqueue, runOnce } from "@/core/jobs";
import "../jobs";
import "@/modules/money/events";
import "@/modules/records/events";
import { post, withdraw, repost } from "../acts/post";
import { create as createProject, setDependency } from "@/modules/projects/acts/project";
import { projectByCode } from "@/modules/projects/queries";
import { accept, counterOffer, decideCounterOffer, invite } from "../acts/accept";
import { takeBack, deliver, confirm, proposeHandOn, decideHandOn, respondToHandOn } from "../acts/move";
import { fundHold, confirmReceipt } from "@/modules/money/acts/fund";
import { setMemberState } from "@/modules/admin/acts/members";
import { computeScore } from "@/modules/records/score";
import { OVERDUE_GRACE_DAYS } from "../schema";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";
import type { Actor } from "@/core/session";

const DAY = 86400_000;
const tomorrow = () => new Date(Date.now() + DAY);
const body = (over: Record<string, unknown> = {}) => ({ title: "Index the bridge events", description: "Subgraph plus a dashboard.", fieldId: "PR", price: "80000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });
async function company() {
  const p = await makePerson();
  const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() {
  await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }]).onConflict((oc) => oc.doNothing()).execute();
}
const posted = async (a: Actor, over: Record<string, unknown> = {}) => shows(await post(body(over), { actor: a })) as { jobId: string; code: string };
async function taken(poster: Actor, holder: Actor, over: Record<string, unknown> = {}) {
  const j = await posted(poster, over);
  const a = await acceptNow({ jobId: j.jobId }, { actor: holder });
  if (!a.ok) throw new Error(a.says);
  return j;
}
const dueAgo = (jobId: string, ms: number) => db().updateTable("jobs").set({ deadline: new Date(Date.now() - ms) }).where("id", "=", jobId).execute();
const told = async (personId: string, kind: string) => db().selectFrom("notifications").select(["title", "body", "href"]).where("person_id", "=", personId).where("kind", "=", kind).execute();
async function operator() { return actorFor((await makePerson({ operator: true })).id); }

describe("overdue taken work (27 S-2)", () => {
  it("past its deadline undelivered, both sides are told once, the poster with the remedy", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const j = await taken(poster.actor, holder.actor);
    await dueAgo(j.jobId, 1000);
    await enqueue("jobs.expire"); await runOnce(10_000, "test");
    await enqueue("jobs.expire"); await runOnce(10_000, "test"); // a second run tells nobody again
    const h = await told(holder.p.id, "job.overdue"); const p = await told(poster.p.id, "job.overdue");
    expect(h.map((n) => n.title)).toEqual([`${j.code} is past its deadline · Index the bridge events`]);
    expect(p).toHaveLength(1);
    expect(p[0]!.body).toContain(`${OVERDUE_GRACE_DAYS} days after the deadline, you can take it back`);
    expect(h[0]!.body).toContain("counts as not delivered on your record");
    expect((await db().selectFrom("jobs").select("state").where("id", "=", j.jobId).executeTakeFirstOrThrow()).state).toBe("accepted"); // telling moves nothing
  });

  it("take it back: refused before the grace and with no deadline; after it the job ends handed back, the held money is refunded, the holder is told and it counts as a failure", async () => {
    await fields();
    const poster = await company(); const holder = await company(); const op = await operator();
    const j = await taken(poster.actor, holder.actor);
    const hold = await db().selectFrom("holds").select("id").where("job_id", "=", j.jobId).executeTakeFirstOrThrow();
    await fundHold({ holdId: hold.id }, { actor: poster.actor });
    await confirmReceipt({ holdId: hold.id, reference: "R-TB" }, { actor: op });
    expect(await takeBack({ jobId: j.jobId, reason: "Not delivered" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-overdue" });
    await dueAgo(j.jobId, DAY);
    expect(await takeBack({ jobId: j.jobId, reason: "Not delivered" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-overdue" });
    expect(await takeBack({ jobId: j.jobId, reason: "Not delivered" }, { actor: holder.actor })).toMatchObject({ ok: false });
    await dueAgo(j.jobId, (OVERDUE_GRACE_DAYS + 1) * DAY);
    const out = await takeBack({ jobId: j.jobId, reason: "Nothing arrived after a week" }, { actor: poster.actor });
    expect(out).toMatchObject({ ok: true });
    expect(out.ok && out.says).toBe("Taken back; it counts as not delivered on the holder's record. The held money is returned to you; an operator sends it and you are told. Re-post it if you still need the work.");
    expect((await db().selectFrom("jobs").select(["state", "withdrawn_reason"]).where("id", "=", j.jobId).executeTakeFirstOrThrow())).toEqual({ state: "handed_back", withdrawn_reason: "Nothing arrived after a week" });
    expect(await db().selectFrom("holds").select(["state", "decision_reason"]).where("id", "=", hold.id).executeTakeFirstOrThrow()).toEqual({ state: "refunded", decision_reason: "the poster took the job back: it was not delivered" });
    expect((await told(holder.p.id, "job.taken_back")).map((n) => n.body)).toEqual(["It was not delivered by its deadline, so it counts as not delivered on your record. The reason given: Nothing arrived after a week."]);
    expect((await computeScore(db(), holder.co.id)).components.delivery.failures).toBe(1);
    expect(await takeBack({ jobId: j.jobId, reason: "again" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-held" });
  });

  it("a job with no deadline, or one delivered, cannot be taken back", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const open = await taken(poster.actor, holder.actor, { deadline: undefined });
    expect(await takeBack({ jobId: open.jobId, reason: "Too slow" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "no-deadline" });
    const done = await taken(poster.actor, holder.actor);
    await deliver({ jobId: done.jobId }, { actor: holder.actor });
    await dueAgo(done.jobId, (OVERDUE_GRACE_DAYS + 1) * DAY);
    expect(await takeBack({ jobId: done.jobId, reason: "Too slow" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "delivered" });
  });

  it("a holder suspended by an operator: the poster is told and may take the job back at once, which is not a failure", async () => {
    await fields();
    const poster = await company(); const holder = await company(); const op = await operator();
    const j = await taken(poster.actor, holder.actor);
    expect((await setMemberState({ companyId: holder.co.id, state: "suspended", reason: "Payment fraud under review" }, { actor: op })).ok).toBe(true);
    const n = await told(poster.p.id, "job.counterparty_gone");
    expect(n).toHaveLength(1);
    expect(n[0]!.body).toContain("You can take the job back from its page now");
    expect(n[0]!.href).toBe(`/jobs/${j.code}`);
    expect((await takeBack({ jobId: j.jobId, reason: "The holder is suspended" }, { actor: poster.actor })).ok).toBe(true);
    const ev = await db().selectFrom("events").select("data").where("subject_id", "=", j.jobId).where("name", "=", "job.handed_back").executeTakeFirstOrThrow();
    expect(ev.data).toMatchObject({ takenBack: true, overdue: false, beforeDelivery: true });
    expect((await db().selectFrom("holds").select("state").where("job_id", "=", j.jobId).executeTakeFirstOrThrow()).state).toBe("cancelled");
  });
});

describe("a job handed on starts the take-back clock again (28 K-6)", () => {
  async function handedOn() {
    await fields();
    const poster = await company(); const first = await company(); const next = await company();
    const j = await taken(poster.actor, first.actor);
    await dueAgo(j.jobId, (OVERDUE_GRACE_DAYS + 1) * DAY); // overdue, past the grace, before the hand-on
    const h = shows(await proposeHandOn({ jobId: j.jobId, toCompanyId: next.co.id, reason: "We are out of hands" }, { actor: first.actor })) as { handOnId: string };
    shows(await decideHandOn({ handOnId: h.handOnId, decision: "agree" }, { actor: poster.actor }));
    shows(await respondToHandOn({ handOnId: h.handOnId, decision: "accept" }, { actor: next.actor }));
    return { poster, next, j };
  }
  const handedAgo = (jobId: string, ms: number) => db().updateTable("jobs").set({ handed_on_at: new Date(Date.now() - ms) }).where("id", "=", jobId).execute();

  it("an overdue job just handed on cannot be taken back until the grace after the hand-on; then it can, as a failure for the new holder", async () => {
    const { poster, next, j } = await handedOn();
    expect((await db().selectFrom("jobs").select("handed_on_at").where("id", "=", j.jobId).executeTakeFirstOrThrow()).handed_on_at).not.toBeNull();
    const early = await takeBack({ jobId: j.jobId, reason: "Still nothing" }, { actor: poster.actor });
    expect(early).toMatchObject({ ok: false, code: "not-overdue", says: expect.stringContaining(`${OVERDUE_GRACE_DAYS} days after the hand-on`) });
    await handedAgo(j.jobId, (OVERDUE_GRACE_DAYS - 1) * DAY);
    expect(await takeBack({ jobId: j.jobId, reason: "Still nothing" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-overdue" });
    await handedAgo(j.jobId, (OVERDUE_GRACE_DAYS + 1) * DAY);
    expect((await takeBack({ jobId: j.jobId, reason: "Still nothing" }, { actor: poster.actor })).ok).toBe(true);
    const ev = await db().selectFrom("events").select("data").where("subject_id", "=", j.jobId).where("name", "=", "job.handed_back").executeTakeFirstOrThrow();
    expect(ev.data).toMatchObject({ takenBack: true, overdue: true, holderCompanyId: next.co.id });
  });

  it("a new holder suspended minutes after taking over overdue work: the poster takes it back at once, and it is no failure for the new holder", async () => {
    const { poster, next, j } = await handedOn();
    const op = await operator();
    expect((await setMemberState({ companyId: next.co.id, state: "suspended", reason: "Under review" }, { actor: op })).ok).toBe(true);
    expect((await takeBack({ jobId: j.jobId, reason: "The holder is suspended" }, { actor: poster.actor })).ok).toBe(true);
    const ev = await db().selectFrom("events").select("data").where("subject_id", "=", j.jobId).where("name", "=", "job.handed_back").executeTakeFirstOrThrow();
    expect(ev.data).toMatchObject({ takenBack: true, overdue: false, beforeDelivery: true });
    expect((await computeScore(db(), next.co.id)).components.delivery.failures).toBe(0);
  });
});

describe("re-posting (27 S-3)", () => {
  it("a re-posted 'held from posting' job asks for its money as a fresh post does", async () => {
    await fields();
    const poster = await company();
    const j = await posted(poster.actor, { paymentTerms: { hold: "on_post", kinds: ["fiat"], upfrontPct: 0 } });
    expect((await db().selectFrom("holds").select("state").where("job_id", "=", j.jobId).executeTakeFirstOrThrow()).state).toBe("pending");
    await withdraw({ jobId: j.jobId, reason: "Wrong field chosen" }, { actor: poster.actor });
    expect((await db().selectFrom("holds").select("state").where("job_id", "=", j.jobId).executeTakeFirstOrThrow()).state).toBe("cancelled");
    const again = shows(await repost({ jobId: j.jobId }, { actor: poster.actor })) as { jobId: string; code: string };
    const h = await db().selectFrom("holds").select(["state", "amount", "payer_company_id"]).where("job_id", "=", again.jobId).executeTakeFirstOrThrow();
    expect({ ...h, amount: String(h.amount) }).toEqual({ state: "pending", amount: "89600", payer_company_id: poster.co.id }); // £800 and the take rate on top
    expect((await told(poster.p.id, "hold.created")).map((n) => n.href)).toContain(`/jobs/${again.code}`);
  });

  it("a re-posted project step takes the old step's place and dependencies, and still waits on unconfirmed work", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const a = await posted(poster.actor, { title: "Step one: the subgraph" }); const b = await posted(poster.actor, { title: "Step two: the dashboard" });
    const p = shows(await createProject({ title: "Bridge analytics", jobIds: [a.jobId, b.jobId] }, { actor: poster.actor })) as { id: string; code: string };
    expect((await setDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: poster.actor })).ok).toBe(true);
    // the first step re-posted: the second now waits on the new one
    await withdraw({ jobId: a.jobId, reason: "Scope rewritten" }, { actor: poster.actor });
    const a2 = shows(await repost({ jobId: a.jobId }, { actor: poster.actor })) as { jobId: string; code: string };
    // the second re-posted: it waits on the new first step and cannot be taken yet
    await withdraw({ jobId: b.jobId, reason: "Scope rewritten" }, { actor: poster.actor });
    const b2 = shows(await repost({ jobId: b.jobId }, { actor: poster.actor })) as { jobId: string; code: string };
    const proj = (await projectByCode(p.code, poster.actor))!;
    expect(proj.jobs.map((j) => j.code)).toEqual([a2.code, b2.code]);
    expect(await db().selectFrom("project_dependencies").select(["job_id", "depends_on_job_id"]).where("project_id", "=", p.id).execute()).toEqual([{ job_id: b2.jobId, depends_on_job_id: a2.jobId }]);
    expect(proj.jobs.find((j) => j.code === b2.code)!.derived).toBe("blocked");
    expect(await acceptNow({ jobId: b2.jobId }, { actor: holder.actor })).toMatchObject({ ok: false, code: "blocked-step" });
    expect((await acceptNow({ jobId: a2.jobId }, { actor: holder.actor })).ok).toBe(true);
  });
});

const joins = (personId: string, companyId: string, role: "owner" | "manager" | "viewer" = "manager") => db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: personId, company_id: companyId, role }).execute();
const offerOf = async (jobId: string, companyId: string) => (await db().selectFrom("counter_offers").select("id").where("job_id", "=", jobId).where("by_company_id", "=", companyId).where("state", "=", "proposed").executeTakeFirstOrThrow()).id;

describe("one person, one side of a job (27 S-4)", () => {
  it("a person who runs the posting company cannot take the job, or offer terms on it, as their other company", async () => {
    await fields();
    const poster = await company(); const other = await makeCompany(poster.p.id);
    const asOther = await actorFor(poster.p.id, other.id, "owner");
    const j = await posted(poster.actor);
    const no = await acceptNow({ jobId: j.jobId }, { actor: asOther });
    expect(no).toMatchObject({ ok: false, code: "both-sides" });
    expect(!no.ok && no.says).toBe(`You also run Company ${poster.co.handle}, which posted this job. One person cannot act on both sides of the same job, so another company has to take it.`);
    expect(await counterOffer({ jobId: j.jobId, price: "90000" }, { actor: asOther })).toMatchObject({ ok: false, code: "both-sides" });
    // a viewer seat on the posting company is not a side: it cannot post or confirm there
    const viewer = await company(); await joins(viewer.p.id, poster.co.id, "viewer");
    expect((await acceptNow({ jobId: j.jobId }, { actor: viewer.actor })).ok).toBe(true);
  });

  it("the poster cannot accept an offer from a company it also runs, nor an offer made by one of its own people", async () => {
    await fields();
    const poster = await company(); const bidder = await company(); const inside = await company();
    const j = await posted(poster.actor);
    await counterOffer({ jobId: j.jobId, price: "90000" }, { actor: bidder.actor });
    await joins(poster.p.id, bidder.co.id); // the poster's owner joins the bidder as a manager after it offered
    expect(await decideCounterOffer({ offerId: await offerOf(j.jobId, bidder.co.id), decision: "accept" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "both-sides" });
    await counterOffer({ jobId: j.jobId, price: "95000" }, { actor: inside.actor });
    await joins(inside.p.id, poster.co.id); // the person who offered now runs the poster too
    const no = await decideCounterOffer({ offerId: await offerOf(j.jobId, inside.co.id), decision: "accept" }, { actor: poster.actor });
    expect(no).toMatchObject({ ok: false, code: "not-allowed" });
    expect(!no.ok && no.says).toContain("One person cannot act on both sides of the same job.");
  });

  it("confirming for the other side is refused by the act and by the database", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const j = await taken(poster.actor, holder.actor);
    await deliver({ jobId: j.jobId }, { actor: holder.actor });
    await joins(poster.p.id, holder.co.id); // the poster's owner becomes a manager of the holder
    const asHolder = await actorFor(poster.p.id, holder.co.id, "manager");
    expect((await confirm({ jobId: j.jobId }, { actor: asHolder }))).toMatchObject({ ok: false, code: "both-sides" });
    expect((await confirm({ jobId: j.jobId }, { actor: poster.actor }))).toMatchObject({ ok: false, code: "both-sides" });
    await expect(db().insertInto("confirmations").values({ job_id: j.jobId, by_company_id: holder.co.id, by_person_id: poster.p.id }).execute()).rejects.toThrow(/one person cannot confirm both sides/);
    expect((await confirm({ jobId: j.jobId }, { actor: holder.actor })).ok).toBe(true); // the holder's own person still confirms
  });
});

describe("counter-offers on a waiting project step (27 S-7)", () => {
  it("terms cannot be offered on a step that waits on unconfirmed work, and an offer made before cannot be accepted", async () => {
    await fields();
    const poster = await company(); const bidder = await company();
    const a = await posted(poster.actor, { title: "Step one" }); const b = await posted(poster.actor, { title: "Step two" });
    const p = shows(await createProject({ title: "Two steps", jobIds: [a.jobId, b.jobId] }, { actor: poster.actor })) as { id: string; code: string };
    expect((await counterOffer({ jobId: b.jobId, price: "90000" }, { actor: bidder.actor })).ok).toBe(true); // before the order was set
    await setDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: poster.actor });
    expect(await counterOffer({ jobId: b.jobId, price: "95000" }, { actor: bidder.actor })).toMatchObject({ ok: false, code: "blocked-step" });
    const no = await decideCounterOffer({ offerId: await offerOf(b.jobId, bidder.co.id), decision: "accept" }, { actor: poster.actor });
    expect(no).toMatchObject({ ok: false, code: "blocked-step" });
    expect(!no.ok && no.says).toMatch(/^The offer cannot be accepted yet\. This is step 2 of 2 in a project, and it waits on .+, not confirmed yet\. It can be accepted once that is confirmed\.$/);
    expect((await db().selectFrom("jobs").select(["state", "holder_company_id"]).where("id", "=", b.jobId).executeTakeFirstOrThrow())).toEqual({ state: "open", holder_company_id: null });
  });
});

describe("a job taken (27 S-8)", () => {
  it("by Accept: each company invited or waiting on its offer is told it is gone; the taker is not", async () => {
    await fields();
    const poster = await company(); const invitee = await company(); const bidder = await company(); const taker = await company();
    const j = await posted(poster.actor);
    await db().updateTable("jobs").set({ approval: false }).where("id", "=", j.jobId).execute(); // first-come, as posted before 0082
    await invite({ jobId: j.jobId, companyId: invitee.co.id }, { actor: poster.actor });
    await counterOffer({ jobId: j.jobId, price: "90000" }, { actor: bidder.actor });
    await counterOffer({ jobId: j.jobId, price: "99000" }, { actor: taker.actor });
    expect((await acceptNow({ jobId: j.jobId }, { actor: taker.actor })).ok).toBe(true);
    for (const who of [invitee, bidder]) expect(await told(who.p.id, "job.taken")).toEqual([{ title: `${j.code} was taken · Index the bridge events`, body: "Another company holds it now. Your invitation or offer on it is closed.", href: `/jobs/${j.code}` }]);
    expect(await told(taker.p.id, "job.taken")).toEqual([]);
    expect(await told(poster.p.id, "job.taken")).toEqual([]);
    expect((await db().selectFrom("counter_offers").select("state").where("job_id", "=", j.jobId).execute()).map((r) => r.state)).toEqual(["superseded", "superseded"]);
  });

  it("by accepting a counter-offer: the others hear it, the company whose offer won does not", async () => {
    await fields();
    const poster = await company(); const invitee = await company(); const winner = await company(); const loser = await company();
    const j = await posted(poster.actor);
    await invite({ jobId: j.jobId, companyId: invitee.co.id }, { actor: poster.actor });
    await counterOffer({ jobId: j.jobId, price: "90000" }, { actor: winner.actor });
    await counterOffer({ jobId: j.jobId, price: "95000" }, { actor: loser.actor });
    expect((await decideCounterOffer({ offerId: await offerOf(j.jobId, winner.co.id), decision: "accept" }, { actor: poster.actor })).ok).toBe(true);
    for (const who of [invitee, loser]) expect((await told(who.p.id, "job.taken")).map((n) => n.title)).toEqual([`${j.code} was taken · Index the bridge events`]);
    expect(await told(winner.p.id, "job.taken")).toEqual([]);
  });
});
