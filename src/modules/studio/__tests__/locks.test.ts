// Jobs past the plan's limit are shown, locked until an upgrade; the limit counts a project's jobs (client checklist 2026-12-14, items 17-23).
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { setEngineForTests, type DecisionEngine } from "@/core/ports/engine";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { postPlan } from "../acts/plan";
import { quoteAiWork } from "../acts/ai-work";
import { lockedSeqs, locksOf } from "../locks";
import { runPlan } from "@/modules/projects/ui/map-model";
import { create } from "@/modules/projects/acts/project";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
});

const row = (seq: number, o: Record<string, unknown> = {}) => ({ seq, title: `Job number ${seq}`, fieldId: "DS", typeCode: null, price: "50000", currency: "GBP", criteria: [`Check ${seq}`], scope: `Scope ${seq}`, phase: "build", dependsOn: [] as number[], postedJobId: null, ...o });

async function setUp(n: number, projectId: string | null = null, co?: { p: string; c: string }) {
  const p = co ? { id: co.p } : await makePerson(); const c = co ? { id: co.c } : await makeCompany(p.id);
  if (!co) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, c.id, "owner");
  const id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: c.id, person_id: p.id, project_id: projectId, objective: "Open a bakery", state: "draft", rows: JSON.stringify(Array.from({ length: n }, (_, i) => row(i + 1))) }).execute();
  return { actor, id, p: p.id, c: c.id };
}

afterEach(() => setEngineForTests(null));
const engine: DecisionEngine = { name: "jev", async decompose() { return { outcome: "error" }; }, async answer() { return { outcome: "refused", reason: "no" }; }, async work() { return { outcome: "error", reason: "not here" }; } };

describe("locked jobs", () => {
  it("opens the posted rows first, then the rest in order, until the limit", () => {
    expect([...lockedSeqs([row(1), row(2), row(3), row(4)], 2)]).toEqual([3, 4]);
    expect([...lockedSeqs([row(1), row(2), row(3, { postedJobId: "j" }), row(4)], 2)]).toEqual([2, 4]); // a posted job is never locked and counts first
    expect([...lockedSeqs([row(1), row(2)], 3, 2)]).toEqual([2]); // jobs in the project's other plans count too
    expect([...lockedSeqs([row(1), row(2)], Infinity, 50)]).toEqual([]);
  });

  it("keeps a plan past Free's limit whole, refuses to post a locked job, and opens it on an upgrade", async () => {
    // @spec client checklist 2026-12-14 · bricks past the limit shown but locked until upgrade
    const s = await setUp(11);
    const l = await locksOf(db(), s.c, { id: s.id, project_id: null, rows: Array.from({ length: 11 }, (_, i) => row(i + 1)) });
    expect([...l.locked]).toEqual([10, 11]);
    expect(l.says).toBe("Free holds 9 jobs a project, so 2 jobs are locked; Operator on Plans opens them.");
    expect(await postPlan({ confirmed: true, planId: s.id, seqs: [10] }, { actor: s.actor })).toMatchObject({ ok: false, code: "locked", says: "Row 10 is locked. Free holds 9 jobs a project, so 2 jobs are locked; Operator on Plans opens them." });
    shows(await postPlan({ confirmed: true, planId: s.id, seqs: [1] }, { actor: s.actor })); // an open one posts as before
    await db().updateTable("companies").set({ plan: "operator" }).where("id", "=", s.c).execute();
    expect((await locksOf(db(), s.c, { id: s.id, project_id: null, rows: Array.from({ length: 11 }, (_, i) => row(i + 1)) })).locked.size).toBe(0);
  });

  it("counts the jobs of every plan in the same project", async () => {
    // @spec client checklist 2026-12-14 · the Studio limit counts bricks per project
    const first = await setUp(6);
    const proj = shows(await create({ title: "Bakery", jobIds: [] }, { actor: first.actor })) as { id: string };
    await db().updateTable("studio_plans").set({ project_id: proj.id }).where("id", "=", first.id).execute();
    const second = await setUp(5, proj.id, { p: first.p, c: first.c });
    const l = await locksOf(db(), first.c, { id: second.id, project_id: proj.id, rows: Array.from({ length: 5 }, (_, i) => row(i + 1)) });
    expect([...l.locked]).toEqual([4, 5]); // 6 in the first plan leave room for 3
  });

  it("does not make a locked Pantara AI job", async () => {
    // @spec client checklist 2026-12-14 · bricks past the limit shown but locked until upgrade
    setEngineForTests(engine);
    const s = await setUp(10);
    await db().updateTable("studio_plans").set({ rows: JSON.stringify([...Array.from({ length: 9 }, (_, i) => row(i + 1)), row(10, { title: "Market research report", by: "ai", price: null, ai: { kind: "research", what: "A report", aiHours: null, marketWeeks: null } })]) }).where("id", "=", s.id).execute();
    expect(await quoteAiWork({ planId: s.id, seq: 10 }, { actor: s.actor })).toMatchObject({ ok: false, code: "locked" });
  });

  it("leaves locked bricks out of a run on the map", () => {
    const b = (seq: number, o: Record<string, unknown> = {}) => ({ seq, after: [], postedJobId: null, ai: undefined, capital: undefined, price: "100", ...o });
    const r = runPlan([b(1), b(2, { locked: true }), b(3, { locked: true, price: null })]);
    expect(r.post.map((x) => x.seq)).toEqual([1]);
    expect(r.unpriced).toEqual([]);
    expect(r.locked.map((x) => x.seq)).toEqual([2, 3]);
  });
});
