// Kill gates (client feedback 2026-11-29): a cheap test of demand the costly rows after it wait on; the member records whether it passed.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { postPlan } from "../acts/plan";
import { decideGate } from "../acts/gate";
import { gatesBefore, gateWhy } from "../gates";
import { normaliseCut } from "@/core/engine/cut";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
});

const gate = { measure: "Sign-ups from the landing page", pass: "at least 40 from 1,000 visitors" };
const row = (seq: number, o: Record<string, unknown> = {}) => ({ seq, title: `Job number ${seq}`, fieldId: "DS", typeCode: null, price: "50000", currency: "GBP", criteria: [`Check ${seq}`], scope: `Scope ${seq}`, phase: "build", dependsOn: [] as number[], ...o });
const plan = () => [row(1, { title: "Landing page smoke test", gate }), row(2, { title: "App build", dependsOn: [1] }), row(3, { title: "App store launch", dependsOn: [2] }), row(4, { title: "Company set-up" })];

async function setUp(rows: Record<string, unknown>[]) {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  const actor = await actorFor(p.id, co.id, "owner");
  const id = uuidv7();
  await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "A budgeting app for students", state: "draft", rows: JSON.stringify(rows) }).execute();
  const stored = async () => (await db().selectFrom("studio_plans").select("rows").where("id", "=", id).executeTakeFirstOrThrow()).rows as ReturnType<typeof row>[];
  return { actor, id, stored };
}

describe("kill gates", () => {
  it("finds every untested gate upstream, through rows in between, and none once it passed", () => {
    const rows = plan();
    expect(gatesBefore(rows, 3).map((r) => r.seq)).toEqual([1]);
    expect(gatesBefore(rows, 4)).toEqual([]);
    expect(gateWhy(rows, 3)).toMatch(/waits on the test in row 1: Sign-ups from the landing page, passing at at least 40/);
    expect(gateWhy(rows.map((r) => (r.seq === 1 ? { ...r, gate: { ...gate, result: "passed" as const } } : r)), 3)).toBeNull();
    expect(gateWhy(rows.map((r) => (r.seq === 1 ? { ...r, gate: { ...gate, result: "failed" as const } } : r)), 2)).toMatch(/did not pass/);
  });

  // @spec client 2026-11-29 · kill gates: Launch unlocks only when a cheap test passes
  it("refuses to post a row behind an untested gate, posts the test and rows outside it, and opens the rest once it passed", async () => {
    const s = await setUp(plan());
    const held = await postPlan({ confirmed: true, planId: s.id, seqs: [2] }, { actor: s.actor });
    expect(held).toMatchObject({ ok: false, code: "gated" });
    shows(await postPlan({ confirmed: true, planId: s.id, seqs: [1, 4] }, { actor: s.actor }));
    shows(await decideGate({ planId: s.id, seq: 1, passed: true }, { actor: s.actor }));
    expect((await s.stored()).find((r) => r.seq === 1)).toMatchObject({ gate: { ...gate, result: "passed" } });
    shows(await postPlan({ confirmed: true, planId: s.id, seqs: [2, 3] }, { actor: s.actor }));
  });

  it("a test that did not pass keeps the rows after it closed, and says so", async () => {
    const s = await setUp(plan());
    shows(await decideGate({ planId: s.id, seq: 1, passed: false }, { actor: s.actor }));
    const out = await postPlan({ confirmed: true, planId: s.id, seqs: [3] }, { actor: s.actor });
    expect(out).toMatchObject({ ok: false, code: "gated" });
    expect(out.ok ? "" : out.says).toMatch(/did not pass/);
  });

  it("refuses a result on a row that is not a test, and another company's plan", async () => {
    const s = await setUp(plan()); const other = await setUp(plan());
    expect(await decideGate({ planId: s.id, seq: 2, passed: true }, { actor: s.actor })).toMatchObject({ ok: false, code: "no-gate" });
    expect((await decideGate({ planId: s.id, seq: 1, passed: true }, { actor: other.actor })).ok).toBe(false);
    expect((await s.stored()).find((r) => r.seq === 1)).toMatchObject({ gate });
  });

  it("keeps a gate the model or a template wrote with both halves, and drops half a gate", () => {
    const registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: !j.gap }));
    const code = registry.find((r) => r.active)!;
    const cut = normaliseCut([
      { seq: 1, typeCode: code.code, title: "Landing page smoke test", gateMeasure: "Sign-ups", gatePass: "40 from 1,000 visitors", dependsOn: [] },
      { seq: 2, typeCode: code.code, title: "Pre-sale page", gate: { measure: "Pre-orders", pass: "25 paid" }, dependsOn: [1] },
      { seq: 3, typeCode: code.code, title: "Paid ad test", gateMeasure: "Clicks", gatePass: "", dependsOn: [2] },
    ], registry);
    expect(cut.map((r) => r.gate ?? null)).toEqual([{ measure: "Sign-ups", pass: "40 from 1,000 visitors" }, { measure: "Pre-orders", pass: "25 paid" }, null]);
  });
});
