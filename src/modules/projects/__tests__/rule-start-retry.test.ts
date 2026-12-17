// @spec Checklist 7.3, 10 · QA 15 Dec Q15-11: a Rule starts its work once per crossing, and the owner is told once, whatever fails
import { describe, it, expect, beforeAll, vi } from "vitest";

const fail = vi.hoisted(() => ({ notice: 0, seat: false }));
vi.mock("@/core/notify", async (orig) => {
  const real = await orig<typeof import("@/core/notify")>();
  return { ...real, notifyCompany: (...a: Parameters<typeof real.notifyCompany>) => { if (fail.notice > 0 && a[2].kind === "rule.crossed") { fail.notice--; return Promise.reject(new Error("notice failed")); } return real.notifyCompany(...a); } };
});
vi.mock("@/core/session", async (orig) => {
  const real = await orig<typeof import("@/core/session")>();
  return { ...real, actorForSeat: (...a: Parameters<typeof real.actorForSeat>) => { if (fail.seat) { fail.seat = false; return Promise.reject(new Error("seat read failed")); } return real.actorForSeat(...a); } };
});

import { sql } from "kysely";
import { db, tx } from "@/core/db/client";
import { emitEvent } from "@/core/events";
import { enqueue } from "@/core/jobs";
import { post } from "@/modules/jobs/acts/post";
import { ruleStart } from "@/modules/studio/jobs";
import { postRuleWork } from "@/modules/studio/acts/rules";
import { create } from "../acts/project";
import { setPot } from "../acts/pots";
import { setRule } from "../acts/rules";
import "../events";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const work = { title: "Fix the problems on cafe.co.uk", brief: "Fix every problem the weekly website check lists.", fieldId: "PR", criteria: ["Every problem fixed"], priceMinor: 100n, currency: "GBP" as const, days: 7 };
async function started() {
  const p0 = await makePerson(); const co = await makeCompany(p0.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p0.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p0.id, co.id, "owner");
  const a = shows(await post({ title: "Logo", description: "", fieldId: "PR", price: "100", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor })) as { jobId: string };
  const p = shows(await create({ title: "Cafe in Leeds", jobIds: [a.jobId] }, { actor })) as { id: string };
  await setPot({ projectId: p.id, name: "Website", sizeMinor: 30000n, currency: "GBP", period: "month", carryOver: false, askAboveMinor: 600n }, { actor });
  const ruleId = (shows(await setRule({ confirmed: true, projectId: p.id, watch: "site_problems", host: "cafe.co.uk", line: 0, action: "start", work }, { actor })) as { ruleId: string }).ruleId;
  await tx((t) => emitEvent(t, null, { name: "seo.site_checked", subjectType: "company", subjectId: co.id, data: { companyId: co.id, host: "cafe.co.uk", problems: 2 } }));
  const told = async () => (await db().selectFrom("notifications").select(["kind", "body"]).where("person_id", "=", p0.id).where("kind", "in", ["rule.crossed", "rule.held"]).execute());
  return { p, co, actor, ruleId, told, payload: { ruleId, rule: "cafe.co.uk passes every website check", found: "2 problems" } };
}

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

