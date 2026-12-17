// @spec Checklist 54 · design/53 · the owner ticks "I've checked these, and any dispute will be judged on what's written here." before work
// is posted; the confirmation stores who, when and which version; a Rule that starts work posts under the tick given when it was switched on
import { describe, it, expect, beforeAll } from "vitest";
import { db, tx } from "@/core/db/client";
import { emitEvent } from "@/core/events";
import { uuidv7 } from "@/core/ids";
import { termsVersion } from "@/core/readiness";
import { TICK_WORDS, UNTICKED } from "@/core/tick-words";
import { termsOfJob } from "@/core/job-terms";
import { editRows, postPlan } from "../acts/plan";
import { ruleStart } from "../jobs";
import { post } from "@/modules/jobs/acts/post";
import { create } from "@/modules/projects/acts/project";
import { setPot } from "@/modules/projects/acts/pots";
import { setRule, switchRule } from "@/modules/projects/acts/rules";
import "@/modules/projects/events";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

beforeAll(async () => {
  await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }, { id: "FE", name: "Frontend", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 2 }]).onConflict((oc) => oc.doNothing()).execute();
});

async function owner() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
const row = (seq: number, o: Record<string, unknown> = {}) => ({ seq, title: `Job number ${seq}`, fieldId: "FE", typeCode: null, price: "50000", currency: "GBP", criteria: [`Check ${seq}`], scope: `Scope ${seq}`, phase: "build", dependsOn: [], ...o });

describe("the tick before posting (Checklist 54)", () => {
  it("says the same words everywhere", () => {
    expect(TICK_WORDS).toBe("I've checked these, and any dispute will be judged on what's written here.");
  });
  it("nothing posts unticked; ticked, each job stores who confirmed which terms, when, in which version, with its measures", async () => {
    const o = await owner();
    const id = uuidv7();
    await db().insertInto("studio_plans").values({ id, company_id: o.co.id, person_id: o.p.id, objective: "Build a video player", state: "draft", rows: JSON.stringify([row(1), row(2)]) }).execute();
    const at = async () => new Date((await db().selectFrom("studio_plans").select("updated_at").where("id", "=", id).executeTakeFirstOrThrow()).updated_at).toISOString();
    expect(await postPlan({ planId: id, seqs: [1] }, { actor: o.actor })).toMatchObject({ ok: false, code: "unconfirmed", says: UNTICKED });
    expect(await db().selectFrom("jobs").select("id").where("company_id", "=", o.co.id).execute()).toEqual([]);
    shows(await editRows({ planId: id, at: await at(), set: [{ seq: 1, measures: ["Ten plays in the first week"] }], add: [], drop: [] }, { actor: o.actor }));
    shows(await postPlan({ confirmed: true, planId: id, seqs: [1] }, { actor: o.actor }));
    const plan = await db().selectFrom("studio_plans").select("rows").where("id", "=", id).executeTakeFirstOrThrow();
    const jobId = (plan.rows as { seq: number; postedJobId?: string }[]).find((r) => r.seq === 1)!.postedJobId!;
    const job = await db().selectFrom("jobs").select(["measures", "deadline"]).where("id", "=", jobId).executeTakeFirstOrThrow();
    expect(job.measures).toEqual(["Ten plays in the first week"]);
    expect(job.deadline).not.toBeNull(); // no date of its own: the plan's estimate, shown on the sheet, is the date confirmed
    const t = (await termsOfJob(db(), jobId))!;
    expect(t).toMatchObject({ kind: "post", byPersonId: o.p.id, viaId: null, terms: { title: "Job number 1", deliverables: "Scope 1", criteria: ["Check 1"], measures: ["Ten plays in the first week"], price: "50000", currency: "GBP" } });
    expect(t.version).toBe(termsVersion(t.terms));
    expect(t.at).toBeInstanceOf(Date);
    const ev = await db().selectFrom("events").select("data").where("subject_id", "=", jobId).where("name", "=", "job.terms_confirmed").executeTakeFirstOrThrow();
    expect(ev.data).toMatchObject({ version: t.version });
  });
});

describe("a Rule that starts work carries the owner's tick (Checklist 54)", () => {
  const work = { title: "Fix the problems on cafe.co.uk", brief: "Fix every problem the weekly website check lists.", fieldId: "PR", criteria: ["Every problem fixed"], priceMinor: 100n, currency: "GBP" as const, days: 7 };
  it("a Rule set to Start needs the tick; each job it posts points at the tick given when it was switched on", async () => {
    const o = await owner();
    const a = shows(await post({ title: "Logo", description: "", fieldId: "PR", price: "100", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor: o.actor })) as { jobId: string };
    const p = shows(await create({ title: "Cafe in Leeds", jobIds: [a.jobId] }, { actor: o.actor })) as { id: string };
    await setPot({ projectId: p.id, name: "Website", sizeMinor: 30000n, currency: "GBP", period: "month", carryOver: false, askAboveMinor: 600n }, { actor: o.actor });
    expect(await setRule({ projectId: p.id, watch: "site_problems", host: "cafe.co.uk", line: 0, action: "start", work }, { actor: o.actor })).toMatchObject({ ok: false, code: "unconfirmed" });
    const ruleId = (shows(await setRule({ confirmed: true, projectId: p.id, watch: "site_problems", host: "cafe.co.uk", line: 0, action: "start", work }, { actor: o.actor })) as { ruleId: string }).ruleId;
    const tick = await db().selectFrom("terms_confirmations").selectAll().where("rule_id", "=", ruleId).where("kind", "=", "rule").executeTakeFirstOrThrow();
    expect(tick).toMatchObject({ by_person_id: o.p.id, job_id: null });
    // switched off and on again with the same work: the tick stands, nothing new is asked
    shows(await switchRule({ ruleId, on: false }, { actor: o.actor }));
    shows(await switchRule({ ruleId, on: true }, { actor: o.actor }));
    await tx((t) => emitEvent(t, null, { name: "seo.site_checked", subjectType: "company", subjectId: o.co.id, data: { companyId: o.co.id, host: "cafe.co.uk", problems: 2 } }));
    await ruleStart({ ruleId, rule: "cafe.co.uk passes every website check", found: "2 problems" });
    const posted = await db().selectFrom("jobs").select("id").where("project_id", "=", p.id).where("title", "=", work.title).executeTakeFirstOrThrow();
    const t = (await termsOfJob(db(), posted.id))!;
    expect(t).toMatchObject({ kind: "post", viaId: tick.id, byPersonId: o.p.id });
  });
});
