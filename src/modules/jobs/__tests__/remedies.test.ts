// Where two sections meet (design/27-gaps/spec2.md): overdue taken work and a holder who can no longer act (S-2), re-posting with money
// and projects (S-3).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { enqueue, runOnce } from "@/core/jobs";
import "../jobs";
import "@/modules/money/events";
import "@/modules/records/events";
import { post, withdraw, repost } from "../acts/post";
import { create as createProject, setDependency } from "@/modules/projects/acts/project";
import { projectByCode } from "@/modules/projects/queries";
import { accept } from "../acts/accept";
import { takeBack, deliver } from "../acts/move";
import { fundHold, confirmReceipt } from "@/modules/money/acts/fund";
import { setMemberState } from "@/modules/admin/acts/members";
import { computeScore } from "@/modules/records/score";
import { OVERDUE_GRACE_DAYS } from "../schema";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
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
  const a = await accept({ jobId: j.jobId }, { actor: holder });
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
    expect({ ...h, amount: String(h.amount) }).toEqual({ state: "pending", amount: "80000", payer_company_id: poster.co.id });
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
    expect(await accept({ jobId: b2.jobId }, { actor: holder.actor })).toMatchObject({ ok: false, code: "blocked-step" });
    expect((await accept({ jobId: a2.jobId }, { actor: holder.actor })).ok).toBe(true);
  });
});
