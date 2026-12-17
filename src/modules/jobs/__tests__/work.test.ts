import { describe, it, expect } from "vitest";
import { isValidElement, type ReactNode } from "react";
import { db } from "@/core/db/client";
import { enqueue, runOnce } from "@/core/jobs";
import { SEARCH_BATCH } from "../jobs";
import "@/modules/money/events"; // the hold a job creates on acceptance
import { post, edit } from "../acts/post";
import { accept, counterOffer, decideCounterOffer, withdrawCounterOffer, invite, respondToInvitation } from "../acts/accept";
import { ask, answer } from "../acts/questions";
import { handBack, proposeHandOn, decideHandOn, respondToHandOn, withdrawHandOn, deliver, confirm, dispute, tickCriterion } from "../acts/move";
import { fundHold } from "@/modules/money/acts/fund";
import { saveJob, unsaveJob, saveSearch } from "../acts/saved";
import { look } from "../acts/look";
import { JobThreads } from "../ui/JobThreads";
import { jobByCode, historyOf, criterionTicksOf, workList, questionsOf, offersOf, savedOf, searchesOf, lookingNow, market, acceptGateFor, handOnsOf, workFigures } from "../queries";
import { workBoard, BAND_PAGE } from "../work-queries";
import { waitingOn } from "@/modules/messages/inbox-queries";
import { marketCount, savedCards } from "../market-queries";
import { repost, withdraw } from "../acts/post";
import { marketHref } from "../search-href";
import { dayEdge } from "@/core/params";
import { instantToWall } from "@/core/when";
import { actorFor, makeCompany, makePerson, shows, passInvestorCheck, passRaiserCheck, acceptNow } from "../../../../tests/setup/helpers";
import type { Actor } from "@/core/session";

