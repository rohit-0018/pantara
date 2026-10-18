import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "../events";
import { post } from "@/modules/jobs/acts/post";
import { accept } from "@/modules/jobs/acts/accept";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { create, addJob, removeJob, reorder, setDependency, removeDependency, inviteCompany, respondToInvite } from "../acts/project";
import { projectByCode, projectsOf, invitationsFor } from "../queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
const job = async (actor: Awaited<ReturnType<typeof company>>["actor"], title: string, price = "1000") => shows(await post({ title, description: "", fieldId: "PR", price, currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor }));

describe("projects", () => {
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
    await accept({ jobId: a.jobId }, { actor: h1.actor });
    await accept({ jobId: b.jobId }, { actor: h2.actor });
    await deliver({ jobId: a.jobId }, { actor: h1.actor });
    await confirm({ jobId: a.jobId }, { actor: h1.actor }); await confirm({ jobId: a.jobId }, { actor: me.actor });
    v = (await projectByCode(p.code, me.actor))!;
    expect(v.jobs.find((j) => j.code === b.code)!.derived).toBe("running");
    expect(v.jobs.find((j) => j.code === c.code)!.derived).toBe("blocked");
    expect(v.totals.committed).toEqual({ GBP: 3000n });
    expect(v.totals.remaining).toEqual({ GBP: 5000n });
    expect(v.timeline.map((t) => `${t.code}:${t.what}`)).toEqual(expect.arrayContaining([`${a.code}:posted`, `${a.code}:accepted`, `${a.code}:delivered`, `${a.code}:confirmed`]));
    const told = await db().selectFrom("notifications").select("kind").where("person_id", "=", h2.p.id).where("kind", "=", "project.step_unblocked").execute();
    expect(told.length).toBe(1);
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
    await setDependency({ projectId: p.id, jobId: b.jobId, dependsOnJobId: a.jobId }, { actor: me.actor });
    await accept({ jobId: b.jobId }, { actor: h.actor });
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
    await accept({ jobId: a.jobId }, { actor: ha.actor }); await deliver({ jobId: a.jobId }, { actor: ha.actor });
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
    expect(before).toEqual({ step: 2, of: 2, waitsOn: [{ code: a.code, title: "A entity" }], unseen: 0 });
    expect(stepWords(before)).toBe(`This is step 2 of 2 in a project, and it waits on ${a.code} "A entity", not confirmed yet. You can accept it now, but the work cannot start until that is confirmed; you are told when it is unblocked.`);
    const took = await accept({ jobId: b.jobId }, { actor: taker.actor });
    expect(took.ok).toBe(true);
    if (took.ok) expect(took.says).toContain(`waits on ${a.code} "A entity", not confirmed yet. Hold it, but the work cannot start`);
    // held, never invited: the project is still the taker's to see in the list
    const board = await projectBoard(taker.co.id);
    expect(board.theirs.map((x) => x.code)).toEqual([p.code]);
    expect(board.figures.projects).toBe(1);
    expect((await projectByCode(p.code, taker.actor))!.timeline.find((t) => t.code === b.code && t.what === "accepted")).toMatchObject({ title: "B instrument" });
  });
});