describe("studio.ruleStart when something fails", () => {
  it("a notice that fails never undoes the post; the retry posts nothing and tells once", async () => {
    const s = await started();
    fail.notice = 1;
    await expect(ruleStart(s.payload)).rejects.toThrow("notice failed");
    const jobs = () => db().selectFrom("jobs").select("code").where("project_id", "=", s.p.id).where("title", "=", work.title).execute();
    expect(await jobs()).toHaveLength(1);
    expect(await s.told()).toEqual([]);
    await ruleStart(s.payload);
    await ruleStart(s.payload);
    const [j] = await jobs();
    expect(await jobs()).toHaveLength(1);
    expect(await s.told()).toEqual([{ kind: "rule.crossed", body: `Cafe in Leeds · this week: 2 problems. Pantara started "${work.title}" within your limits, as ${j!.code}.` }]);
  });

  it("a read that fails on the last try still tells the owner and leaves the work on their list", async () => {
    const s = await started();
    const jobId = await enqueue("studio.ruleStart", s.payload);
    await db().updateTable("jobs_queue").set({ attempts: 7, max_attempts: 8 }).where("id", "=", jobId).execute();
    fail.seat = true;
    await expect(ruleStart(s.payload, jobId)).rejects.toThrow("seat read failed");
    expect(await s.told()).toEqual([{ kind: "rule.held", body: `Cafe in Leeds · this week: 2 problems. Pantara could not start "${work.title}"; it is on your to-do list.` }]);
    expect(await db().selectFrom("project_rules").select(["waiting", "held_why"]).where("id", "=", s.ruleId).executeTakeFirstOrThrow()).toEqual({ waiting: true, held_why: "Pantara could not start it. Post it yourself, or put it off." });
  });

  it("an earlier try that fails tells nobody yet: the job tries again", async () => {
    const s = await started();
    const jobId = await enqueue("studio.ruleStart", s.payload);
    fail.seat = true;
    await expect(ruleStart(s.payload, jobId)).rejects.toThrow("seat read failed");
    expect(await s.told()).toEqual([]);
  });

  it("work posted by hand just before a new crossing never makes that crossing count as worked (QA 15 Dec Q15-11)", async () => {
    const s = await started();
    const pot = await db().selectFrom("project_pots").select("id").where("project_id", "=", s.p.id).executeTakeFirstOrThrow();
    const limit = (askAboveMinor: bigint) => setPot({ projectId: s.p.id, potId: pot.id, name: "Website", sizeMinor: 30000n, currency: "GBP", period: "month", carryOver: false, askAboveMinor }, { actor: s.actor });
    await limit(0n);
    await ruleStart(s.payload); // held: Pantara asks first
    expect((await postRuleWork({ confirmed: true, ruleId: s.ruleId }, { actor: s.actor })).ok).toBe(true); // the owner posts it by hand
    await limit(600n);
    const check = (problems: number) => tx((t) => emitEvent(t, null, { name: "seo.site_checked", subjectType: "company", subjectId: s.co.id, data: { companyId: s.co.id, host: "cafe.co.uk", problems } }));
    await check(0); await check(3); // kept, then crossed again a moment later
    await ruleStart({ ...s.payload, found: "3 problems" });
    expect(await db().selectFrom("jobs").select("id").where("project_id", "=", s.p.id).where("title", "=", work.title).execute()).toHaveLength(2);
  });

  it("a notice that fails until the last try still says the work started, and never puts posted work back on the list (QA 15 Dec Q15-11)", async () => {
    const s = await started();
    const jobId = await enqueue("studio.ruleStart", s.payload);
    fail.notice = 2;
    await expect(ruleStart(s.payload, jobId)).rejects.toThrow("notice failed"); // posted; its notice failed
    await db().updateTable("jobs_queue").set({ attempts: 7, max_attempts: 8 }).where("id", "=", jobId).execute();
    await expect(ruleStart(s.payload, jobId)).rejects.toThrow("notice failed"); // the last try: it fails again, and the catch tells
    const jobs = await db().selectFrom("jobs").select("code").where("project_id", "=", s.p.id).where("title", "=", work.title).execute();
    expect(jobs).toHaveLength(1);
    expect(await s.told()).toEqual([{ kind: "rule.crossed", body: `Cafe in Leeds · this week: 2 problems. Pantara started "${work.title}" within your limits, as ${jobs[0]!.code}.` }]);
    expect((await db().selectFrom("project_rules").select("waiting").where("id", "=", s.ruleId).executeTakeFirstOrThrow()).waiting).toBe(false);
  });

  it("a line kept again whose notice fails on the last try is told as nothing started, never put on the list (QA 15 Dec Q15-11)", async () => {
    const s = await started();
    await tx((t) => emitEvent(t, null, { name: "seo.site_checked", subjectType: "company", subjectId: s.co.id, data: { companyId: s.co.id, host: "cafe.co.uk", problems: 0 } }));
    const jobId = await enqueue("studio.ruleStart", s.payload);
    await db().updateTable("jobs_queue").set({ attempts: 7, max_attempts: 8 }).where("id", "=", jobId).execute();
    fail.notice = 1;
    await expect(ruleStart(s.payload, jobId)).rejects.toThrow("notice failed");
    expect(await s.told()).toEqual([{ kind: "rule.crossed", body: "Cafe in Leeds · this week: 2 problems. Nothing was started: The Rule changed or its line is kept again." }]);
    expect((await db().selectFrom("project_rules").select("waiting").where("id", "=", s.ruleId).executeTakeFirstOrThrow()).waiting).toBe(false);
  });

  it("a crossing stored with microseconds is still one crossing: one job, one notice (QA 15 Dec Q15-11)", async () => {
    const s = await started();
    await sql`update project_rules set crossed_at = crossed_at + interval '123 microseconds' where id = ${s.ruleId}`.execute(db());
    const payload = { ruleId: s.ruleId, rule: s.payload.rule, found: s.payload.found };
    await ruleStart(payload); await ruleStart(payload);
    expect(await db().selectFrom("jobs").select("id").where("project_id", "=", s.p.id).where("title", "=", work.title).execute()).toHaveLength(1);
    expect(await s.told()).toHaveLength(1);
  });
});
