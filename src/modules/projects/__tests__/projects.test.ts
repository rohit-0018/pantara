import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "../events";
import { post, withdraw } from "@/modules/jobs/acts/post";

import { deliver, confirm } from "@/modules/jobs/acts/move";
import { create, addJob, removeJob, reorder, setDependency, removeDependency, inviteCompany, respondToInvite, REINVITE_DAYS } from "../acts/project";
import { projectByCode, projectsOf, invitationsFor } from "../queries";
import { projectView, projectBoard } from "../project-queries";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
const job = async (actor: Awaited<ReturnType<typeof company>>["actor"], title: string, price = "1000") => shows(await post({ title, description: "", fieldId: "PR", price, currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor }));

describe("projects", () => {
  it("a withdrawn step ends: it neither runs nor costs, and the project finishes without it", async () => {
    await fields();
    const me = await company(), h = await company();
    const a = await job(me.actor, "A entity", "1000"), b = await job(me.actor, "B instrument", "2000");
    const p = shows(await create({ title: "The raise", jobIds: [a.jobId, b.jobId] }, { actor: me.actor }));
    expect((await withdraw({ jobId: b.jobId, reason: "Not needed any more" }, { actor: me.actor })).ok).toBe(true);
    let v = (await projectByCode(p.code, me.actor))!;
    expect(v.jobs.find((j) => j.code === b.code)!.derived).toBe("ended");
    expect(v.totals).toEqual({ cost: { GBP: 1000n }, committed: {}, remaining: { GBP: 1000n } });
    // the page's chain has a word for an ended step, and the list's block leaves its price out (walkthrough 2026-10-23 R5: the page failed)
    const view = (await projectView(p.code, me.actor))!;
    expect(view.chain).toMatchObject({ open: 1, ended: 1 });
    expect(view.jobs.find((j) => j.code === b.code)!.link).toBe("ended");
    const block = (await projectBoard(me.co.id, me.actor)).yours.find((x) => x.code === p.code)!;
    expect(block.cost).toEqual({ GBP: 1000n });
    expect(block.segments.find((x) => x.code === b.code)!.link).toBe("ended");
    await acceptNow({ jobId: a.jobId }, { actor: h.actor }); await deliver({ jobId: a.jobId }, { actor: h.actor });
    await confirm({ jobId: a.jobId }, { actor: h.actor }); await confirm({ jobId: a.jobId }, { actor: me.actor });
    v = (await projectByCode(p.code, me.actor))!;
    expect(v.state).toBe("done");
    expect(v.totals.remaining).toEqual({});
  });

  it("a project is jobs with an order; dependencies are rows; a loop is refused by the database; state, cost and timeline are derived", async () => {
    // @spec §Projects · 1, 2, 3, 5, 8, U1, U4, U5
    await fields();
    const me = await company();
    const a = await job(me.actor, "A entity", "1000"), b = await job(me.actor, "B instrument", "2000"), c = await job(me.actor, "C round", "3000");
    const p = shows(await create({ title: "The raise", jobIds: [a.jobId, b.jobId] }, { actor: me.actor }));
    expect(p.code).toMatch(/^P-RJ[A-Z2-9]{5}$/);
    expect((await addJob({ projectId: p.id, jobId: c.jobId }, { actor: me.actor })).ok).toBe(true);
    const stranger = await company();
    expect(await addJob({ projectId: p.id, jobId: (await job(stranger.actor, "theirs")).jobId }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-yours" });
    expect(await addJob({ projectId: p.id, jobId: c.jobId }, { actor: stranger.actor })).toMatchObject({ ok: false, code: "not-allowed" });
    expect((await setDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: me.actor })).ok).toBe(true);
    expect((await setDependency({ projectId: p.id, jobId: c.jobId, dependsOnJobId: b.jobId }, { actor: me.actor })).ok).toBe(true);
    const loop = await setDependency({ projectId: p.id, jobId: a.jobId, dependsOnJobId: c.jobId }, { actor: me.actor });
    expect(loop).toMatchObject({ ok: false, code: "cycle" });
    expect(await setDependency({ projectId: p.id, jobId: a.jobId, dependsOnJobId: a.jobId }, { actor: me.actor })).toMatchObject({ ok: false, code: "self" });
    let v = (await projectByCode(p.code, me.actor))!;
    expect(v.jobs.map((j) => [j.code, j.derived])).toEqual([[a.code, "open"], [b.code, "blocked"], [c.code, "blocked"]]);
    expect(v.state).toBe("open"); // a chain always has later steps waiting: the project is named by what can move (design/22)
    expect(v.totals).toEqual({ cost: { GBP: 6000n }, committed: {}, remaining: { GBP: 6000n } });
    expect(await db().selectFrom("projects").select("state_cache").where("id", "=", p.id).executeTakeFirst()).toEqual({ state_cache: null });
    expect((await reorder({ projectId: p.id, jobIds: [c.jobId, b.jobId, a.jobId] }, { actor: me.actor })).ok).toBe(true);
    expect((await projectByCode(p.code, me.actor))!.jobs.map((j) => j.code)).toEqual([c.code, b.code, a.code]);
    expect(await projectByCode(p.code, stranger.actor)).toBeNull();
    expect((await projectsOf(me.co.id)).map((x) => x.code)).toEqual([p.code]);

    // the holder of B is told once when A is done (SPEC §Projects · 6, U2); each job can have a different holder (4)
    const h1 = await company(); const h2 = await company();
    await acceptNow({ jobId: a.jobId }, { actor: h1.actor });
    expect(await acceptNow({ jobId: b.jobId }, { actor: h2.actor })).toMatchObject({ ok: false, code: "blocked-step" }); // a waiting step cannot be taken (26 C-12)
    await deliver({ jobId: a.jobId }, { actor: h1.actor });
    await confirm({ jobId: a.jobId }, { actor: h1.actor }); await confirm({ jobId: a.jobId }, { actor: me.actor });
    expect((await acceptNow({ jobId: b.jobId }, { actor: h2.actor })).ok).toBe(true); // once A is done, B is takeable
    v = (await projectByCode(p.code, me.actor))!;
    expect(v.jobs.find((j) => j.code === b.code)!.derived).toBe("running");
    expect(v.jobs.find((j) => j.code === c.code)!.derived).toBe("blocked");
    expect(v.totals.committed).toEqual({ GBP: 3000n });
    expect(v.totals.remaining).toEqual({ GBP: 5000n });
    expect(v.timeline.map((t) => `${t.code}:${t.what}`)).toEqual(expect.arrayContaining([`${a.code}:posted`, `${a.code}:accepted`, `${a.code}:delivered`, `${a.code}:confirmed`]));
    const told = await db().selectFrom("notifications").select("kind").where("person_id", "=", h2.p.id).where("kind", "=", "project.step_unblocked").execute();
    expect(told.length).toBe(0); // h2 took B after A was done: nothing waited, so nothing to unblock (the next test covers the notice)
    expect((await removeDependency({ projectId: p.id, jobId: c.jobId, dependsOnJobId: b.jobId }, { actor: me.actor })).ok).toBe(true);
    expect((await projectByCode(p.code, me.actor))!.jobs.find((j) => j.code === c.code)!.derived).toBe("open");
    expect((await removeJob({ projectId: p.id, jobId: c.jobId }, { actor: me.actor })).ok).toBe(true);
    expect((await projectByCode(p.code, me.actor))!.jobs.length).toBe(2);
  });

  it("taking away what blocks a step tells its holder, and a step blocked again is told again when it clears (gap P2-13)", async () => {
    // @spec §Projects · 6, U2
    await fields();
    const me = await company(); const h = await company();
    const a = await job(me.actor, "A entity"), b = await job(me.actor, "B instrument"), c = await job(me.actor, "C round");
    const p = shows(await create({ title: "The raise", jobIds: [a.jobId, b.jobId, c.jobId] }, { actor: me.actor }));
    await acceptNow({ jobId: b.jobId }, { actor: h.actor }); // taken first: a waiting step cannot be taken (26 C-12), but one held can be made to wait
    await setDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: me.actor });
    const told = async () => (await db().selectFrom("notifications").select("kind").where("person_id", "=", h.p.id).where("kind", "=", "project.step_unblocked").execute()).length;
    expect(await told()).toBe(0);
    expect((await removeDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: me.actor })).ok).toBe(true);
    expect(await told()).toBe(1);
    expect((await removeDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: me.actor })).ok).toBe(true); // nothing left to remove: not told twice
    expect(await told()).toBe(1);
    // blocked again by C, then C leaves the project: a new blocked spell, so a new notice
    await setDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: c.jobId }, { actor: me.actor });
    expect((await removeJob({ projectId: p.id, jobId: c.jobId }, { actor: me.actor })).ok).toBe(true);
    expect(await told()).toBe(2);
    // blocked again by A, and A is confirmed: told a third time
    await setDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: me.actor });
    const ha = await company();
    await acceptNow({ jobId: a.jobId }, { actor: ha.actor }); await deliver({ jobId: a.jobId }, { actor: ha.actor });
    await confirm({ jobId: a.jobId }, { actor: ha.actor }); await confirm({ jobId: a.jobId }, { actor: me.actor });
    expect(await told()).toBe(3);
  });

  it("a company is invited with a defined part and can join or decline", async () => {
    // @spec §Projects · 7, U3
    await fields();
    const me = await company(); const them = await company();
    const p = shows(await create({ title: "Launch", jobIds: [] }, { actor: me.actor }));
    expect(await inviteCompany({ projectId: p.id, companyId: me.co.id, part: "x" }, { actor: me.actor })).toMatchObject({ ok: false, code: "self" });
    expect((await inviteCompany({ projectId: p.id, companyId: them.co.id, part: "Security review" }, { actor: me.actor })).ok).toBe(true);
    expect((await invitationsFor(them.co.id))[0]).toMatchObject({ code: p.code, part: "Security review", state: "invited" });
    expect((await projectByCode(p.code, them.actor))?.invitation).toMatchObject({ part: "Security review", state: "invited" }); // the invited company reads the page and answers on it (QA 2026-10-16, row 31)
    expect((await projectByCode(p.code, them.actor))?.isMember).toBe(false);
    expect((await respondToInvite({ projectId: p.id, decision: "join" }, { actor: them.actor })).ok).toBe(true);
    expect((await projectByCode(p.code, them.actor))?.isMember).toBe(true);
    expect(await respondToInvite({ projectId: p.id, decision: "decline" }, { actor: them.actor })).toMatchObject({ ok: false, code: "already-decided" });
    expect((await db().selectFrom("notifications").select("kind").where("person_id", "=", them.p.id).execute()).map((n) => n.kind)).toContain("project.invited");
    // the inviter hears the answer (26 N-18)
    expect(await db().selectFrom("notifications").select(["title", "body", "href"]).where("person_id", "=", me.p.id).where("kind", "=", "project.joined").execute()).toEqual([{ title: `${them.actor.companyName} joined Launch`, body: "Their part: Security review", href: `/projects/${p.code}` }]);
  });
  it("a step that waits on another says so to whoever could take it, before and after accepting; a company holding a step sees the project listed", async () => {
    // @spec §Projects · 2 (see which jobs are blocked), 4, 9 (titles beside codes); QA D8
    await fields();
    const { stepNote, stepWords } = await import("../queries");
    const { projectBoard } = await import("../project-queries");
    const me = await company(); const taker = await company();
    const a = await job(me.actor, "A entity"), b = await job(me.actor, "B instrument");
    const p = shows(await create({ title: "The raise", jobIds: [a.jobId, b.jobId] }, { actor: me.actor }));
    await setDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: me.actor });
    expect(await stepNote(a.jobId, taker.actor)).toBeNull(); // nothing comes first
    const before = (await stepNote(b.jobId, taker.actor))!;
    // what it waits on carries where it stands, and the step that can be taken now is named (J-CPAAAKE)
    expect(before).toEqual({ step: 2, of: 2, waitsOn: [{ code: a.code, title: "A entity", state: "open", waiting: false }], unseen: 0, startHere: [{ code: a.code, title: "A entity" }] });
    expect(stepWords(before)).toBe(`This is step 2 of 2 in a project, and it waits on ${a.code} "A entity", not confirmed yet. It can be taken once that is confirmed; save it to find it again.`);
    // a waiting step cannot be taken: the refusal says what it waits on (26 C-12)
    const refused = await acceptNow({ jobId: b.jobId }, { actor: taker.actor });
    expect(refused).toMatchObject({ ok: false, code: "blocked-step" });
    if (!refused.ok) expect(refused.says).toContain(`waits on ${a.code} "A entity"`);
    const { cardFacts } = await import("@/modules/jobs/market-queries");
    const facts = await cardFacts([a.jobId, b.jobId], taker.actor);
    expect([...facts.waits.keys()]).toEqual([b.jobId]); // the market card says what it waits on, and how deep
    expect(facts.waits.get(b.jobId)).toEqual({ codes: [{ code: a.code, step: 1 }], unseen: 0, depth: 1 }); // the blocker named by its step number, so the card can say "waits for Step 1"
    expect(facts.steps.get(b.jobId)).toMatchObject({ step: 2, of: 2 });
    // made to wait after it was taken: the holder is told the same, in the holder's words
    await removeDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: me.actor });
    const took = await acceptNow({ jobId: b.jobId }, { actor: taker.actor });
    expect(took.ok).toBe(true);
    await setDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: me.actor });
    expect(stepWords((await stepNote(b.jobId, taker.actor))!, true)).toContain(`waits on ${a.code} "A entity", not confirmed yet. Hold it, but the work cannot start`);
    // held, never invited: the project is still the taker's to see in the list
    const board = await projectBoard(taker.co.id, taker.actor);
    expect(board.theirs.map((x) => x.code)).toEqual([p.code]);
    expect(board.figures.projects).toBe(1);
    expect((await projectByCode(p.code, taker.actor))!.timeline.find((t) => t.code === b.code && t.what === "accepted")).toMatchObject({ title: "B instrument" });
  });

  it("a step at the end of a chain says that what it waits on is itself waiting, and names the step that can be taken now", async () => {
    // J-CPAAAKE: step 9 of 9 named three steps, each blocked too, and nothing said where the project could start
    await fields();
    const { stepNote } = await import("../queries");
    const me = await company(); const taker = await company();
    const a = await job(me.actor, "A entity"), b = await job(me.actor, "B instrument"), c = await job(me.actor, "C market");
    const p = shows(await create({ title: "Chain", jobIds: [a.jobId, b.jobId, c.jobId] }, { actor: me.actor }));
    await setDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: me.actor });
    await setDependency({ projectId: p.id, jobId: c.jobId, dependsOnJobId: b.jobId }, { actor: me.actor });
    expect(await stepNote(c.jobId, taker.actor)).toEqual({ step: 3, of: 3, waitsOn: [{ code: b.code, title: "B instrument", state: "open", waiting: true }], unseen: 0, startHere: [{ code: a.code, title: "A entity" }] });
    await acceptNow({ jobId: a.jobId }, { actor: taker.actor });
    expect((await stepNote(c.jobId, taker.actor))!.startHere).toEqual([]); // the first step is taken: nothing open can start now
  });

  it("a holder of one step, an invited company and a direct invitee each see only the steps their visibility allows; the rest are counted, never named or priced", async () => {
    // P2-12 (SPEC §Projects · 2; §Societies · U5; §Posting work · 5)
    await fields();
    const me = await company(); const holder = await company(); const invited = await company(); const offered = await company();
    const societyId = crypto.randomUUID();
    await db().insertInto("door_kinds").values({ kind: "open", evaluator: "open", description: "Anyone may join." }).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("societies").values({ id: societyId, slug: `room-${societyId.slice(-6)}`, name: "Room", purpose: "A room for the test.", owner_company_id: me.co.id, door_kind: "open" }).execute();
    await db().insertInto("society_members").values({ society_id: societyId, company_id: me.co.id, role: "owner" }).execute();
    const base = { description: "", fieldId: "PR", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none" as const, kinds: ["fiat" as const], upfrontPct: 0 } };
    const a = await job(me.actor, "A public", "1000");
    const b = shows(await post({ ...base, title: "B room only", price: "2000", visibility: "society", societyId }, { actor: me.actor }));
    const c = shows(await post({ ...base, title: "C direct", price: "4000", visibility: "members", inviteCompanyId: offered.co.id }, { actor: me.actor }));
    const p = shows(await create({ title: "Mixed", jobIds: [a.jobId, b.jobId, c.jobId] }, { actor: me.actor }));
    expect((await acceptNow({ jobId: a.jobId }, { actor: holder.actor })).ok).toBe(true); // taken before it waits: a waiting step cannot be taken (26 C-12)
    await setDependency({ projectId: p.id, jobId: a.jobId, dependsOnJobId: b.jobId }, { actor: me.actor });
    await inviteCompany({ projectId: p.id, companyId: invited.co.id, part: "Review" }, { actor: me.actor });
    await inviteCompany({ projectId: p.id, companyId: offered.co.id, part: "Build" }, { actor: me.actor });

    const own = (await projectByCode(p.code, me.actor))!;
    expect(own.jobs.map((j) => j.code)).toEqual([a.code, b.code, c.code]);
    expect(own.unseen).toBe(0);
    for (const who of [holder, invited]) {
      const v = (await projectByCode(p.code, who.actor))!;
      expect(v.jobs.map((j) => j.code)).toEqual([a.code]);
      expect(v.unseen).toBe(2);
      expect(v.jobs[0]).toMatchObject({ derived: "blocked", waitsOn: [], blockedBy: [], unseenBlockers: 1 });
      expect(v.deps).toEqual([]);
      expect(v.totals.cost).toEqual({ GBP: 1000n });
      expect(v.timeline.every((t) => t.code === a.code)).toBe(true);
      expect(JSON.stringify(v.jobs, (_k, x) => (typeof x === "bigint" ? String(x) : x))).not.toMatch(/room only|C direct/);
    }
    expect((await projectByCode(p.code, offered.actor))!.jobs.map((j) => j.code)).toEqual([a.code, c.code]);
    const { projectBoard } = await import("../project-queries");
    const block = (await projectBoard(holder.co.id, holder.actor)).theirs.find((x) => x.code === p.code)!;
    expect(block).toMatchObject({ total: 1, unseen: 2, cost: { GBP: 1000n } });
    expect(block.segments.map((s) => s.code)).toEqual([a.code]);
    expect((await projectBoard(me.co.id, me.actor)).yours.find((x) => x.code === p.code)).toMatchObject({ total: 3, unseen: 0 });
  });

  it("a company that declined is not invited again, with a new note, until the wait is over (27 S-9)", async () => {
    // @spec §Messages L353 consent × §Projects · 7
    await fields();
    const me = await company(); const them = await company();
    const p = shows(await create({ title: "Launch", jobIds: [] }, { actor: me.actor }));
    expect((await inviteCompany({ projectId: p.id, companyId: them.co.id, part: "Review" }, { actor: me.actor })).ok).toBe(true);
    expect((await respondToInvite({ projectId: p.id, decision: "decline" }, { actor: them.actor })).ok).toBe(true);
    const invites = () => db().selectFrom("notifications").select("id").where("person_id", "=", them.p.id).where("kind", "=", "project.invited").execute();
    expect((await invites()).length).toBe(1);
    expect(await inviteCompany({ projectId: p.id, companyId: them.co.id, part: "Review, cheaper" }, { actor: me.actor })).toMatchObject({ ok: false, code: "declined" });
    expect((await invites()).length).toBe(1); // no second notice
    expect((await db().selectFrom("project_members").select(["state", "part"]).where("project_id", "=", p.id).where("company_id", "=", them.co.id).executeTakeFirstOrThrow())).toEqual({ state: "left", part: "Review" });
    await db().updateTable("events").set({ at: new Date(Date.now() - (REINVITE_DAYS + 1) * 86400_000) }).where("name", "=", "project.declined").where("subject_id", "=", p.id).execute();
    expect((await inviteCompany({ projectId: p.id, companyId: them.co.id, part: "Review" }, { actor: me.actor })).ok).toBe(true);
  });

  it("somebody signed in with no company reads nothing of a project that has an untaken job; the company that holds a job does (status report 2026-12-11, B12)", async () => {
    // @spec §Projects · U3
    await fields();
    const me = await company(), h = await company();
    const a = await job(me.actor, "Secret launch site");
    const p = shows(await create({ title: "The launch", jobIds: [a.jobId] }, { actor: me.actor }));
    const solo = await makePerson();
    const nobody = await actorFor(solo.id, null);
    expect(await projectByCode(p.code, nobody)).toBeNull(); // the job has no holder and they have no company: null is not null's holder
    expect(await projectView(p.code, nobody)).toBeNull();
    expect(await projectByCode(p.code, null)).toBeNull();
    expect(await projectByCode(p.code, h.actor)).toBeNull();
    await acceptNow({ jobId: a.jobId }, { actor: h.actor });
    expect((await projectByCode(p.code, h.actor))?.code).toBe(p.code);
    expect(await projectByCode(p.code, nobody)).toBeNull();
  });
});
