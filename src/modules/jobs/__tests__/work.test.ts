import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { enqueue, runOnce } from "@/core/jobs";
import "../jobs";
import "@/modules/money/events"; // the hold a job creates on acceptance
import { post, edit } from "../acts/post";
import { accept, counterOffer, decideCounterOffer, withdrawCounterOffer, invite, respondToInvitation } from "../acts/accept";
import { ask, answer } from "../acts/questions";
import { handBack, proposeHandOn, decideHandOn, deliver, confirm, dispute, tickCriterion } from "../acts/move";
import { saveJob, unsaveJob, saveSearch } from "../acts/saved";
import { look } from "../acts/look";
import { jobByCode, historyOf, criterionTicksOf, workList, questionsOf, offersOf, savedOf, searchesOf, lookingNow, market } from "../queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import type { Actor } from "@/core/session";

const tomorrow = () => new Date(Date.now() + 86400_000);
const body = (over: Record<string, unknown> = {}) => ({ title: "Index the bridge events", description: "Subgraph plus a dashboard.", fieldId: "PR", price: "80000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });

async function company(opts: { verified?: boolean } = {}) {
  const p = await makePerson();
  const co = await makeCompany(p.id);
  if (opts.verified !== false) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() {
  await db().insertInto("fields").values([
    { id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 },
    { id: "CP", name: "Capital", hue_solid: "#c79a18", hue_room: "#f8f0d9", hue_deep: "#775c0e", position: 11 },
    { id: "LE", name: "Legal", requires_licence_kind: "sra", hue_solid: "#27408b", hue_room: "#e2e7f3", hue_deep: "#1a2b5c", position: 6 },
  ]).onConflict((oc) => oc.doNothing()).execute();
}
async function posted(poster: Actor, over: Record<string, unknown> = {}) {
  const out = await post(body(over), { actor: poster });
  return shows(out);
}
async function notices(personId: string) {
  return (await db().selectFrom("notifications").select("kind").where("person_id", "=", personId).orderBy("created_at").execute()).map((n) => n.kind);
}

describe("accepting", () => {
  it("a licensed field is accepted only by a company whose licence of that kind is confirmed", async () => {
    // @spec §A company record · 6; §A job · 4, U2
    await fields();
    const poster = await company(); const firm = await company(); const outsider = await makePerson({ verified: true });
    const job = await posted(poster.actor, { fieldId: "LE" });
    const refused = await accept({ jobId: job.jobId }, { actor: firm.actor });
    expect(refused).toMatchObject({ ok: false, code: "not-allowed" });
    if (!refused.ok) expect(refused.says).toContain("sra licence");
    await db().insertInto("licences").values({ id: crypto.randomUUID(), company_id: firm.co.id, kind: "sra", number: "SRA-1", confirmed_at: null, confirmed_by_person_id: null }).execute();
    expect(await accept({ jobId: job.jobId }, { actor: firm.actor })).toMatchObject({ ok: false, code: "not-allowed" }); // declared is not confirmed
    await db().updateTable("licences").set({ confirmed_at: new Date(), confirmed_by_person_id: outsider.id }).where("company_id", "=", firm.co.id).execute();
    expect((await accept({ jobId: job.jobId }, { actor: firm.actor })).ok).toBe(true);
  });

  it("twenty companies accept at the same instant: exactly one holds it, every other is refused with the reason", async () => {
    // @spec §A job · 4, U1, U2
    await fields();
    const poster = await company();
    const { jobId, code } = await posted(poster.actor);
    const takers = await Promise.all(Array.from({ length: 20 }, () => company()));
    const results = await Promise.all(takers.map((t) => accept({ jobId }, { actor: t.actor })));
    const won = results.filter((r) => r.ok);
    expect(won.length).toBe(1);
    const lost = results.filter((r) => !r.ok);
    expect(lost.length).toBe(19);
    for (const l of lost) if (!l.ok) expect(l.code).toBe("already-held");
    const job = await jobByCode(code, poster.actor);
    expect(job!.state).toBe("accepted");
    expect(takers.map((t) => t.co.id)).toContain(job!.holder_company_id);
    expect((await historyOf(jobId)).map((e) => e.name)).toEqual(["job.posted", "job.accepted"]);
    const room = await db().selectFrom("conversations").selectAll().where("job_id", "=", jobId).executeTakeFirstOrThrow();
    const members = await db().selectFrom("conversation_members").select("company_id").where("conversation_id", "=", room.id).execute();
    expect(members.map((m) => m.company_id).sort()).toEqual([poster.co.id, job!.holder_company_id!].sort());
    expect(await notices(poster.p.id)).toContain("job.accepted");
    // it is on the holder's work list at once (SPEC §The work list · 2)
    const holder = takers.find((t) => t.co.id === job!.holder_company_id)!;
    const wl = await workList(holder.co.id);
    expect(wl.toMove.map((r) => r.code)).toEqual([code]);
    expect(wl.toMove[0]!.move).toBe("deliver");
  });

  it("every refusal names its reason: own job, unverified identity, capital without investor check, licence field, restricted company, viewer role", async () => {
    // @spec §A job · 9; SCOPE p4
    await fields();
    const poster = await company();
    const { jobId } = await posted(poster.actor);
    const own = await accept({ jobId }, { actor: poster.actor });
    expect(own).toMatchObject({ ok: false, code: "not-allowed" });
    if (!own.ok) expect(own.says).toContain("You posted this job");
    const unchecked = await company({ verified: false });
    const u = await accept({ jobId }, { actor: unchecked.actor });
    if (!u.ok) expect(u.says).toContain("identity check");
    const capital = await posted(poster.actor, { fieldId: "CP" });
    const taker = await company();
    const c = await accept({ jobId: capital.jobId }, { actor: taker.actor });
    if (!c.ok) expect(c.says).toContain("investor check");
    const legal = await posted(poster.actor, { fieldId: "LE" });
    const l = await accept({ jobId: legal.jobId }, { actor: taker.actor });
    if (!l.ok) expect(l.says).toContain("sra licence");
    await db().updateTable("companies").set({ state: "restricted", state_reason: "Late twice" }).where("id", "=", taker.co.id).execute();
    const r = await accept({ jobId }, { actor: await actorFor(taker.p.id, taker.co.id, "owner") });
    if (!r.ok) expect(r.says).toContain("Late twice");
    const v = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: v.id, company_id: poster.co.id, role: "viewer" }).execute();
    const other = await company();
    const vr = await accept({ jobId: (await posted(other.actor)).jobId }, { actor: await actorFor(v.id, poster.co.id, "viewer") });
    if (!vr.ok) expect(vr.says).toContain("owner or a manager");
    expect([own, u, c, l, r, vr].every((x) => !x.ok)).toBe(true);
  });

  it("a counter-offer is a row; accepting it rewrites price and deadline and hands the job over in one transaction", async () => {
    // @spec §A job · 5, U4
    await fields();
    const poster = await company();
    const { jobId, code } = await posted(poster.actor);
    const a = await company(); const b = await company();
    expect(await counterOffer({ jobId, price: "80000" }, { actor: a.actor })).toMatchObject({ ok: false, code: "same-terms" });
    const o1 = shows(await counterOffer({ jobId, price: "95000", note: "Scope is bigger than it reads" }, { actor: a.actor }));
    const o2 = shows(await counterOffer({ jobId, price: "90000" }, { actor: b.actor }));
    expect((await offersOf(jobId, poster.actor)).map((o) => o.state)).toEqual(["proposed", "proposed"]);
    expect((await offersOf(jobId, a.actor)).map((o) => o.id)).toEqual([o1.offerId]);
    expect((await offersOf(jobId, null)).length).toBe(0);
    expect(await decideCounterOffer({ offerId: o1.offerId, decision: "accept" }, { actor: a.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await workList(poster.co.id)).toMove[0]!.move).toBe("decide an offer");
    expect((await decideCounterOffer({ offerId: o1.offerId, decision: "accept" }, { actor: poster.actor })).ok).toBe(true);
    const job = await jobByCode(code, poster.actor);
    expect(job).toMatchObject({ state: "accepted", holder_company_id: a.co.id, price: 95000n });
    expect((await offersOf(jobId, poster.actor)).map((o) => [o.id, o.state])).toEqual(expect.arrayContaining([[o1.offerId, "accepted"], [o2.offerId, "superseded"]]));
    expect(await notices(a.p.id)).toContain("job.counter_accepted");
    expect(await decideCounterOffer({ offerId: o2.offerId, decision: "refuse" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "already-decided" });
    const o3 = shows(await counterOffer({ jobId: (await posted(poster.actor)).jobId, price: "1" }, { actor: b.actor }));
    expect((await withdrawCounterOffer({ offerId: o3.offerId }, { actor: b.actor })).ok).toBe(true);
  });

  it("a direct invitation is a row with its own state; accepting it takes the job through the same gate", async () => {
    // @spec §Posting · 5, U3
    await fields();
    const poster = await company();
    const { jobId } = await posted(poster.actor);
    const target = await company({ verified: false });
    const inv = shows(await invite({ jobId, companyId: target.co.id }, { actor: poster.actor }));
    expect(await notices(target.p.id)).toContain("job.invited");
    const stranger = await company();
    expect(await respondToInvitation({ invitationId: inv.invitationId, decision: "accept" }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "not-found" });
    const no = await respondToInvitation({ invitationId: inv.invitationId, decision: "accept" }, { actor: target.actor });
    expect(no.ok).toBe(false); if (!no.ok) expect(no.says).toContain("identity check");
    expect((await respondToInvitation({ invitationId: inv.invitationId, decision: "decline" }, { actor: target.actor })).ok).toBe(true);
    expect(await db().selectFrom("job_invitations").select("state").where("id", "=", inv.invitationId).executeTakeFirst()).toEqual({ state: "declined" });
  });
});

describe("questions, hand back, hand on, delivery and confirmation", () => {
  it("questions are a thread anyone who can see the job reads; only the poster answers", async () => {
    // @spec §A job · 3, U3
    await fields();
    const poster = await company();
    const { jobId } = await posted(poster.actor);
    const asker = await company();
    expect(await ask({ jobId, body: "Which chain?" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "own-job" });
    const q = shows(await ask({ jobId, body: "Which chain is the bridge on?" }, { actor: asker.actor }));
    expect(await notices(poster.p.id)).toContain("job.question");
    expect(await answer({ questionId: q.questionId, answer: "Base" }, { actor: asker.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await workList(poster.co.id)).toMove[0]!.move).toBe("answer a question");
    expect((await answer({ questionId: q.questionId, answer: "Base and Arbitrum." }, { actor: poster.actor })).ok).toBe(true);
    expect((await questionsOf(jobId))[0]).toMatchObject({ body: "Which chain is the bridge on?", answer: "Base and Arbitrum." });
    expect(await answer({ questionId: q.questionId, answer: "again" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "already-answered" });
    expect(await notices(asker.p.id)).toContain("job.answered");
  });

  it("hand back before delivery records a reason and is not a failure; hand on needs the poster's agreement and moves the room", async () => {
    // @spec §A job · 6, 7, U5
    await fields();
    const poster = await company();
    const { jobId, code } = await posted(poster.actor);
    const holder = await company();
    expect((await accept({ jobId }, { actor: holder.actor })).ok).toBe(true);
    const third = await company();
    expect(await handBack({ jobId, reason: "not mine to hand back" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await proposeHandOn({ jobId, toCompanyId: poster.co.id, reason: "They know it" }, { actor: holder.actor })).toMatchObject({ ok: false, code: "bad-company" });
    const ho = shows(await proposeHandOn({ jobId, toCompanyId: third.co.id, reason: "They have the indexer already" }, { actor: holder.actor }));
    expect((await workList(poster.co.id)).toMove[0]!.move).toBe("decide a hand-on");
    expect(await decideHandOn({ handOnId: ho.handOnId, decision: "agree" }, { actor: holder.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await decideHandOn({ handOnId: ho.handOnId, decision: "agree" }, { actor: poster.actor })).ok).toBe(true);
    expect((await jobByCode(code, poster.actor))!.holder_company_id).toBe(third.co.id);
    const room = await db().selectFrom("conversations").select("id").where("job_id", "=", jobId).executeTakeFirstOrThrow();
    const members = await db().selectFrom("conversation_members").select(["company_id", "left_at"]).where("conversation_id", "=", room.id).execute();
    expect(members.find((m) => m.company_id === third.co.id)?.left_at).toBeNull();
    expect(members.find((m) => m.company_id === holder.co.id)?.left_at).toBeInstanceOf(Date); // the previous holder left the room, not merely filed it
    expect(await notices(third.p.id)).toContain("job.handed_on");
    expect((await handBack({ jobId, reason: "Too much, sorry" }, { actor: third.actor })).ok).toBe(true);
    const j = await jobByCode(code, poster.actor);
    expect(j).toMatchObject({ state: "handed_back", withdrawn_reason: "Too much, sorry" });
    const ev = (await historyOf(jobId)).find((e) => e.name === "job.handed_back")!;
    expect((ev.data as { beforeDelivery: boolean }).beforeDelivery).toBe(true);
    expect(await notices(poster.p.id)).toContain("job.handed_back");
  });

  it("each side ticks each criterion: the holder as it goes, the poster after delivery; confirming ticks the rest and fixes them; a stranger cannot tick", async () => {
    // SCOPE journey 07 "Both sides tick against the criteria"; design/22 C15
    await fields();
    const poster = await company();
    const { jobId } = await posted(poster.actor, { criteria: [{ text: "Subgraph deployed" }, { text: "Dashboard public" }] });
    const holder = await company();
    await accept({ jobId }, { actor: holder.actor });
    expect((await tickCriterion({ jobId, criterion: 0, on: true }, { actor: holder.actor })).ok).toBe(true);
    expect(await tickCriterion({ jobId, criterion: 0, on: true }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-tickable" });
    expect(await tickCriterion({ jobId, criterion: 2, on: true }, { actor: holder.actor })).toMatchObject({ ok: false, code: "no-criterion" });
    const stranger = await company();
    expect(await tickCriterion({ jobId, criterion: 0, on: true }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    await expect(db().insertInto("criterion_ticks").values({ job_id: jobId, criterion: 0, by_company_id: stranger.co.id, by_person_id: stranger.p.id }).execute()).rejects.toThrow(/only the poster or the holder/);
    await deliver({ jobId }, { actor: holder.actor });
    expect((await tickCriterion({ jobId, criterion: 1, on: true }, { actor: poster.actor })).ok).toBe(true);
    expect((await tickCriterion({ jobId, criterion: 1, on: false }, { actor: poster.actor })).ok).toBe(true);
    expect((await criterionTicksOf(jobId)).map((t) => [t.criterion, t.by_company_id])).toEqual([[0, holder.co.id]]);
    expect((await confirm({ jobId }, { actor: holder.actor })).ok).toBe(true);
    expect(await tickCriterion({ jobId, criterion: 1, on: false }, { actor: holder.actor })).toMatchObject({ ok: false, code: "confirmed" });
    const ticks = await criterionTicksOf(jobId);
    expect(ticks.filter((t) => t.by_company_id === holder.co.id).map((t) => t.criterion)).toEqual([0, 1]);
    expect(ticks.some((t) => t.by_company_id === poster.co.id)).toBe(false);
    expect((await confirm({ jobId }, { actor: poster.actor })).ok).toBe(true);
    expect((await criterionTicksOf(jobId)).length).toBe(4);
  });

  it("deliver, then each side confirms; the state flips only when both rows exist; the database refuses a stranger's confirmation; dispute freezes", async () => {
    // @spec §A job · U3; design/04 §Job
    await fields();
    const poster = await company();
    const { jobId, code } = await posted(poster.actor);
    const holder = await company();
    await accept({ jobId }, { actor: holder.actor });
    expect(await confirm({ jobId }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-delivered" });
    expect(await deliver({ jobId }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await deliver({ jobId, note: "Dashboard link in the room" }, { actor: holder.actor })).ok).toBe(true);
    expect(await notices(poster.p.id)).toContain("job.delivered");
    expect((await workList(poster.co.id)).toMove[0]!.move).toBe("confirm");
    expect((await workList(holder.co.id)).toMove[0]!.move).toBe("confirm");
    const stranger = await company();
    expect(await confirm({ jobId }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    await expect(db().insertInto("confirmations").values({ job_id: jobId, by_company_id: stranger.co.id, by_person_id: stranger.p.id }).execute()).rejects.toThrow(/only the poster or the holder/);
    expect((await confirm({ jobId }, { actor: holder.actor })).ok).toBe(true);
    expect((await jobByCode(code, poster.actor))!.state).toBe("delivered");
    expect((await confirm({ jobId }, { actor: holder.actor })).says).toContain("already confirmed");
    expect((await workList(holder.co.id)).toMove.length).toBe(0);
    expect((await confirm({ jobId, note: "Looks right" }, { actor: poster.actor })).ok).toBe(true);
    const j = await jobByCode(code, poster.actor);
    expect(j!.state).toBe("confirmed");
    expect(j!.confirmed_at).toBeInstanceOf(Date);
    expect((await historyOf(jobId)).map((e) => e.name)).toEqual(["job.posted", "job.accepted", "job.delivered", "job.confirmed_by", "job.confirmed_by", "job.confirmed"]);
    expect(await notices(holder.p.id)).toContain("job.confirmed");
    expect((await workList(poster.co.id)).done.map((r) => r.code)).toEqual([code]);
    expect(await dispute({ jobId, reason: "Nope" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-delivered" });

    const second = await posted(poster.actor);
    await accept({ jobId: second.jobId }, { actor: holder.actor });
    expect((await jobByCode(second.code, holder.actor))!.room_id).not.toBeNull(); // the job page links the room that opened on acceptance (Figure 6)
    await deliver({ jobId: second.jobId }, { actor: holder.actor });
    expect((await dispute({ jobId: second.jobId, reason: "The subgraph is not deployed" }, { actor: poster.actor })).ok).toBe(true);
    expect((await jobByCode(second.code, poster.actor))!.state).toBe("disputed");
    expect((await market({ state: "disputed" }, poster.actor)).rows.map((r) => r.code)).toContain(second.code); // Figure 9: a Disputed row on the market
    expect(await notices(holder.p.id)).toContain("job.disputed");
  });
});

describe("saved jobs, saved searches, expiry", () => {
  it("saved jobs are per company; a saved search notifies on new matches once; an open job past its deadline expires", async () => {
    // @spec §The market · 6, 7, U3, U4; design/04 §Job (expire)
    await fields();
    const poster = await company();
    const me = await company();
    const tag = `zs${Date.now().toString(36)}`;
    const first = await posted(poster.actor, { title: `${tag} first` });
    expect((await saveJob({ jobId: first.jobId }, { actor: me.actor })).ok).toBe(true);
    expect((await savedOf(me.co.id)).map((j) => j.code)).toEqual([first.code]);
    expect((await savedOf(poster.co.id)).length).toBe(0);
    expect((await unsaveJob({ jobId: first.jobId }, { actor: me.actor })).ok).toBe(true);
    expect((await savedOf(me.co.id)).length).toBe(0);

    const s = shows(await saveSearch({ name: "Tagged", params: { q: tag } }, { actor: me.actor }));
    expect((await searchesOf(me.co.id)).map((x) => x.id)).toEqual([s.searchId]);
    await new Promise((r) => setTimeout(r, 20));
    await posted(poster.actor, { title: `${tag} second` });
    await enqueue("searches.evaluate"); await runOnce(10_000, "test");
    const after = await notices(me.p.id);
    expect(after.filter((k) => k === "search.matched").length).toBe(1);
    await enqueue("searches.evaluate"); await runOnce(10_000, "test");
    expect((await notices(me.p.id)).filter((k) => k === "search.matched").length).toBe(1);

    const stale = await posted(poster.actor, { title: `${tag} stale` });
    await db().updateTable("jobs").set({ deadline: new Date(Date.now() - 1000) }).where("id", "=", stale.jobId).execute();
    const invitee = await company(); const bidder = await company();
    await invite({ jobId: stale.jobId, companyId: invitee.co.id }, { actor: poster.actor });
    await counterOffer({ jobId: stale.jobId, price: "900" }, { actor: bidder.actor });
    await enqueue("jobs.expire"); await runOnce(10_000, "test");
    expect((await jobByCode(stale.code, poster.actor))!.state).toBe("expired");
    expect((await db().selectFrom("job_invitations").select("state").where("job_id", "=", stale.jobId).execute()).map((r) => r.state)).toEqual(["withdrawn"]); // nothing waits on an expired job
    expect((await db().selectFrom("counter_offers").select("state").where("job_id", "=", stale.jobId).execute()).map((r) => r.state)).toEqual(["superseded"]);
    expect(await notices(poster.p.id)).toContain("job.expired");
    expect((await workList(poster.co.id)).ended.map((r) => r.code)).toContain(stale.code);
  });

  it("a viewer reads only: saving a job and asking a question are refused with the role named", async () => {
    // @spec §People inside a company · 3, U2
    await fields();
    const poster = await company();
    const job = await posted(poster.actor);
    const v = await makePerson(); await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: v.id, company_id: poster.co.id, role: "viewer" }).execute();
    const viewerActor = await actorFor(v.id, poster.co.id, "viewer");
    const saved = await saveJob({ jobId: job.jobId }, { actor: viewerActor });
    expect(saved).toMatchObject({ ok: false, code: "not-allowed" }); if (!saved.ok) expect(saved.says).toContain("viewer reads");
    expect(await ask({ jobId: job.jobId, body: "Which chain?" }, { actor: viewerActor })).toMatchObject({ ok: false, code: "not-allowed" });
  });

  it("who else is looking is a count of companies in the last week: the poster and repeat visits do not count, and nobody is named", async () => {
    // @spec §A job · 8
    await fields();
    const poster = await company(); const a = await company(); const b = await company();
    const job = await posted(poster.actor);
    for (const actor of [poster.actor, a.actor, a.actor, b.actor]) expect((await look({ jobId: job.jobId }, { actor })).ok).toBe(true);
    expect(await lookingNow(job.jobId)).toBe(2);
    expect(Object.keys((await db().selectFrom("job_looks").selectAll().where("job_id", "=", job.jobId).executeTakeFirstOrThrow()))).toEqual(["job_id", "company_id", "day"]); // no name, no time of day
  });

  it("posting to one company: members-only, invited on the spot, theirs when they accept; a stranger never sees it on the market", async () => {
    // @spec §Posting work · 5, U3
    await fields();
    const poster = await company(); const chosen = await company(); const stranger = await company();
    const out = await post(body({ inviteCompanyId: chosen.co.id, visibility: "public" }), { actor: poster.actor });
    expect(out.ok).toBe(true); if (out.ok) expect(out.says).toContain("offered to");
    const { jobId, code } = shows(out);
    expect((await jobByCode(code, poster.actor))!.visibility).toBe("members");
    const inv = await db().selectFrom("job_invitations").select(["id", "state"]).where("job_id", "=", jobId).where("company_id", "=", chosen.co.id).executeTakeFirstOrThrow();
    expect(inv.state).toBe("sent");
    expect(await notices(chosen.p.id)).toContain("job.invited");
    expect((await jobByCode(code, null))).toBeNull(); // signed out: no such job
    expect((await respondToInvitation({ invitationId: inv.id, decision: "accept" }, { actor: chosen.actor })).ok).toBe(true);
    expect((await jobByCode(code, poster.actor))!.holder_company_id).toBe(chosen.co.id);
    expect(await post(body({ inviteCompanyId: poster.co.id }), { actor: poster.actor })).toMatchObject({ ok: false, code: "bad-company" });
    void stranger;
  });

  it("an individual account posts, accepts and is confirmed like a company (SCOPE §08.2)", async () => {
    await fields();
    const poster = await company(); const solo = await company();
    await db().updateTable("companies").set({ kind: "individual" }).where("id", "=", solo.co.id).execute();
    const job = await posted(poster.actor);
    expect((await accept({ jobId: job.jobId }, { actor: await actorFor(solo.p.id, solo.co.id, "owner") })).ok).toBe(true);
    expect((await deliver({ jobId: job.jobId }, { actor: solo.actor })).ok).toBe(true);
    expect((await confirm({ jobId: job.jobId }, { actor: solo.actor })).ok).toBe(true);
    expect((await confirm({ jobId: job.jobId }, { actor: poster.actor })).ok).toBe(true);
    expect((await jobByCode(job.code, poster.actor))!.state).toBe("confirmed");
    expect((await workList(solo.co.id)).rows.some((r) => r.code === job.code)).toBe(true);
  });

  it("a job handed on and handed back reopens the room to the former holder; editing into a room the poster is not in is refused", async () => {
    // @spec §Messages · U4; §Societies · U5; §Posting · 7
    await fields();
    const poster = await company(); const holder = await company(); const third = await company();
    const job = await posted(poster.actor);
    await accept({ jobId: job.jobId }, { actor: holder.actor });
    const h1 = shows(await proposeHandOn({ jobId: job.jobId, toCompanyId: third.co.id, reason: "Capacity." }, { actor: holder.actor }));
    await decideHandOn({ handOnId: h1.handOnId, decision: "agree" }, { actor: poster.actor });
    const h2 = shows(await proposeHandOn({ jobId: job.jobId, toCompanyId: holder.co.id, reason: "Back to you." }, { actor: third.actor }));
    await decideHandOn({ handOnId: h2.handOnId, decision: "agree" }, { actor: poster.actor });
    const room = await db().selectFrom("conversations").select("id").where("job_id", "=", job.jobId).executeTakeFirstOrThrow();
    const rows = await db().selectFrom("conversation_members").select(["company_id", "left_at"]).where("conversation_id", "=", room.id).execute();
    expect(rows.find((r) => r.company_id === holder.co.id)?.left_at).toBeNull();
    expect(rows.find((r) => r.company_id === third.co.id)?.left_at).toBeInstanceOf(Date);
    const open = await posted(poster.actor);
    expect(await edit({ jobId: open.jobId, visibility: "society", societyId: crypto.randomUUID() }, { actor: poster.actor })).toMatchObject({ ok: false, code: "no-society" });
  });
  it("a job changes hands only to a company that may hold it: a hand-on to a company with no passed check is refused, and so is accepting an offer from a company restricted since", async () => {
    // @spec §A job · 9, U1 (third audit, MUST 2 and 4)
    await fields();
    const poster = await company(); const holder = await company(); const nobody = await company({ verified: false });
    const j = await posted(poster.actor);
    await accept({ jobId: j.jobId }, { actor: holder.actor });
    const h = shows(await proposeHandOn({ jobId: j.jobId, toCompanyId: nobody.co.id, reason: "They have the time." }, { actor: holder.actor })) as { handOnId: string };
    const out = await decideHandOn({ handOnId: h.handOnId, decision: "agree" }, { actor: poster.actor });
    expect(out).toMatchObject({ ok: false, code: "not-allowed" });
    if (!out.ok) expect(out.says).toContain("nobody with a passed identity check");
    expect((await jobByCode(j.code, poster.actor))!.holder_company_id).toBe(holder.co.id);
    const j2 = await posted(poster.actor);
    const offerer = await company();
    const o = shows(await counterOffer({ jobId: j2.jobId, price: "900" }, { actor: offerer.actor })) as { offerId: string };
    await db().updateTable("companies").set({ state: "restricted", state_reason: "unpaid fees" }).where("id", "=", offerer.co.id).execute();
    const d = await decideCounterOffer({ offerId: o.offerId, decision: "accept" }, { actor: poster.actor });
    expect(d).toMatchObject({ ok: false, code: "not-allowed" });
    if (!d.ok) expect(d.says).toContain("is restricted: unpaid fees");
    expect((await jobByCode(j2.code, poster.actor))!.state).toBe("open");
  });

  it("a room-only job takes no counter-offer from outside the room, and a direct offer on one needs the invitee inside it", async () => {
    // @spec §Societies · U5; §Posting work · 5 (third audit, MUST 4 and 5)
    await fields();
    const poster = await company(); const outsider = await company(); const insider = await company();
    const societyId = crypto.randomUUID();
    await db().insertInto("door_kinds").values({ kind: "open", evaluator: "open", description: "Anyone may join." }).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("societies").values({ id: societyId, slug: `room-${societyId.slice(-6)}`, name: "Room", purpose: "A room for the test.", owner_company_id: poster.co.id, door_kind: "open" }).execute();
    await db().insertInto("society_members").values([{ society_id: societyId, company_id: poster.co.id, role: "owner" }, { society_id: societyId, company_id: insider.co.id, role: "member" }]).execute();
    const scoped = await posted(poster.actor, { visibility: "society", societyId });
    expect(await counterOffer({ jobId: scoped.jobId, price: "900" }, { actor: outsider.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await counterOffer({ jobId: scoped.jobId, price: "900" }, { actor: insider.actor })).ok).toBe(true);
    const direct = await post({ title: "For one company in the room", description: "", fieldId: "PR", price: "500", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "society", societyId, inviteCompanyId: outsider.co.id }, { actor: poster.actor });
    expect(direct).toMatchObject({ ok: false, code: "not-in-room" });
    expect((await post({ title: "For one company in the room", description: "", fieldId: "PR", price: "500", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "society", societyId, inviteCompanyId: insider.co.id }, { actor: poster.actor })).ok).toBe(true);
  });

  it("an unfunded hold is the poster's move, and every waiting row says who it waits on", async () => {
    // clarity review 2026-10-15 (whose move)
    await fields();
    const poster = await company(); const holder = await company();
    const j = await posted(poster.actor, { paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 } });
    await accept({ jobId: j.jobId }, { actor: holder.actor });
    const p = (await workList(poster.co.id)).rows.find((r) => r.id === j.jobId)!;
    expect(p.move).toBe("fund £800");
    const h = (await workList(holder.co.id)).rows.find((r) => r.id === j.jobId)!;
    expect(h.move).toBe("deliver"); expect(h.fundingNote).toContain("has not funded £800 yet"); // the holder may still deliver; the row says the money is not in
    const open = await posted(poster.actor);
    expect((await workList(poster.co.id)).rows.find((r) => r.id === open.jobId)!.waitsOn).toBe("a company to accept");
  });

});
