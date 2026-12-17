// @spec design/35 · 2026-12-09 · an edited price, due date and done check land on the job the sheet posts; a row without a due date takes the post's own
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { editRows, postPlan } from "@/modules/studio/acts/plan";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

const row = (seq: number, o: Record<string, unknown> = {}) => ({ seq, title: `Job number ${seq}`, fieldId: "FE", typeCode: null, price: "50000", currency: "GBP", criteria: [`Check ${seq}`], scope: `Scope ${seq}`, phase: "build", dependsOn: [], ...o });

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
});

async function setUp() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  const id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "Build a video player", state: "draft", rows: JSON.stringify([row(1), row(2)]) }).execute();
  const at = async () => new Date((await db().selectFrom("studio_plans").select("updated_at").where("id", "=", id).executeTakeFirstOrThrow()).updated_at).toISOString();
  return { actor, id, at };
}
const jobOf = async (planId: string, seq: number) => {
  const plan = await db().selectFrom("studio_plans").select("rows").where("id", "=", planId).executeTakeFirstOrThrow();
  const jobId = (plan.rows as { seq: number; postedJobId?: string }[]).find((r) => r.seq === seq)!.postedJobId!;
  return db().selectFrom("jobs").select(["price", "deadline", "criteria"]).where("id", "=", jobId).executeTakeFirstOrThrow();
};

describe("what the confirm-before-post sheet edits reaches the job", () => {
  it("the price, the due date and the done checks the member changed are the posted job's", async () => {
    const s = await setUp();
    const due = new Date(Date.now() + 40 * 864e5).toISOString().slice(0, 10);
    expect(await editRows({ planId: s.id, at: await s.at(), set: [{ seq: 1, price: "750", due, criteria: ["Certificate and a bank account", "Owners listed"] }], add: [], drop: [] }, { actor: s.actor })).toMatchObject({ ok: true });
    expect(await postPlan({ confirmed: true, planId: s.id, seqs: [1] }, { actor: s.actor })).toMatchObject({ ok: true });
    const job = await jobOf(s.id, 1);
    expect(BigInt(job.price as unknown as string)).toBe(75000n);
    expect(new Date(job.deadline as unknown as string).toISOString().slice(0, 10)).toBe(due);
    expect((job.criteria as { text: string }[]).map((c) => c.text)).toEqual(["Certificate and a bank account", "Owners listed"]);
  });
  it("a row with no due date of its own takes the post's deadline; a due date in the past is refused and nothing posts", async () => {
    const s = await setUp();
    const post = new Date(Date.now() + 20 * 864e5);
    expect(await postPlan({ confirmed: true, planId: s.id, seqs: [2], deadline: post }, { actor: s.actor })).toMatchObject({ ok: true });
    expect(new Date((await jobOf(s.id, 2)).deadline as unknown as string).toISOString().slice(0, 10)).toBe(post.toISOString().slice(0, 10));
    const t = await setUp();
    await editRows({ planId: t.id, at: await t.at(), set: [{ seq: 1, due: "2020-01-01" }], add: [], drop: [] }, { actor: t.actor });
    expect(await postPlan({ confirmed: true, planId: t.id, seqs: [1] }, { actor: t.actor })).toMatchObject({ ok: false, code: "bad-job" });
    const plan = await db().selectFrom("studio_plans").select("rows").where("id", "=", t.id).executeTakeFirstOrThrow();
    expect((plan.rows as { postedJobId?: string }[])[0]!.postedJobId).toBeFalsy();
  });
  it("an edited title and what is handed over are the posted job's (QA 2026-12-10 #9)", async () => {
    const s = await setUp();
    expect(await editRows({ planId: s.id, at: await s.at(), set: [{ seq: 1, title: "Company formation, filed for you", scope: "The certificate of incorporation, in your name." }], add: [], drop: [] }, { actor: s.actor })).toMatchObject({ ok: true });
    expect(await postPlan({ confirmed: true, planId: s.id, seqs: [1] }, { actor: s.actor })).toMatchObject({ ok: true });
    const plan = await db().selectFrom("studio_plans").select("rows").where("id", "=", s.id).executeTakeFirstOrThrow();
    const jobId = (plan.rows as { seq: number; postedJobId?: string }[]).find((r) => r.seq === 1)!.postedJobId!;
    const job = await db().selectFrom("jobs").select(["title", "description"]).where("id", "=", jobId).executeTakeFirstOrThrow();
    expect(job.title).toBe("Company formation, filed for you");
    expect(job.description).toContain("The certificate of incorporation, in your name.");
  });
  it("one job posted into a project says job, not jobs (QA 2026-12-10 #11)", async () => {
    const s = await setUp();
    const pid = uuidv7();
    await db().insertInto("projects").values({ id: pid, code: `P-T${pid.slice(-5).toUpperCase()}`, company_id: s.actor.companyId!, title: "Video player", objective: "Build a video player" }).execute();
    await db().updateTable("studio_plans").set({ project_id: pid }).where("id", "=", s.id).execute();
    const o = await postPlan({ confirmed: true, planId: s.id, seqs: [1] }, { actor: s.actor });
    expect(o).toMatchObject({ ok: true, says: expect.stringMatching(/^Posted 1 job as project P-T/) });
  });
});