const tomorrow = () => new Date(Date.now() + 86400_000);
const body = (over: Record<string, unknown> = {}) => ({ title: "Index the bridge events", description: "Subgraph plus a dashboard.", fieldId: "PR", price: "80000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });

async function company(opts: { verified?: boolean } = {}) {
  const p = await makePerson();
  const co = await makeCompany(p.id, { plan: "house" });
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
    const refused = await acceptNow({ jobId: job.jobId }, { actor: firm.actor });
    expect(refused).toMatchObject({ ok: false, code: "not-allowed" });
    if (!refused.ok) expect(refused.says).toContain("sra licence");
    await db().insertInto("licences").values({ id: crypto.randomUUID(), company_id: firm.co.id, kind: "sra", number: "SRA-1", confirmed_at: null, confirmed_by_person_id: null }).execute();
    expect(await acceptNow({ jobId: job.jobId }, { actor: firm.actor })).toMatchObject({ ok: false, code: "not-allowed" }); // declared is not confirmed
    // a confirmation counts only from a company that settled work with the holder (Milestones p1 §5): an outsider's word is not one
    await db().updateTable("licences").set({ confirmed_at: new Date(), confirmed_by_person_id: outsider.id }).where("company_id", "=", firm.co.id).execute();
    expect(await acceptNow({ jobId: job.jobId }, { actor: firm.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    await db().insertInto("jobs").values({ id: crypto.randomUUID(), code: `J-PR${crypto.randomUUID().slice(0, 5).toUpperCase()}`, company_id: poster.co.id, holder_company_id: firm.co.id, field_id: "PR", title: "Earlier work together", price: 1000n, currency: "GBP", state: "confirmed", confirmed_at: new Date() }).execute();
    await db().updateTable("licences").set({ confirmed_by_person_id: poster.p.id, confirmed_by_company_id: poster.co.id }).where("company_id", "=", firm.co.id).execute();
    expect((await acceptNow({ jobId: job.jobId }, { actor: firm.actor })).ok).toBe(true);
  });

  it("offering a licensed field's job to a company without that licence says so; with it confirmed, nothing more is said", async () => {
    // @spec tester 2026-12-12: an SRA-only job offered to a company with no licence, and no warning
    await fields();
    const poster = await company(), firm = await company();
    const onPost = await post(body({ fieldId: "LE", inviteCompanyId: firm.co.id }), { actor: poster.actor });
    expect(onPost).toMatchObject({ ok: true, says: expect.stringContaining("has no confirmed SRA licence on Pantara, so they cannot accept it") });
    const later = await posted(poster.actor, { fieldId: "LE" });
    expect(await invite({ jobId: later.jobId, companyId: firm.co.id }, { actor: poster.actor })).toMatchObject({ ok: true, says: expect.stringContaining("no confirmed SRA licence") });
    const plain = await posted(poster.actor);
    expect(await invite({ jobId: plain.jobId, companyId: firm.co.id }, { actor: poster.actor })).toMatchObject({ ok: true, says: expect.not.stringContaining("licence") });
    await db().insertInto("jobs").values({ id: crypto.randomUUID(), code: `J-PR${crypto.randomUUID().slice(0, 5).toUpperCase()}`, company_id: poster.co.id, holder_company_id: firm.co.id, field_id: "PR", title: "Earlier work together", price: 1000n, currency: "GBP", state: "confirmed", confirmed_at: new Date() }).execute();
    await db().insertInto("licences").values({ id: crypto.randomUUID(), company_id: firm.co.id, kind: "sra", number: "SRA-2", confirmed_at: new Date(), confirmed_by_person_id: poster.p.id, confirmed_by_company_id: poster.co.id }).execute();
    const third = await posted(poster.actor, { fieldId: "LE" });
    expect(await invite({ jobId: third.jobId, companyId: firm.co.id }, { actor: poster.actor })).toMatchObject({ ok: true, says: expect.not.stringContaining("licence") });
  });

  it("twenty companies accept at the same instant: exactly one holds it, every other is refused with the reason", async () => {
    // @spec §A job · 4, U1, U2
    await fields();
    const poster = await company();
    const { jobId, code } = await posted(poster.actor);
    await db().updateTable("jobs").set({ approval: false }).where("id", "=", jobId).execute(); // first-come, as posted before 0082
    const takers = await Promise.all(Array.from({ length: 20 }, () => company()));
    const results = await Promise.all(takers.map((t) => acceptNow({ jobId }, { actor: t.actor })));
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
    const own = await acceptNow({ jobId }, { actor: poster.actor });
    expect(own).toMatchObject({ ok: false, code: "not-allowed" });
    if (!own.ok) expect(own.says).toContain("You posted this job");
    const unchecked = await company({ verified: false });
    const u = await acceptNow({ jobId }, { actor: unchecked.actor });
    if (!u.ok) expect(u.says).toContain("identity check");
    await passRaiserCheck(poster.co.id); // only an accepted raiser posts a capital job
    const capital = await posted(poster.actor, { fieldId: "CP" });
    const taker = await company();
    const c = await acceptNow({ jobId: capital.jobId }, { actor: taker.actor });
    if (!c.ok) expect(c.says).toBe("No such job."); // a raise is out of sight without the investor check (Capital Tab: only accepted members read it)
    const legal = await posted(poster.actor, { fieldId: "LE" });
    const l = await acceptNow({ jobId: legal.jobId }, { actor: taker.actor });
    if (!l.ok) expect(l.says).toContain("sra licence");
    await db().updateTable("companies").set({ state: "restricted", state_reason: "Late twice" }).where("id", "=", taker.co.id).execute();
    const r = await acceptNow({ jobId }, { actor: await actorFor(taker.p.id, taker.co.id, "owner") });
    if (!r.ok) expect(r.says).toContain("Late twice");
    const v = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: v.id, company_id: poster.co.id, role: "viewer" }).execute();
    const other = await company();
    const vr = await acceptNow({ jobId: (await posted(other.actor)).jobId }, { actor: await actorFor(v.id, poster.co.id, "viewer") });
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
    // a deadline-only offer on the job's own date is the same terms too (walkthrough 2026-10-23 J4)
    const due = new Date(Date.now() + 20 * 86400_000); due.setUTCMilliseconds(0);
    await db().updateTable("jobs").set({ deadline: due }).where("id", "=", jobId).execute();
    expect(await counterOffer({ jobId, deadline: due.toISOString() }, { actor: a.actor })).toMatchObject({ ok: false, code: "same-terms" });
    await db().updateTable("jobs").set({ deadline: null }).where("id", "=", jobId).execute();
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
    expect(await db().selectFrom("notifications").select("href").where("person_id", "=", a.p.id).where("kind", "=", "job.counter_accepted").executeTakeFirst()).toEqual({ href: `/jobs/${code}` }); // the job, not the /work list (24 T-3)
    expect(await decideCounterOffer({ offerId: o2.offerId, decision: "refuse" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "already-decided" });
    const o3 = shows(await counterOffer({ jobId: (await posted(poster.actor)).jobId, price: "1" }, { actor: b.actor }));
    expect((await withdrawCounterOffer({ offerId: o3.offerId }, { actor: b.actor })).ok).toBe(true);
  });

  it("a counter-offer at another price never lands on money already held or on payment instructions already issued (gap P2-10)", async () => {
    // @spec §A job · 5; design/22 E1
    await fields();
    const poster = await company(); const bidder = await company();
    const funded = await posted(poster.actor, { paymentTerms: { hold: "on_post", kinds: ["fiat"], upfrontPct: 0 } });
    const early = shows(await counterOffer({ jobId: funded.jobId, price: "95000" }, { actor: bidder.actor })); // proposed before anything was paid in
    const hold = await db().selectFrom("holds").select(["id"]).where("job_id", "=", funded.jobId).executeTakeFirstOrThrow();
    expect((await fundHold({ holdId: hold.id }, { actor: poster.actor })).ok).toBe(true); // the payer now holds a reference for £800
    expect(await counterOffer({ jobId: funded.jobId, price: "99000" }, { actor: bidder.actor })).toMatchObject({ ok: false, code: "instructions-given" });
    const no = await decideCounterOffer({ offerId: early.offerId, decision: "accept" }, { actor: poster.actor });
    expect(no).toMatchObject({ ok: false, code: "instructions-given" });
    expect(await db().selectFrom("holds").select(["amount", "rail_ref"]).where("id", "=", hold.id).executeTakeFirstOrThrow()).toMatchObject({ amount: "89600" }); // not re-priced, reference kept: £800 and its £96 fee
    expect((await jobByCode(funded.code, poster.actor))!).toMatchObject({ state: "open", price: 80000n });
    await db().updateTable("holds").set({ state: "held" }).where("id", "=", hold.id).execute(); // the money arrived
    expect(await counterOffer({ jobId: funded.jobId, price: "99000" }, { actor: bidder.actor })).toMatchObject({ ok: false, code: "funded" });
    expect(await decideCounterOffer({ offerId: early.offerId, decision: "accept" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "funded" });
    // a new deadline at the same price is still open to agree
    const later = shows(await counterOffer({ jobId: funded.jobId, deadline: new Date(Date.now() + 3 * 86400_000) }, { actor: bidder.actor }));
    expect((await decideCounterOffer({ offerId: later.offerId, decision: "accept" }, { actor: poster.actor })).ok).toBe(true);
    expect(await db().selectFrom("holds").select(["amount", "state", "payee_company_id"]).where("id", "=", hold.id).executeTakeFirstOrThrow()).toEqual({ amount: "89600", state: "held", payee_company_id: bidder.co.id });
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
    const viewer = await actorFor(target.p.id, target.co.id, "viewer");
    expect(await respondToInvitation({ invitationId: inv.invitationId, decision: "decline" }, { actor: viewer })).toMatchObject({ ok: false, code: "not-allowed" }); // a viewer only reads, declining included (gap P1-10)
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

  it("a question over 2000 characters is refused in words and nothing is kept", async () => {
    // @spec §A job · 3
    await fields();
    const poster = await company();
    const { jobId } = await posted(poster.actor);
    const asker = await company();
    expect(await ask({ jobId, body: "x".repeat(2001) }, { actor: asker.actor })).toMatchObject({ ok: false, says: "Question is too long (at most 2000 characters)." });
    expect(await questionsOf(jobId)).toEqual([]);
    const job = await db().selectFrom("jobs").select(["id", "code", "state", "company_id", "holder_company_id", "currency"]).where("id", "=", jobId).executeTakeFirstOrThrow();
    const walk = (n: ReactNode, out: Record<string, unknown>[] = []): Record<string, unknown>[] => { if (Array.isArray(n)) n.forEach((c) => walk(c, out)); else if (isValidElement(n)) { out.push(n.props as Record<string, unknown>); walk((n.props as { children?: ReactNode }).children, out); } return out; };
    const box = walk(await JobThreads({ job, actor: asker.actor, tz: "UTC" })).find((p) => p.name === "body")!;
    expect(box.maxLength).toBeUndefined(); // the browser would cut a long paste short and the page would say Asked
  });

  it("hand back before delivery records a reason and is not a failure; hand on needs the poster's agreement and moves the room", async () => {
    // @spec §A job · 6, 7, U5
    await fields();
    const poster = await company();
    const { jobId, code } = await posted(poster.actor);
    const holder = await company();
    expect((await acceptNow({ jobId }, { actor: holder.actor })).ok).toBe(true);
    const third = await company();
    expect(await handBack({ jobId, reason: "not mine to hand back" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await proposeHandOn({ jobId, toCompanyId: poster.co.id, reason: "They know it" }, { actor: holder.actor })).toMatchObject({ ok: false, code: "bad-company" });
    const ho = shows(await proposeHandOn({ jobId, toCompanyId: third.co.id, reason: "They have the indexer already" }, { actor: holder.actor }));
    expect((await workList(poster.co.id)).toMove[0]!.move).toBe("decide a hand-on");
    expect(await decideHandOn({ handOnId: ho.handOnId, decision: "agree" }, { actor: holder.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await decideHandOn({ handOnId: ho.handOnId, decision: "agree" }, { actor: poster.actor })).ok).toBe(true);
    expect((await jobByCode(code, poster.actor))!.holder_company_id).toBe(holder.co.id); // the poster's yes alone moves nothing: the receiver is asked (gap P2-11)
    expect(await notices(third.p.id)).toContain("job.hand_on_offered");
    expect(await respondToHandOn({ handOnId: ho.handOnId, decision: "accept" }, { actor: holder.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await respondToHandOn({ handOnId: ho.handOnId, decision: "accept" }, { actor: third.actor })).ok).toBe(true);
    expect((await jobByCode(code, poster.actor))!.holder_company_id).toBe(third.co.id);
    const room = await db().selectFrom("conversations").select("id").where("job_id", "=", jobId).executeTakeFirstOrThrow();
    const members = await db().selectFrom("conversation_members").select(["company_id", "left_at"]).where("conversation_id", "=", room.id).execute();
    expect(members.find((m) => m.company_id === third.co.id)?.left_at).toBeNull();
    expect(members.find((m) => m.company_id === holder.co.id)?.left_at).toBeInstanceOf(Date); // the previous holder left the room, not merely filed it
    expect(await notices(third.p.id)).toContain("job.handed_on");
    expect((await db().selectFrom("notifications").select("href").where("person_id", "=", third.p.id).where("kind", "=", "job.handed_on").executeTakeFirstOrThrow()).href).toBe(`/jobs/${code}`); // the job, not /work (gap P4-8)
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
    await acceptNow({ jobId }, { actor: holder.actor });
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
    await acceptNow({ jobId }, { actor: holder.actor });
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
    // the card says "your tick is in, waiting since …" from this company's own confirmation, and "ask them" opens the job room
    const ticked = (await workList(holder.co.id)).rows.find((r) => r.id === jobId)!;
    const room = await db().selectFrom("conversations").select("id").where("job_id", "=", jobId).where("kind", "=", "job").executeTakeFirstOrThrow();
    expect(ticked.my_confirmed_at).toBeInstanceOf(Date);
    expect(ticked.room_id).toBe(room.id);
    expect((await workList(poster.co.id)).rows.find((r) => r.id === jobId)!.my_confirmed_at).toBeNull();
    expect((await confirm({ jobId, note: "Looks right" }, { actor: poster.actor })).ok).toBe(true);
    const j = await jobByCode(code, poster.actor);
    expect(j!.state).toBe("confirmed");
    expect(j!.confirmed_at).toBeInstanceOf(Date);
    expect((await historyOf(jobId)).map((e) => e.name)).toEqual(["job.posted", "job.take_requested", "job.counter_decided", "job.accepted", "job.delivered", "job.delivery_checked", "job.confirmed_by", "job.confirmed_by", "job.confirmed"]); // asked, approved, then the road (0082); Pantara AI checks the delivery (design/53)
    expect(await notices(holder.p.id)).toContain("job.confirmed");
    expect((await workList(poster.co.id)).done.map((r) => r.code)).toEqual([code]);
    expect(await dispute({ jobId, reason: "Nope" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "not-delivered" });

    const second = await posted(poster.actor);
    await acceptNow({ jobId: second.jobId }, { actor: holder.actor });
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
    expect((await savedOf(me.co.id, me.actor)).map((j) => j.code)).toEqual([first.code]);
    expect((await savedOf(poster.co.id, poster.actor)).length).toBe(0);
    expect((await unsaveJob({ jobId: first.jobId }, { actor: me.actor })).ok).toBe(true);
    expect((await savedOf(me.co.id, me.actor)).length).toBe(0);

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
    const invitee = await company(); const bidder = await company();
    await invite({ jobId: stale.jobId, companyId: invitee.co.id }, { actor: poster.actor }); // both made while it could still be taken
    await counterOffer({ jobId: stale.jobId, price: "900" }, { actor: bidder.actor });
    await db().updateTable("jobs").set({ deadline: new Date(Date.now() - 1000) }).where("id", "=", stale.jobId).execute();
    await enqueue("jobs.expire"); await runOnce(10_000, "test");
    expect((await jobByCode(stale.code, poster.actor))!.state).toBe("expired");
    expect((await db().selectFrom("job_invitations").select("state").where("job_id", "=", stale.jobId).execute()).map((r) => r.state)).toEqual(["withdrawn"]); // nothing waits on an expired job
    expect((await db().selectFrom("counter_offers").select("state").where("job_id", "=", stale.jobId).execute()).map((r) => r.state)).toEqual(["superseded"]);
    expect(await notices(poster.p.id)).toContain("job.expired");
    expect((await workList(poster.co.id)).ended.map((r) => r.code)).toContain(stale.code);
  });

  it("a saved job moved into a room drops off the saver's list; a saved search stops for a person removed from the company and names only jobs they may see", async () => {
    // P2-5, P2-6 (SPEC §The market · 6, 7, U1, U3, U4; §Societies · U5)
    await fields();
    const poster = await company(); const me = await company();
    const societyId = crypto.randomUUID();
    await db().insertInto("door_kinds").values({ kind: "open", evaluator: "open", description: "Anyone may join." }).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("societies").values({ id: societyId, slug: `room-${societyId.slice(-6)}`, name: "Room", purpose: "A room for the test.", owner_company_id: poster.co.id, door_kind: "open" }).execute();
    await db().insertInto("society_members").values({ society_id: societyId, company_id: poster.co.id, role: "owner" }).execute();
    const j = await posted(poster.actor);
    await saveJob({ jobId: j.jobId }, { actor: me.actor });
    expect((await savedOf(me.co.id, me.actor)).map((x) => x.code)).toEqual([j.code]);
    expect((await savedCards(me.co.id, me.actor)).map((x) => x.code)).toEqual([j.code]);
    expect((await edit({ jobId: j.jobId, visibility: "society", societyId }, { actor: poster.actor })).ok).toBe(true);
    expect(await savedOf(me.co.id, me.actor)).toEqual([]);
    expect(await savedCards(me.co.id, me.actor)).toEqual([]);

    const tag = `zr${Date.now().toString(36)}`;
    const staff = await makePerson();
    await db().insertInto("memberships").values({ id: crypto.randomUUID(), person_id: staff.id, company_id: me.co.id, role: "manager" }).execute();
    const staffActor = await actorFor(staff.id, me.co.id, "manager");
    shows(await saveSearch({ name: "Mine", params: { q: tag } }, { actor: me.actor }));
    shows(await saveSearch({ name: "Theirs", params: { q: tag } }, { actor: staffActor }));
    await enqueue("searches.evaluate"); await runOnce(10_000, "test"); // first run: nothing new yet
    await db().updateTable("memberships").set({ removed_at: new Date() }).where("person_id", "=", staff.id).where("company_id", "=", me.co.id).execute();
    await new Promise((r) => setTimeout(r, 20));
    const open = await posted(poster.actor, { title: `${tag} members only`, visibility: "members" });
    const room = await posted(poster.actor, { title: `${tag} room only`, visibility: "society", societyId });
    await enqueue("searches.evaluate"); await runOnce(10_000, "test");
    expect((await notices(staff.id)).filter((k) => k === "search.matched")).toEqual([]);
    const mine = await db().selectFrom("notifications").select("body").where("person_id", "=", me.p.id).where("kind", "=", "search.matched").execute();
    expect(mine.length).toBe(1);
    expect(mine[0]!.body).toContain(open.code);
    expect(mine[0]!.body).not.toContain(room.code);
  });

  it("a held GBP job cannot be posted as paid in USDC only: it would be funded by bank transfer without a word", async () => {
    await fields();
    const poster = await company();
    expect(await post(body({ paymentTerms: { hold: "on_accept", kinds: ["usdc"], upfrontPct: 0 } }), { actor: poster.actor })).toMatchObject({ ok: false, code: "paid-in" });
    expect((await post(body({ paymentTerms: { hold: "none", kinds: ["usdc"], upfrontPct: 0 } }), { actor: poster.actor })).ok).toBe(true);
  });

  it("a saved search over two fields matches a new job in either of them", async () => {
    await fields();
    const poster = await company(); const me = await company();
    const tag = `zf${Date.now().toString(36)}`;
    shows(await saveSearch({ name: "Two fields", params: { q: tag, field: "PR,LE" } }, { actor: me.actor }));
    await enqueue("searches.evaluate"); await runOnce(10_000, "test"); // first run: nothing new yet
    await new Promise((r) => setTimeout(r, 20));
    const capital = await posted(poster.actor, { title: `${tag} a contract review`, fieldId: "LE" });
    await enqueue("searches.evaluate"); await runOnce(10_000, "test");
    const got = await db().selectFrom("notifications").select("body").where("person_id", "=", me.p.id).where("kind", "=", "search.matched").execute();
    expect(got.length).toBe(1);
    expect(got[0]!.body).toContain(capital.code);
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
    expect(await post(body({ inviteCompanyId: poster.co.id }), { actor: poster.actor })).toMatchObject({ ok: false, code: "self", field: "inviteCompany", says: expect.stringMatching(/^That is your own company\./) }); // your own company is said as such, not as a paused one
    void stranger;
  });

  it("an individual account posts, accepts and is confirmed like a company (SCOPE §08.2)", async () => {
    await fields();
    const poster = await company(); const solo = await company();
    await db().updateTable("companies").set({ kind: "individual" }).where("id", "=", solo.co.id).execute();
    const job = await posted(poster.actor);
    expect((await acceptNow({ jobId: job.jobId }, { actor: await actorFor(solo.p.id, solo.co.id, "owner") })).ok).toBe(true);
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
    await acceptNow({ jobId: job.jobId }, { actor: holder.actor });
    const h1 = shows(await proposeHandOn({ jobId: job.jobId, toCompanyId: third.co.id, reason: "Capacity." }, { actor: holder.actor }));
    await decideHandOn({ handOnId: h1.handOnId, decision: "agree" }, { actor: poster.actor });
    await respondToHandOn({ handOnId: h1.handOnId, decision: "accept" }, { actor: third.actor });
    const h2 = shows(await proposeHandOn({ jobId: job.jobId, toCompanyId: holder.co.id, reason: "Back to you." }, { actor: third.actor }));
    await decideHandOn({ handOnId: h2.handOnId, decision: "agree" }, { actor: poster.actor });
    await respondToHandOn({ handOnId: h2.handOnId, decision: "accept" }, { actor: holder.actor });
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
    await acceptNow({ jobId: j.jobId }, { actor: holder.actor });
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

  it("a hand-on goes only to a company that can see the job, and the receiver accepts or declines after the poster agrees (gap P2-11)", async () => {
    // @spec §A job · 7, U5; §Societies · U5; §Posting · 5
    await fields();
    const poster = await company(); const holder = await company(); const outsider = await company(); const third = await company();
    const direct = await posted(poster.actor, { inviteCompanyId: holder.co.id });
    await respondToInvitation({ invitationId: (await db().selectFrom("job_invitations").select("id").where("job_id", "=", direct.jobId).executeTakeFirstOrThrow()).id, decision: "accept" }, { actor: holder.actor });
    const blind = await proposeHandOn({ jobId: direct.jobId, toCompanyId: outsider.co.id, reason: "They have time." }, { actor: holder.actor });
    expect(blind).toMatchObject({ ok: false, code: "cannot-see" }); // offered directly to the holder alone
    const open = await posted(poster.actor);
    await acceptNow({ jobId: open.jobId }, { actor: holder.actor });
    const ho = shows(await proposeHandOn({ jobId: open.jobId, toCompanyId: third.co.id, reason: "They have the indexer already." }, { actor: holder.actor }));
    expect(await respondToHandOn({ handOnId: ho.handOnId, decision: "accept" }, { actor: third.actor })).toMatchObject({ ok: false, code: "already-decided" }); // the poster has not agreed yet
    expect((await decideHandOn({ handOnId: ho.handOnId, decision: "agree" }, { actor: poster.actor })).ok).toBe(true);
    expect(await proposeHandOn({ jobId: open.jobId, toCompanyId: outsider.co.id, reason: "Or them." }, { actor: holder.actor })).toMatchObject({ ok: false, code: "already-proposed" });
    const viewer = await actorFor(third.p.id, third.co.id, "viewer");
    expect(await respondToHandOn({ handOnId: ho.handOnId, decision: "accept" }, { actor: viewer })).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await respondToHandOn({ handOnId: ho.handOnId, decision: "decline" }, { actor: third.actor })).ok).toBe(true);
    expect((await jobByCode(open.code, poster.actor))!.holder_company_id).toBe(holder.co.id);
    expect(await db().selectFrom("hand_ons").select(["state", "answered_by"]).where("id", "=", ho.handOnId).executeTakeFirst()).toEqual({ state: "declined", answered_by: third.p.id });
    expect(await notices(holder.p.id)).toContain("job.hand_on_declined");
    expect(await notices(poster.p.id)).toContain("job.hand_on_declined");
    expect((await proposeHandOn({ jobId: open.jobId, toCompanyId: outsider.co.id, reason: "Or them." }, { actor: holder.actor })).ok).toBe(true); // a declined hand-on leaves room for another
  });

  it("an agreed hand-on never blocks the holder: either side withdraws it, it closes when the job moves, and it lapses after 7 days (review 23 R-2, R-3, R-7, R-8)", async () => {
    // @spec §A job · 7, U5
    await fields();
    const poster = await company(); const holder = await company(); const third = await company(); const fourth = await company(); const stranger = await company();
    const j = await posted(poster.actor);
    await acceptNow({ jobId: j.jobId }, { actor: holder.actor });
    const state = async (id: string) => (await db().selectFrom("hand_ons").select("state").where("id", "=", id).executeTakeFirstOrThrow()).state;
    const ago = (days: number) => new Date(Date.now() - days * 86400_000);
    // agreed: the receiver has a move on its work list and an inbox card; only the parties and the receiver see the hand-on (R-7, R-8)
    const h1 = shows(await proposeHandOn({ jobId: j.jobId, toCompanyId: third.co.id, reason: "They have the indexer." }, { actor: holder.actor }));
    expect(await withdrawHandOn({ handOnId: h1.handOnId }, { actor: poster.actor })).toMatchObject({ ok: false, code: "already-decided" }); // the poster refuses a proposal; it withdraws only an agreement
    await decideHandOn({ handOnId: h1.handOnId, decision: "agree" }, { actor: poster.actor });
    const row = (await workList(third.co.id)).rows.find((r) => r.id === j.jobId)!;
    expect(row).toMatchObject({ offered: true, move: "accept a hand-on", mine: false });
    expect((await workBoard(third.co.id, {})).all.map((r) => r.id)).toContain(j.jobId);
    expect((await workList(third.co.id, {}, { offered: false })).rows.find((r) => r.id === j.jobId)).toBeUndefined(); // not in the export
    expect((await waitingOn(third.co.id)).some((w) => w.kind === "hand_on" && w.id === h1.handOnId)).toBe(true);
    expect((await handOnsOf(j.jobId, third.actor)).map((h) => [h.id, h.live])).toEqual([[h1.handOnId, true]]);
    expect(await handOnsOf(j.jobId, stranger.actor)).toEqual([]);
    expect(await handOnsOf(j.jobId, null)).toEqual([]);
    expect((await historyOf(j.jobId)).some((e) => e.name === "job.hand_on_decided")).toBe(true); // the page filters these to the two sides (BETWEEN_TWO)
    expect(await withdrawHandOn({ handOnId: h1.handOnId }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await withdrawHandOn({ handOnId: h1.handOnId }, { actor: third.actor })).toMatchObject({ ok: false, code: "not-found" }); // the receiver declines instead
    // the poster takes its agreement back: the receiver hears, its Accept is gone, and the holder may propose again
    expect((await withdrawHandOn({ handOnId: h1.handOnId }, { actor: poster.actor })).ok).toBe(true);
    expect(await state(h1.handOnId)).toBe("withdrawn");
    expect(await notices(third.p.id)).toContain("job.hand_on_withdrawn");
    expect(await respondToHandOn({ handOnId: h1.handOnId, decision: "accept" }, { actor: third.actor })).toMatchObject({ ok: false, code: "already-decided" });
    expect((await workList(third.co.id)).rows.find((r) => r.id === j.jobId)).toBeUndefined();
    // the holder takes back its own proposal, waiting on the poster or on the receiver
    const h2 = shows(await proposeHandOn({ jobId: j.jobId, toCompanyId: third.co.id, reason: "Again." }, { actor: holder.actor }));
    expect((await withdrawHandOn({ handOnId: h2.handOnId }, { actor: holder.actor })).ok).toBe(true);
    const h3 = shows(await proposeHandOn({ jobId: j.jobId, toCompanyId: third.co.id, reason: "Once more." }, { actor: holder.actor }));
    await decideHandOn({ handOnId: h3.handOnId, decision: "agree" }, { actor: poster.actor });
    // left unanswered past 7 days it lapses: no Accept, no move, and it no longer blocks a new proposal
    await db().updateTable("hand_ons").set({ decided_at: ago(8) }).where("id", "=", h3.handOnId).execute();
    expect(await respondToHandOn({ handOnId: h3.handOnId, decision: "accept" }, { actor: third.actor })).toMatchObject({ ok: false, code: "lapsed" });
    expect((await handOnsOf(j.jobId, third.actor)).find((h) => h.id === h3.handOnId)!.live).toBe(false);
    expect((await workList(third.co.id)).rows.find((r) => r.id === j.jobId)).toBeUndefined();
    expect((await waitingOn(third.co.id)).some((w) => w.kind === "hand_on")).toBe(false);
    // the hourly run makes the lapse real in the row, not only on read, and says so to the three companies (walkthrough 2026-10-23 J18)
    const heard = (await notices(third.p.id)).filter((k) => k === "job.hand_on_withdrawn").length;
    await enqueue("jobs.expire"); await runOnce(10_000, "test");
    expect(await state(h3.handOnId)).toBe("withdrawn");
    expect((await notices(third.p.id)).filter((k) => k === "job.hand_on_withdrawn").length).toBe(heard + 1);
    const h4 = shows(await proposeHandOn({ jobId: j.jobId, toCompanyId: fourth.co.id, reason: "They have time." }, { actor: holder.actor }));
    expect(await state(h3.handOnId)).toBe("withdrawn");
    // the job moves (delivered here): every open hand-on closes and the receiver keeps no stale Accept (R-2, R-3)
    await decideHandOn({ handOnId: h4.handOnId, decision: "agree" }, { actor: poster.actor });
    expect((await deliver({ jobId: j.jobId }, { actor: holder.actor })).ok).toBe(true);
    expect(await state(h4.handOnId)).toBe("withdrawn");
    expect(await notices(fourth.p.id)).toContain("job.hand_on_withdrawn");
    expect((await waitingOn(fourth.co.id)).some((w) => w.kind === "hand_on")).toBe(false);
    expect((await handOnsOf(j.jobId, fourth.actor)).every((h) => !h.live)).toBe(true);
    // handing back closes them too; the hourly sweep lapses an agreement nobody touched
    const k = await posted(poster.actor);
    await acceptNow({ jobId: k.jobId }, { actor: holder.actor });
    const k1 = shows(await proposeHandOn({ jobId: k.jobId, toCompanyId: third.co.id, reason: "Capacity." }, { actor: holder.actor }));
    await decideHandOn({ handOnId: k1.handOnId, decision: "agree" }, { actor: poster.actor });
    await db().updateTable("hand_ons").set({ decided_at: ago(8) }).where("id", "=", k1.handOnId).execute();
    await enqueue("jobs.expire"); await runOnce(10_000, "test");
    expect(await state(k1.handOnId)).toBe("withdrawn");
    const k2 = shows(await proposeHandOn({ jobId: k.jobId, toCompanyId: fourth.co.id, reason: "Capacity." }, { actor: holder.actor }));
    expect((await handBack({ jobId: k.jobId, reason: "Cannot do it after all." }, { actor: holder.actor })).ok).toBe(true);
    expect(await state(k2.handOnId)).toBe("withdrawn");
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
    const direct = await post({ title: "For one company in the room", description: "", fieldId: "PR", price: "500", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "society", societyId, inviteCompanyId: outsider.co.id }, { actor: poster.actor });
    expect(direct).toMatchObject({ ok: false, code: "not-in-room" });
    expect((await post({ title: "For one company in the room", description: "", fieldId: "PR", price: "500", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "society", societyId, inviteCompanyId: insider.co.id }, { actor: poster.actor })).ok).toBe(true);
  });

  it("an unfunded hold is the poster's move, and every waiting row says who it waits on", async () => {
    // clarity review 2026-10-15 (whose move)
    await fields();
    const poster = await company(); const holder = await company();
    const j = await posted(poster.actor, { paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 } });
    await acceptNow({ jobId: j.jobId }, { actor: holder.actor });
    const p = (await workList(poster.co.id)).rows.find((r) => r.id === j.jobId)!;
    expect(p.move).toBe("fund £896"); // the price and Pantara's fee on top
    const h = (await workList(holder.co.id)).rows.find((r) => r.id === j.jobId)!;
    expect(h.move).toBe("deliver"); expect(h.fundingNote).toContain("has not funded £800 yet"); // the holder may still deliver; the row says the money is not in
    // the holder's card waits on the price, as the job page and the note do: the fee on top is the poster's to pay, not the holder's to see (2026-11-23)
    expect(h.fundWait).toMatch(/ to fund £800$/); expect(h.waitsOn).toBeNull();
    const open = await posted(poster.actor);
    expect((await workList(poster.co.id)).rows.find((r) => r.id === open.jobId)!.waitsOn).toBe("a company to accept");
  });

});

describe("C.md group C fixes (2026-10-17)", () => {
  it("a job offered straight to one company is not on the market: nobody else sees, takes, bids on, asks about or saves it; the invitee does", async () => {
    // @spec §Posting work · 5, U3; §The market · U1 (C.md C6)
    await fields();
    const poster = await company(); const chosen = await company(); const stranger = await company();
    const tag = `dj${Date.now().toString(36)}`;
    const { jobId, code } = shows(await post(body({ title: `${tag} for one company`, inviteCompanyId: chosen.co.id, visibility: "public" }), { actor: poster.actor }));
    const onMarket = async (a: Actor | null) => (await market({ q: tag }, a)).rows.map((r) => r.code);
    expect(await onMarket(stranger.actor)).toEqual([]);
    expect(await marketCount({ q: tag }, stranger.actor)).toBe(0);
    expect(await onMarket(null)).toEqual([]);
    expect(await jobByCode(code, stranger.actor)).toBeNull();
    expect(await acceptNow({ jobId }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await counterOffer({ jobId, price: "90000" }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await ask({ jobId, body: "Is it still free?" }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await saveJob({ jobId }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "not-found" });
    await look({ jobId }, { actor: stranger.actor });
    expect(await lookingNow(jobId)).toBe(0); // not counted either
    // the invitee and the poster see it on its page, never on the market (verify-CD COULD-3); the invitee takes it with plain Accept, and the offer is answered
    expect(await onMarket(chosen.actor)).toEqual([]);
    expect(await marketCount({ q: tag }, chosen.actor)).toBe(0);
    expect(await onMarket(poster.actor)).toEqual([]);
    expect((await jobByCode(code, chosen.actor))!.direct).toBe(true);
    expect((await acceptNow({ jobId }, { actor: chosen.actor })).ok).toBe(true);
    expect(await db().selectFrom("job_invitations").select("state").where("job_id", "=", jobId).where("company_id", "=", chosen.co.id).executeTakeFirst()).toEqual({ state: "accepted" });
    expect((await jobByCode(code, chosen.actor))!.holder_company_id).toBe(chosen.co.id);
    // offered on to a second company after a decline: they see it, the first company that declined does not
    const second = shows(await post(body({ title: `${tag} second`, inviteCompanyId: chosen.co.id }), { actor: poster.actor }));
    const inv = (await db().selectFrom("job_invitations").select("id").where("job_id", "=", second.jobId).executeTakeFirstOrThrow()).id;
    expect((await respondToInvitation({ invitationId: inv, decision: "decline" }, { actor: chosen.actor })).ok).toBe(true);
    expect(await jobByCode(second.code, chosen.actor)).toBeNull();
    expect((await invite({ jobId: second.jobId, companyId: stranger.co.id }, { actor: poster.actor })).ok).toBe(true);
    expect((await jobByCode(second.code, stranger.actor))!.code).toBe(second.code);
    // withdrawn and re-posted, it stays off the market
    expect((await withdraw({ jobId: second.jobId, reason: "Scope moved" }, { actor: poster.actor })).ok).toBe(true);
    const again = await repost({ jobId: second.jobId }, { actor: poster.actor });
    expect(again.ok).toBe(true); if (again.ok) expect(again.says).toContain("not on the market");
    const third = await company();
    expect(await onMarket(third.actor)).toEqual([]);
  });

  it("an open job past its deadline cannot be taken, bid on or offered, even before the hourly expiry; the market no longer lists it", async () => {
    // @spec §A job · 9, U1; §The market · 1 (C.md C17)
    await fields();
    const poster = await company(); const taker = await company(); const invitee = await company();
    const tag = `pd${Date.now().toString(36)}`;
    const { jobId, code } = await posted(poster.actor, { title: `${tag} late` });
    const inv = shows(await invite({ jobId, companyId: invitee.co.id }, { actor: poster.actor }));
    const offer = shows(await counterOffer({ jobId, price: "90000" }, { actor: taker.actor }));
    await db().updateTable("jobs").set({ deadline: new Date(Date.now() - 60_000) }).where("id", "=", jobId).execute();
    const late = await acceptNow({ jobId }, { actor: taker.actor });
    expect(late).toMatchObject({ ok: false, code: "past-deadline" }); if (!late.ok) expect(late.says).toContain("deadline has passed");
    expect(await respondToInvitation({ invitationId: inv.invitationId, decision: "accept" }, { actor: invitee.actor })).toMatchObject({ ok: false, code: "past-deadline" });
    expect(await counterOffer({ jobId, price: "95000" }, { actor: taker.actor })).toMatchObject({ ok: false, code: "past-deadline" });
    expect(await decideCounterOffer({ offerId: offer.offerId, decision: "accept" }, { actor: poster.actor })).toMatchObject({ ok: false, code: "past-deadline" });
    expect(await invite({ jobId, companyId: taker.co.id }, { actor: poster.actor })).toMatchObject({ ok: false, code: "past-deadline" });
    const gate = await acceptGateFor(taker.actor, { company_id: poster.co.id, field_id: "PR", requires_licence_kind: null, deadline: new Date(Date.now() - 60_000) });
    expect(gate.ok).toBe(false);
    expect((await market({ q: tag }, taker.actor)).rows.map((r) => r.code)).toEqual([]);
    expect(await marketCount({ q: tag }, taker.actor)).toBe(0);
    expect((await jobByCode(code, poster.actor))!.state).toBe("open"); // still open until the sweep; only taking it is over
    // an offer that brings a new, future deadline is the poster's to agree
    const fresh = await posted(poster.actor, { title: `${tag} re-dated` });
    const o2 = shows(await counterOffer({ jobId: fresh.jobId, deadline: new Date(Date.now() + 3 * 86400_000) }, { actor: taker.actor }));
    await db().updateTable("jobs").set({ deadline: new Date(Date.now() - 60_000) }).where("id", "=", fresh.jobId).execute();
    expect((await decideCounterOffer({ offerId: o2.offerId, decision: "accept" }, { actor: poster.actor })).ok).toBe(true);
  });

  it("a saved search's notification opens the Market on every saved filter: words, field, price in major units, currency, payment and date", async () => {
    // @spec §The market · 7, U4 (C.md C7)
    expect(marketHref({ q: "pricewindow", priceMin: "10000", priceMax: "30050", paymentKind: "fiat", dueBefore: "2026-12-01", currency: "EUR", field: "PR" }))
      .toBe("/market?q=pricewindow&field=PR&pay=fiat&due=2026-12-01&cur=EUR&min=100&max=300.50");
    expect(marketHref({ priceMax: "30000" })).toBe("/market?cur=GBP&max=300"); // saved before searches kept a currency: read in pounds, as the evaluation reads it
    expect(marketHref({})).toBe("/market");
    await fields();
    const poster = await company(); const me = await company();
    const tag = `ss${Date.now().toString(36)}`;
    shows(await saveSearch({ name: "Window", params: { q: tag, priceMin: "10000", priceMax: "30000", paymentKind: "fiat", currency: "GBP" } }, { actor: me.actor }));
    await new Promise((r) => setTimeout(r, 20));
    await posted(poster.actor, { title: `${tag} cheap`, price: "20000" });
    await posted(poster.actor, { title: `${tag} dear`, price: "90000" });
    await posted(poster.actor, { title: `${tag} dollars`, price: "20000", currency: "USD" });
    await enqueue("searches.evaluate"); await runOnce(10_000, "test");
    const n = await db().selectFrom("notifications").select(["title", "href"]).where("person_id", "=", me.p.id).where("kind", "=", "search.matched").executeTakeFirstOrThrow();
    expect(n.title).toContain("1 new job matches");
    expect(n.href).toBe(`/market?q=${tag}&pay=fiat&cur=GBP&min=100&max=300`);
  });

  it("a handed-back job leaves the holder's work list and export, stays on the poster's, and keeps who held it in history", async () => {
    // @spec §A job · 6; §The work list · 1, 8 (C.md C11)
    await fields();
    const poster = await company(); const holder = await company();
    const { jobId, code } = await posted(poster.actor);
    await acceptNow({ jobId }, { actor: holder.actor });
    expect((await workList(holder.co.id)).rows.map((r) => r.code)).toContain(code);
    expect((await handBack({ jobId, reason: "Cannot start this month" }, { actor: holder.actor })).ok).toBe(true);
    expect((await workList(holder.co.id)).rows.map((r) => r.code)).not.toContain(code);
    const mine = (await workList(poster.co.id)).rows.find((r) => r.code === code)!;
    expect(mine).toMatchObject({ state: "handed_back", mine: false });
    expect((await workList(poster.co.id)).ended.map((r) => r.code)).toContain(code);
    const ev = (await historyOf(jobId)).find((e) => e.name === "job.handed_back")!;
    expect(ev.actor_company).toBe(`Company ${holder.co.handle}`);
    expect((ev.data as { holderCompanyId: string }).holderCompanyId).toBe(holder.co.id);
  });

  it("after a counter-offer is accepted, history says the offerer accepted the job and the poster decided the offer", async () => {
    // @spec §A job · 2, 5, U6 (C.md C10)
    await fields();
    const poster = await company(); const offerer = await company();
    const { jobId } = await posted(poster.actor);
    const o = shows(await counterOffer({ jobId, price: "95000" }, { actor: offerer.actor }));
    expect((await decideCounterOffer({ offerId: o.offerId, decision: "accept" }, { actor: poster.actor })).ok).toBe(true);
    const h = await historyOf(jobId);
    expect(h.find((e) => e.name === "job.counter_decided")!.actor_company).toBe(`Company ${poster.co.handle}`);
    const accepted = h.find((e) => e.name === "job.accepted")!;
    expect(accepted.actor_company).toBe(`Company ${offerer.co.handle}`);
    expect(accepted).not.toHaveProperty("actor_email"); // never an email, to anyone (24 E-7)
    expect(await db().selectFrom("holds").select("state").where("job_id", "=", jobId).executeTakeFirst()).toEqual({ state: "pending" }); // the hold still opens on acceptance
  });

  it("a job's history and ticks name people only to its two sides and operators; an operator's act reads Pantara; no email is ever selected (24 E-7)", async () => {
    await fields();
    const poster = await company(); const holder = await company(); const outsider = await company();
    await db().updateTable("persons").set({ name: "Pat Poster" }).where("id", "=", poster.p.id).execute();
    await db().updateTable("persons").set({ name: "Hal Holder" }).where("id", "=", holder.p.id).execute();
    const staff = await makePerson({ operator: true });
    await db().updateTable("persons").set({ name: "Ops Person" }).where("id", "=", staff.id).execute();
    const { jobId } = await posted(poster.actor);
    expect((await acceptNow({ jobId }, { actor: holder.actor })).ok).toBe(true);
    expect((await tickCriterion({ jobId, criterion: 0, on: true }, { actor: holder.actor })).ok).toBe(true);
    await db().insertInto("events").values({ id: crypto.randomUUID(), name: "job.dispute_decided", subject_type: "job", subject_id: jobId, actor_person_id: staff.id, actor_company_id: null, data: {} }).execute();
    const opsActor = await actorFor(staff.id);
    const posted_ = (h: Awaited<ReturnType<typeof historyOf>>) => h.find((e) => e.name === "job.posted")!;
    const decided = (h: Awaited<ReturnType<typeof historyOf>>) => h.find((e) => e.name === "job.dispute_decided")!;
    for (const v of [null, outsider.actor]) {
      const h = await historyOf(jobId, v);
      expect(posted_(h)).toMatchObject({ who: `Company ${poster.co.handle}`, actor_name: null });
      expect(decided(h)).toMatchObject({ who: "Pantara", actor_name: null });
      expect(h.every((e) => !("actor_email" in e))).toBe(true);
      expect((await criterionTicksOf(jobId, v)).every((t) => t.person === null)).toBe(true);
    }
    expect(posted_(await historyOf(jobId, holder.actor)).actor_name).toBe("Pat Poster");
    expect(decided(await historyOf(jobId, poster.actor))).toMatchObject({ who: "Pantara", actor_name: null }); // the staff member is not named to the parties
    expect(decided(await historyOf(jobId, opsActor)).actor_name).toBe("Ops Person");
    expect((await criterionTicksOf(jobId, poster.actor))[0]!.person).toBe("Hal Holder");
  });

  it("the work list's dates take in the whole of the last day in the member's zone; the counterparty filter finds a handle or a name in part", async () => {
    // @spec §The work list · 6 (C.md C14)
    await fields();
    const poster = await company(); const holder = await company();
    await db().updateTable("companies").set({ name: "Halide Poster Works" }).where("id", "=", poster.co.id).execute();
    const { jobId, code } = await posted(poster.actor);
    await acceptNow({ jobId }, { actor: holder.actor });
    for (const tz of ["Europe/London", "Pacific/Auckland", "America/Los_Angeles"]) {
      const today = instantToWall(new Date(), tz).slice(0, 10);
      const rows = (await workList(poster.co.id, { from: dayEdge(today, tz, "start"), to: dayEdge(today, tz, "end") })).rows.map((r) => r.code);
      expect(rows).toContain(code);
    }
    expect(dayEdge("2026-10-31", "Europe/London", "end")!.toISOString()).toBe("2026-10-31T23:59:59.999Z"); // after the clocks go back
    expect(dayEdge("2026-07-01", "Europe/London", "start")!.toISOString()).toBe("2026-06-30T23:00:00.000Z");
    expect(dayEdge("2026-12-31", "UTC", "end")!.toISOString()).toBe("2026-12-31T23:59:59.999Z");
    expect((await workList(holder.co.id, { counterparty: "Halide Poster" })).rows.map((r) => r.code)).toEqual([code]);
    expect((await workList(holder.co.id, { counterparty: `@${poster.co.handle}` })).rows.map((r) => r.code)).toEqual([code]);
    expect((await workList(holder.co.id, { counterparty: "nobody-by-this-name" })).rows).toEqual([]);
  });

  it("a market price range and a price order never compare amounts across currencies", async () => {
    // @spec §The market · 2, 4 (C.md C7)
    await fields();
    const poster = await company();
    const tag = `cu${Date.now().toString(36)}`;
    const gbp7 = await posted(poster.actor, { title: `${tag} a`, price: "70000" });
    const usd8 = await posted(poster.actor, { title: `${tag} b`, price: "80000", currency: "USD" });
    const gbp11 = await posted(poster.actor, { title: `${tag} c`, price: "110000" });
    const codes = async (p: Parameters<typeof market>[0]) => (await market({ q: tag, ...p }, poster.actor)).rows.map((r) => r.code);
    expect(await codes({ priceMin: 60000n, priceMax: 90000n, currency: "USD" })).toEqual([usd8.code]);
    expect(await codes({ priceMin: 60000n, priceMax: 90000n })).toEqual([gbp7.code]); // no currency chosen: the range is in pounds
    expect(await codes({ currency: "GBP", sort: "price_asc" })).toEqual([gbp7.code, gbp11.code]);
    expect(await codes({ sort: "price_asc", preferCurrency: "GBP" })).toEqual([gbp7.code, gbp11.code, usd8.code]); // $800 never sits between £700 and £1,100
    expect(await codes({ sort: "price_desc", preferCurrency: "USD" })).toEqual([usd8.code, gbp11.code, gbp7.code]);
  });
});

describe("saved searches at scale (review 24 L-14)", () => {
  it("runs in batches through the queue cursor, and a search announces a posting once even when its clock-based mark is lost", async () => {
    await fields();
    const poster = await company(); const me = await company();
    const tag = `zb${Date.now().toString(36)}`;
    const s = shows(await saveSearch({ name: "Batched", params: { q: tag } }, { actor: me.actor }));
    await db().insertInto("saved_searches").values(Array.from({ length: SEARCH_BATCH }, (_, i) => ({ id: crypto.randomUUID(), company_id: me.co.id, person_id: me.p.id, name: `filler ${i}`, params: JSON.stringify({ q: `${tag}none${i}` }), last_run_at: new Date(0) }))).execute();
    await new Promise((r) => setTimeout(r, 20));
    await posted(poster.actor, { title: `${tag} first` });
    const job = await enqueue("searches.evaluate"); await runOnce(20_000, "test");
    const row = await db().selectFrom("jobs_queue").select(["done_at", "payload"]).where("id", "=", job).executeTakeFirstOrThrow();
    expect(row.done_at).not.toBeNull();
    expect((row.payload as { _cursor?: unknown })._cursor).toBeTruthy(); // it took more than one step
    expect((await db().selectFrom("saved_searches").select("id").where("person_id", "=", me.p.id).where("last_run_at", "<", new Date(Date.now() - 60_000)).execute()).length).toBe(0); // every one ran
    expect((await notices(me.p.id)).filter((k) => k === "search.matched").length).toBe(1);
    // the watermark is the newest posting told, not last_run_at: losing the clock mark tells nobody again
    await db().updateTable("saved_searches").set({ last_run_at: new Date(0) }).where("id", "=", s.searchId).execute();
    await enqueue("searches.evaluate"); await runOnce(20_000, "test");
    expect((await notices(me.p.id)).filter((k) => k === "search.matched").length).toBe(1);
    await new Promise((r) => setTimeout(r, 20));
    await posted(poster.actor, { title: `${tag} second` });
    await enqueue("searches.evaluate"); await runOnce(20_000, "test");
    expect((await notices(me.p.id)).filter((k) => k === "search.matched").length).toBe(2);
  });
});

describe("My Work and Home at volume (25 F-2, F-13)", () => {
  it("counts and totals every job in SQL, draws 50 cards a band, and pages a band through all of them", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const now = Date.now(); const jobs: Record<string, unknown>[] = [];
    const add = (i: number, state: string, deadline: Date, price = 1000) => { const id = crypto.randomUUID(); jobs.push({ id, code: `J-WV${id.slice(-6).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: poster.co.id, holder_company_id: holder.co.id, title: `Vol ${i}`, field_id: "PR", price, currency: "GBP", state, posted_at: new Date(now - 86400_000), accepted_at: new Date(now - 3600_000), deadline }); };
    for (let i = 0; i < 70; i++) add(i, "accepted", new Date(now + (30 + i) * 86400_000)); // later: the holder delivers
    for (let i = 70; i < 75; i++) add(i, "accepted", new Date(now - (80 - i) * 3600_000)); // overdue, Vol 70 the longest
    for (let i = 75; i < 80; i++) add(i, "delivered", new Date(now + 3 * 86400_000 + i * 60_000), 2000); // this week, both sides still to tick
    await db().insertInto("jobs").values(jobs as never).execute();

    const b = await workBoard(holder.co.id, {});
    expect(b.side).toBe("held");
    expect(b.heldCount).toBe(80); expect(b.sideCount).toBe(80);
    expect(b.counts).toMatchObject({ later: 70, overdue: 5, week: 5 });
    expect(b.yours).toBe(80); // deliver 75, confirm 5
    expect(b.owed).toEqual({ lead: { currency: "GBP", minor: 10_000n }, others: 0, n: 5 });
    expect(b.atRisk).toEqual({ lead: { currency: "GBP", minor: 5000n }, others: 0, n: 5 });
    const later = b.groups.find((g) => g.id === "later")!;
    expect(later.rows).toHaveLength(BAND_PAGE); expect(later.count).toBe(70); expect(later.more).toBe(true);
    expect(later.rows[0]!.title).toBe("Vol 0"); // soonest deadline first
    expect(b.timeline!.dots).toHaveLength(80);
    expect(b.nearest?.title).toBe("Vol 70");

    // a band on its own pages through every job in it, each once
    const p1 = await workBoard(holder.co.id, {}, { band: "later" }); const p2 = await workBoard(holder.co.id, {}, { band: "later", page: 2 });
    expect(p1.groups.map((g) => g.id)).toEqual(["later"]); expect(p1.more).toBe(true); expect(p2.more).toBe(false);
    const ids = [...p1.groups[0]!.rows, ...p2.groups[0]!.rows].map((r) => r.id);
    expect(ids).toHaveLength(70); expect(new Set(ids).size).toBe(70);

    // Home: figures only, over every row
    const h = await workFigures(holder.co.id);
    expect(h).toMatchObject({ total: 80, held: 80, overdue: 5, active: 80, toMove: 80, ready: 80 });
    expect(h.moves.map((m) => m.title)).toEqual(["Vol 70", "Vol 71", "Vol 72", "Vol 73", "Vol 74", "Vol 75"]);
    const ph = await workFigures(poster.co.id);
    expect(ph).toMatchObject({ total: 80, held: 0, toMove: 5, ready: 5 }); // the delivered five wait on the poster's tick too
    expect(ph.owed).toEqual({});
    expect((await workFigures(holder.co.id)).owed).toEqual({ GBP: 10_000n });
  });

  it("a job with no deadline that waits on your move sits in its own band, and the side switch leaves out withdrawn jobs (26 V-2)", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const fund = await posted(poster.actor); await acceptNow({ jobId: fund.jobId }, { actor: holder.actor }); // the poster's move: fund it
    const waits = await posted(poster.actor, { paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 } }); await acceptNow({ jobId: waits.jobId }, { actor: holder.actor }); // waits on the holder to deliver
    const open = await posted(poster.actor); // waits on a company to accept
    const gone = await posted(poster.actor); expect((await withdraw({ jobId: gone.jobId, reason: "Budget moved" }, { actor: poster.actor })).ok).toBe(true);
    await db().updateTable("jobs").set({ deadline: null }).where("id", "in", [fund.jobId, waits.jobId, open.jobId, gone.jobId]).execute();

    const b = await workBoard(poster.co.id, {}, { side: "issued" });
    const bandOfJob = (id: string) => b.groups.find((g) => g.rows.some((r) => r.id === id))?.id;
    expect(bandOfJob(fund.jobId)).toBe("move");
    expect(bandOfJob(open.jobId)).toBe("undated"); expect(bandOfJob(waits.jobId)).toBe("undated");
    expect(bandOfJob(gone.jobId)).toBe("rest");
    expect(b.counts.move).toBe(b.yours); // every job the hero counts as waiting on you is drawn under "Your move"
    expect(b.issuedCount).toBe(4); expect(b.issuedLive).toBe(3); expect(b.sideCount).toBe(4); // "You are waiting on" counts live jobs; "Everything" still draws all
  });
});

describe("next up on My Work (26 C-20)", () => {
  it("is the job due next: a dated job waiting on the poster's money leads a ready job with no deadline", async () => {
    await fields();
    const poster = await company(); const holder = await company();
    const now = Date.now();
    const job = (title: string, deadline: Date | null) => { const id = crypto.randomUUID(); return { id, code: `J-NX${id.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: poster.co.id, holder_company_id: holder.co.id, title, field_id: "PR", price: 1000, currency: "GBP", state: "accepted", posted_at: new Date(now - 86400_000), accepted_at: new Date(now - 3600_000), deadline, payment_terms: JSON.stringify({ hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }) }; };
    const undated = job("No deadline", null); const dated = job("Due in 13 days", new Date(now + 13 * 86400_000));
    await db().insertInto("jobs").values([undated, dated] as never).execute();
    await db().insertInto("holds").values({ id: crypto.randomUUID(), job_id: dated.id, amount: 1000, currency: "GBP", payer_company_id: poster.co.id, payee_company_id: holder.co.id, rail: "manual", state: "pending" }).execute(); // not funded yet
    const b = await workBoard(holder.co.id, {});
    expect(b.nearest?.title).toBe("Due in 13 days");
  });
});
