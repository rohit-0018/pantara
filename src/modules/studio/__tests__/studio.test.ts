import { aiMode } from "@/core/engine/cut";
import { describe, it, expect, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type CutTemplate, type Registry } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { parseDecomposition } from "@/core/engine/claude";
import { FORMAT_RULES, SIMPLE, normaliseCut } from "@/core/engine/cut";
import { decompose, savePlan, postPlan, deletePlan, editRows } from "../acts/plan";
import { saveAsTemplate } from "../acts/templates";
import { planById, plansOf, creditsOf } from "../queries";
import { jobByCode, historyOf } from "@/modules/jobs/queries";
import { projectByCode } from "@/modules/projects/queries";
import { create as createProject } from "@/modules/projects/acts/project";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

const templates: CutTemplate[] = CUT_TEMPLATES.map((c) => ({ ...c, source: "platform" }));
const registry: Registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: !j.gap }));

async function seeded() {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("cut_templates").values(CUT_TEMPLATES.map((c) => ({ label: c.label, title: c.title, field_id: c.field, matches: c.matches, rows: JSON.stringify(c.rows), confidence: c.confidence }))).onConflict((oc) => oc.doNothing()).execute();
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("company_fields").values({ company_id: co.id, field_id: "SC", kind: "worked" }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("rules engine (the prototype's cutter, ported)", () => {
  it("cuts a sentence of the trade, refuses plain English that merely collides, and names what would pass", async () => {
    // @spec §The Studio · 1, 2, 11, U5 (legacy cutter checker sentences)
    const audited = await rulesEngine.decompose({ objective: "Get my smart contracts audited and shipped to production", registry, templates });
    expect(audited.outcome).toBe("answered");
    if (audited.outcome === "answered") { expect(audited.path).toBe("template"); expect(audited.from).toBe('"An existing codebase reviewed and put into production"'); expect(audited.from).not.toMatch(/audit-and-ship|terms/); expect(audited.rows.length).toBe(5); }
    const bridge = await rulesEngine.decompose({ objective: "a cross-chain bridge with an MEV-resistant sequencer", registry, templates });
    expect(bridge.outcome).toBe("answered");
    if (bridge.outcome === "answered") expect(bridge.rows.some((r) => r.gap)).toBe(true);
    const marriage = await rulesEngine.decompose({ objective: "I want to review my marriage and ship my divorce to production", registry, templates });
    expect(marriage.outcome).toBe("refused");
    const bakery = await rulesEngine.decompose({ objective: "open a vegan bakery in Lisbon", registry, templates });
    expect(bakery.outcome).toBe("refused");
    if (bakery.outcome === "refused") { expect(bakery.reason).toContain("does not match any kind of work set up here"); expect(bakery.wouldPass).toContain("5 kinds of work"); expect(bakery.wouldPass).toContain("post it yourself as a single job"); expect(`${bakery.reason} ${bakery.wouldPass}`).not.toMatch(/registry|\btypes?\b|\bcut\b|template/i); } // plain words (26 C-5)
    const near = await rulesEngine.decompose({ objective: "we need an investor", registry, templates });
    if (near.outcome === "refused") expect(near.reason).toContain("one word");
  });

  it("a refusal names the fields Pantara can break down, and the model's own sentence sits inside the plain frame with the way forward (26 C-5)", async () => {
    const fields = FIELDS.filter((f) => f.open).map((f) => ({ id: f.id, name: f.name }));
    const r = await rulesEngine.decompose({ objective: "We run a chain of three bakeries and need a new website with online ordering", registry, templates, fields });
    expect(r.outcome).toBe("refused");
    if (r.outcome === "refused") { expect(r.reason).toContain(`in ${fields.length} field`); expect(r.reason).toContain(fields[0]!.name); }
    const { refusal, fits } = await import("@/core/engine/rules");
    const m = refusal("x", templates, fits("x", templates), "Online ordering for a bakery is not work any of these fields covers.");
    expect(m.reason).toMatch(/^Pantara cannot break this into jobs: online ordering for a bakery is not work any of these fields covers\.$/);
    expect(m.wouldPass).toContain("post it yourself as a single job");
  });

  it("the model may place a need with no exact kind in an open field as a general row; a row in no known field is still dropped (26 C-5)", () => {
    const out = parseDecomposition({ rows: [{ seq: 1, typeCode: "", gap: true, field: "FE", title: "An ordering website for three bakeries", dependsOn: [] }, { seq: 2, typeCode: "", gap: true, field: "BAKE", title: "Ovens", dependsOn: [] }], refusal: "" }, registry);
    expect(out!.rows).toMatchObject([{ seq: 1, field: "FE", gap: true, title: "An ordering website for three bakeries" }]);
  });

  it("the model's output is validated: unknown job types are dropped, dangling dependencies cut, nothing survives from an empty answer", () => {
    // design/09 §claude: never invented jobs
    const ok = parseDecomposition({ rows: [{ seq: 1, typeCode: "SEC.AUDIT.FULL", title: "Full review", dependsOn: [] }, { seq: 2, typeCode: "MADE.UP", title: "x", dependsOn: [1] }, { seq: 3, typeCode: "INFRA.RELEASE", title: "Release", dependsOn: [1, 2, 3] }] }, registry);
    expect(ok!.rows.map((r) => [r.seq, r.typeCode, r.dependsOn])).toEqual([[1, "SEC.AUDIT.FULL", []], [2, "INFRA.RELEASE", [1]]]); // design/19: numbered densely after the drop
    expect(parseDecomposition({ rows: [{ seq: 1, typeCode: "MADE.UP", title: "x" }] }, registry)!.rows).toEqual([]);
    expect(parseDecomposition({ nonsense: true }, registry)).toBeNull();
  });
});

describe("simple bricks (client call 2026-11-03)", () => {
  // @spec §The Studio · 2
  it("asks the model for plain short titles, two or three checks and three to eight rows, and holds a model cut to three checks while a template keeps its own", () => {
    expect(FORMAT_RULES).toContain(`at most ${SIMPLE.titleWords} everyday words`);
    expect(FORMAT_RULES).toContain("two or three lines");
    expect(FORMAT_RULES).toMatch(/never padded to reach a number/); // the answers decide the jobs, not a count (QA 2026-11-14); Checklist 21 gives a range to aim for
    const five = ["One", "Two", "Three", "Four", "Five"];
    const out = parseDecomposition({ rows: [{ seq: 1, typeCode: "SEC.AUDIT.FULL", title: "Security audit of the contracts", criteria: five, dependsOn: [] }], refusal: "" }, registry);
    expect(out!.rows[0]!.criteria).toEqual(["One", "Two", "Three"]);
    expect(normaliseCut([{ seq: 1, typeCode: "SEC.AUDIT.FULL", title: "Security audit of the contracts", criteria: five, dependsOn: [] }], registry)[0]!.criteria).toHaveLength(5); // the template path
  });
});

describe("the Studio", () => {
  it("a cut the model drew with a picked model is charged that model's weight; a model off the list falls back to the first (Kirill 2026-11-16)", async () => {
    vi.stubEnv("ENGINE_MODEL_CHOICES", "a/cheap|Cheap|1,a/top|Top|2.5"); _resetEnvForTests();
    setEngineForTests({ ...rulesEngine, decompose: async (req) => { const r = await rulesEngine.decompose(req); return r.outcome === "answered" ? { ...r, path: "model" } : r; } });
    try {
      const me = await seeded();
      expect(shows(await decompose({ objective: "Get my smart contracts audited and shipped to production", __model: "a/top" }, { actor: me.actor })).rows).toBe(5);
      expect((await creditsOf(me.co.id)).balance).toBe(40); // 4 × 2.5
      await decompose({ objective: "Get my smart contracts audited and shipped to production", __model: "openai/not-listed" }, { actor: me.actor });
      expect((await creditsOf(me.co.id)).balance).toBe(36); // the first entry's weight, 1
    } finally { setEngineForTests(null); vi.unstubAllEnvs(); _resetEnvForTests(); }
  });

  it("a cut the rules drew is charged its plain price whatever model is picked", async () => {
    vi.stubEnv("ENGINE_MODEL_CHOICES", "a/top|Top|2.5"); _resetEnvForTests();
    try {
      const me = await seeded();
      expect(shows(await decompose({ objective: "Get my smart contracts audited and shipped to production", __model: "a/top" }, { actor: me.actor })).rows).toBe(5);
      expect((await creditsOf(me.co.id)).balance).toBe(46); // 4, not 4 × 2.5
    } finally { vi.unstubAllEnvs(); _resetEnvForTests(); }
  });

  it("decompose stores a priced plan and spends credits; a refusal stores the reason, costs nothing and returns zero rows", async () => {
    // @spec §The Studio · 1, 2, 3, 9, 11, U2, U3, U5; design/09 §Credits
    const me = await seeded();
    expect(await creditsOf(me.co.id)).toMatchObject({ decompose: 4 });
    const no = await decompose({ objective: "open a vegan bakery in Lisbon" }, { actor: me.actor });
    expect(no).toMatchObject({ ok: false, code: "cannot-cut" });
    if (!no.ok) expect(no.says).toContain("kinds of work set up so far");
    expect(await plansOf(me.co.id)).toEqual([]);
    expect((await creditsOf(me.co.id)).balance).toBe(50);
    const calls = await db().selectFrom("engine_calls").select(["outcome", "adapter", "kind", "refusal_reason"]).where("company_id", "=", me.co.id).execute();
    expect(calls).toMatchObject([{ outcome: "refused", adapter: "rules", kind: "decompose" }]);
    expect(calls[0]!.refusal_reason).toContain("does not match any kind of work set up here");

    const yes = await decompose({ objective: "Get my smart contracts audited and shipped to production" }, { actor: me.actor });
    expect(yes.ok).toBe(true);
    const { planId, rows } = shows(yes);
    expect(rows).toBe(5);
    expect((await creditsOf(me.co.id)).balance).toBe(46);
    const plan = (await planById(planId, me.co.id))!;
    expect(plan.state).toBe("draft");
    expect(plan.rows.map((r) => r.price)).toEqual([null, null, null, null, null]); // the record is empty: thin everywhere, nothing invented
    expect(plan.estimate.thinRows.length).toBe(5);
    expect(plan.rows.filter((r) => r.couldDoItself).map((r) => r.fieldId)).toEqual(["SC", "SC", "SC"]);
    expect(plan.rows.find((r) => r.seq === 5)!.dependsOn).toEqual([3, 4]);
    expect(plan.rows.map((r) => r.phase)).toEqual(["verify", "verify", "verify", "build", "ship"]); // design/19: the template's own phases
    expect(plan.rows[0]!.scope).toContain("diff");
    expect(plan.rows[0]!.criteria).toEqual(["The two commits named", "Every finding in the diff listed with severity", "Findings fixed or accepted in writing"]); // the template's criteria, not the plan's defaults
    expect((await planById(planId, (await makeCompany((await makePerson()).id)).id))).toBeNull();
  });

  it("a plan can be edited (rename, re-price, split, merge, delete, add, order, criteria), a loop is refused, and it survives reload", async () => {
    // @spec §The Studio · 4, 5, 6, 7, 9, U4
    const me = await seeded();
    const { planId } = shows(await decompose({ objective: "A token, from emission schedule to launch and airdrop" }, { actor: me.actor }));
    // editing is about market work here: rows Pantara AI could make default to it since 2026-11-27, so they are set to the market first
    const cut = await db().selectFrom("studio_plans").select("rows").where("id", "=", planId).executeTakeFirstOrThrow();
    // what Pantara AI makes whole is its by default; a preview-only row stays on the market (user 2026-11-27)
    const marked = (cut.rows as { title: string; fieldId: string; by?: string }[]).filter((r) => r.by);
    expect(marked.length).toBeGreaterThan(0);
    for (const r of marked) expect(r.by).toBe(aiMode(r.fieldId, r.title) === "full" ? "ai" : "market");
    expect(marked.some((r) => r.by === "ai")).toBe(true);
    await db().updateTable("studio_plans").set({ rows: JSON.stringify((cut.rows as { by?: string }[]).map((r) => (r.by ? { ...r, by: "market" } : r))) }).where("id", "=", planId).execute();
    const plan = (await planById(planId, me.co.id))!;
    const rows = plan.rows.map((r) => ({ seq: r.seq, title: r.title, fieldId: r.fieldId, typeCode: r.typeCode, price: r.price, currency: r.currency, criteria: r.criteria, dependsOn: r.dependsOn }));
    expect(rows.length).toBe(6); // every field is open (2026-11-07, any kind of work): the template's Compliance row stays
    expect(await savePlan({ planId, rows: rows.map((r) => r.seq === 1 ? { ...r, dependsOn: [5] } : r) }, { actor: me.actor })).toMatchObject({ ok: false, code: "cycle" });
    await db().updateTable("fields").set({ open: false }).where("id", "=", "GR").execute(); // a field closed again by hand still refuses rows (QA row 36)
    try { expect(await savePlan({ planId, rows: [{ ...rows[0]!, fieldId: "GR" }] }, { actor: me.actor })).toMatchObject({ ok: false, code: "bad-field" }); }
    finally { await db().updateTable("fields").set({ open: true }).where("id", "=", "GR").execute(); }
    const edited = [
      { ...rows[0]!, title: "Emission schedule, v2", price: "150000", criteria: ["Schedule published", "Unlocks dated"] },
      { ...rows[1]!, price: "80000" },
      { seq: 9, title: "A new row", fieldId: "FE", typeCode: null, price: "50000", currency: "GBP", criteria: [], dependsOn: [1] },
    ];
    const saved = await savePlan({ planId, rows: edited }, { actor: me.actor });
    expect(saved.ok).toBe(true);
    if (saved.ok) expect(saved.says).toBe("Saved: 3 jobs, £2,800."); // money in words, never "GBP 280000"
    // a new title renames the plan; it used to write the old objective back
    expect((await savePlan({ planId, rows: edited, title: "Token launch, renamed" }, { actor: me.actor })).ok).toBe(true);
    expect((await db().selectFrom("studio_plans").select("objective").where("id", "=", planId).executeTakeFirstOrThrow()).objective).toBe("Token launch, renamed");
    // a save carrying the plan as it was drawn is refused once the plan has changed since; the current one goes through (design/29 §Canvas)
    const drawn = (await db().selectFrom("studio_plans").select("updated_at").where("id", "=", planId).executeTakeFirstOrThrow()).updated_at;
    expect((await savePlan({ planId, rows: edited, at: new Date(drawn).toISOString() }, { actor: me.actor })).ok).toBe(true);
    expect(await savePlan({ planId, rows: edited, at: new Date(drawn).toISOString() }, { actor: me.actor })).toMatchObject({ ok: false, code: "stale" });
    const self = await savePlan({ planId, rows: edited.map((r) => (r.seq === 2 ? { ...r, dependsOn: [2] } : r)) }, { actor: me.actor });
    expect(self).toMatchObject({ ok: false, code: "bad-dependency" });
    if (!self.ok) expect(self.says).toContain("Row 2 waits on itself");
    // a split, then a merge, saved through the same act: the dependencies the helpers wrote pass its checks
    const { splitRow, mergeRows } = await import("../reshape");
    const split = splitRow(edited, 1);
    expect(split.ok).toBe(true);
    if (split.ok) expect((await savePlan({ planId, rows: split.rows }, { actor: me.actor })).ok).toBe(true);
    const halves = (await planById(planId, me.co.id))!;
    expect(halves.rows.find((r) => r.seq === 10)).toMatchObject({ title: "Emission schedule, v2 (part 2)", dependsOn: [1], price: 75000n });
    expect(halves.rows.find((r) => r.seq === 9)!.dependsOn).toEqual([10]);
    const merged = mergeRows(halves.rows.map((r) => ({ seq: r.seq, title: r.title, fieldId: r.fieldId, typeCode: r.typeCode, price: r.price, currency: r.currency, criteria: r.criteria, dependsOn: r.dependsOn })), 1, 10);
    expect(merged.ok).toBe(true);
    if (merged.ok) expect((await savePlan({ planId, rows: merged.rows }, { actor: me.actor })).ok).toBe(true);
    const again = (await planById(planId, me.co.id))!;
    expect(again.rows.map((r) => [r.seq, r.title, r.price])).toEqual([[1, "Emission schedule, v2", 150000n], [2, rows[1]!.title, 80000n], [9, "A new row", 50000n]]);
    expect(again.rows.find((r) => r.seq === 9)!.dependsOn).toEqual([1]); // back on the merged row
    expect(again.estimate.cost).toEqual({ GBP: "280000" });
    expect(again.rows[0]!.criteria).toEqual(["Schedule published", "Unlocks dated"]);
  });

  it("a website or logo Pantara AI made in the conversation joins the project its plan's posting makes; another company's never (client call 2026-11-24, 01:51:27)", async () => {
    const me = await seeded(); const them = await seeded();
    const roomy = `roomy${uuidv7().slice(-8)}`;
    await db().insertInto("plans").values({ code: roomy, name: "Roomy", features: JSON.stringify({ fee_bps: 250 }), monthly_minor: 0, currency: "GBP", credits_monthly: 360, caps: JSON.stringify({ open_jobs: 50 }) }).execute();
    await db().updateTable("companies").set({ plan: roomy }).where("id", "=", me.co.id).execute();
    const { planId } = shows(await decompose({ objective: "Get my smart contracts audited and shipped to production" }, { actor: me.actor }));
    const plan = (await planById(planId, me.co.id))!;
    await savePlan({ planId, rows: plan.rows.map((r) => ({ seq: r.seq, title: r.title, fieldId: r.fieldId, typeCode: r.typeCode, price: "10000", currency: "GBP", criteria: [`Done: ${r.title}`], dependsOn: r.dependsOn })) }, { actor: me.actor });
    const piece = uuidv7(); const theirs = uuidv7(); const colleague = uuidv7(); const mate = await makePerson();
    await db().insertInto("studio_plans").values([{ id: piece, company_id: me.co.id, person_id: me.p.id, objective: "Website for the protocol", state: "draft", path: "piece", rows: "[]" }, { id: theirs, company_id: them.co.id, person_id: them.p.id, objective: "Their logo", state: "draft", path: "piece", rows: "[]" },
      { id: colleague, company_id: me.co.id, person_id: mate.id, objective: "A colleague's poster", state: "draft", path: "piece", rows: "[]" }]).execute();
    const out = await postPlan({ confirmed: true, planId, pieces: [piece, theirs, colleague] }, { actor: me.actor });
    expect(out).toMatchObject({ ok: true });
    const projectOf = async (id: string) => (await db().selectFrom("studio_plans").select("project_id").where("id", "=", id).executeTakeFirstOrThrow()).project_id;
    expect(await projectOf(piece)).toBe(await projectOf(planId));
    expect(await projectOf(piece)).not.toBeNull();
    expect(await projectOf(theirs)).toBeNull();
    expect(await projectOf(colleague)).toBeNull();
  });
  it("the open-jobs cap is checked once for the whole plan before any job is written, and says what the plan needs and what fits (verify-CD COULD-5)", async () => {
    // design/06 §20; SCOPE §08.1
    const me = await seeded();
    const tiny = `tiny${uuidv7().slice(-8)}`;
    await db().insertInto("plans").values({ code: tiny, name: "Tiny", features: JSON.stringify({ fee_bps: 250 }), monthly_minor: 0, currency: "GBP", credits_monthly: 360, caps: JSON.stringify({ open_jobs: 4 }) }).execute();
    await db().updateTable("companies").set({ plan: tiny }).where("id", "=", me.co.id).execute();
    for (let i = 0; i < 2; i++) { const id = uuidv7(); await db().insertInto("jobs").values({ id, code: `J-SC${id.slice(-6).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: me.co.id, title: "Already open", field_id: "SC", price: 1000, currency: "GBP", state: "open", posted_at: new Date() }).execute(); }
    const { planId } = shows(await decompose({ objective: "Get my smart contracts audited and shipped to production" }, { actor: me.actor }));
    const plan = (await planById(planId, me.co.id))!;
    await savePlan({ planId, rows: plan.rows.map((r) => ({ seq: r.seq, title: r.title, fieldId: r.fieldId, typeCode: r.typeCode, price: "10000", currency: "GBP", criteria: [`Done: ${r.title}`], dependsOn: r.dependsOn })) }, { actor: me.actor });
    const capped = await postPlan({ confirmed: true, planId }, { actor: me.actor });
    expect(capped).toMatchObject({ ok: false, code: "cap" });
    if (!capped.ok) {
      expect(capped.says).toMatch(new RegExp(`^This plan posts ${plan.rows.length} jobs; Tiny allows 4 open at once and you have 2 open, so 2 fit\\. Post fewer rows, close some, or move to [A-Z][a-z]+ on Plans\\.$`)); // a plan by name, never "Premium" (25 T-6)
      expect(capped.says).not.toContain("/premium");
    }
    expect(Number((await db().selectFrom("jobs").select((eb) => eb.fn.countAll<number>().as("n")).where("company_id", "=", me.co.id).where("state", "=", "open").executeTakeFirstOrThrow()).n)).toBe(2); // nothing written
    expect((await postPlan({ confirmed: true, planId, seqs: [1, 2] }, { actor: me.actor })).ok).toBe(true); // the two that fit post
  });

  it("posting goes through the one job writer: jobs land on the market with criteria, a project carries the dependencies, the plan is marked posted; unpriced rows refuse", async () => {
    // @spec §The Studio · 8, 10, U1, U4; §Posting · 11
    const me = await seeded();
    await db().updateTable("companies").set({ plan: "house" }).where("id", "=", me.co.id).execute(); // five jobs open at once: past Free's 3 (Plans p1)
    const { planId } = shows(await decompose({ objective: "Get my smart contracts audited and shipped to production" }, { actor: me.actor }));
    const unpriced = await postPlan({ confirmed: true, planId }, { actor: me.actor });
    expect(unpriced).toMatchObject({ ok: false, code: "unpriced" });
    if (!unpriced.ok) expect(unpriced.says).toContain("too thin");
    const plan = (await planById(planId, me.co.id))!;
    await savePlan({ planId, rows: plan.rows.map((r) => ({ seq: r.seq, title: r.title, fieldId: r.fieldId, typeCode: r.typeCode, price: "10000", currency: "GBP", criteria: [`Done: ${r.title}`], dependsOn: r.dependsOn })) }, { actor: me.actor });
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: me.actor.personId, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute(); // pays in at posting (Take-Rate §8)
    const part = await postPlan({ confirmed: true, planId, seqs: [1], hold: "on_post" }, { actor: me.actor }); // part of the plan: the rest stays open, not stranded
    expect(part, JSON.stringify(part)).toMatchObject({ ok: true });
    const partJob = (shows(part) as { jobs: { code: string }[] }).jobs[0]!;
    expect(await jobByCode(partJob.code, me.actor)).toMatchObject({ visibility: "public", paymentTerms: { hold: "on_post" } }); // the terms chosen in the Studio travel with the job
    expect((await planById(planId, me.co.id))!.state).not.toBe("posted");
    expect(await postPlan({ confirmed: true, planId, seqs: [1] }, { actor: me.actor })).toMatchObject({ ok: false, code: "none" });
    // saving the plan again from the editor keeps the posted marker: row 1 still cannot be posted twice
    const again = (await planById(planId, me.co.id))!;
    await savePlan({ planId, rows: again.rows.map((r) => ({ seq: r.seq, title: r.title, fieldId: r.fieldId, typeCode: r.typeCode, price: "10000", currency: "GBP", criteria: r.criteria, dependsOn: r.dependsOn })) }, { actor: me.actor });
    expect(await postPlan({ confirmed: true, planId, seqs: [1] }, { actor: me.actor })).toMatchObject({ ok: false, code: "none" });
    const second = await postPlan({ confirmed: true, planId, seqs: [2], title: "Audit and ship" }, { actor: me.actor }); // a second single row is still a job on its own (gap P2-1)
    expect(second.ok).toBe(true);
    expect((shows(second) as { project: { code: string } | null }).project).toBeNull();
    expect((await jobByCode((shows(second) as { jobs: { code: string }[] }).jobs[0]!.code, me.actor))!.project_id).toBeNull();
    const posted = await postPlan({ confirmed: true, planId, title: "Audit and ship" }, { actor: me.actor }); // the rest, posted together, form the project; the earlier rows join it, dependencies and all
    expect(posted.ok).toBe(true);
    const { jobs, project } = shows(posted) as { jobs: { seq: number; code: string; jobId: string }[]; project: { code: string } };
    expect(jobs.length).toBe(3); // rows 1 and 2 went before
    expect(project.code).toMatch(/^P-RJ/);
    const first = (await jobByCode(partJob.code, null))!;
    expect(first).toMatchObject({ state: "open", price: 10000n, field_id: "SC" });
    expect(first.criteria).toEqual([{ text: `Done: ${first.title}` }]);
    expect((await historyOf(first.id)).map((e) => e.name)).toEqual(["job.terms_confirmed", "job.posted"]); // the owner's tick, then the post (design/53)
    const pr = (await projectByCode(project.code, me.actor))!;
    expect(pr.jobs.length).toBe(5);
    expect(pr.deps.length).toBe(5);
    expect(pr.jobs.find((j) => j.code === jobs[2]!.code)!.derived).toBe("blocked"); // seq 5, posted in the last call
    expect((await planById(planId, me.co.id))!.state).toBe("posted");
    expect(await postPlan({ confirmed: true, planId }, { actor: me.actor })).toMatchObject({ ok: false, code: "posted" });
  });

  it("a row whose type has too few settled jobs is priced from its field's settled median, the figure /prices shows, and names its sample", async () => {
    // @spec §The Studio · 3, U3; §Prices · U5
    const me = await seeded();
    const { post } = await import("@/modules/jobs/acts/post");
    const { acceptNow: accept } = await import("../../../../tests/setup/helpers"); // an ask, approved at once (0082)
    const { deliver, confirm } = await import("@/modules/jobs/acts/move");
    const { stats } = await import("@/modules/prices/queries");
    const hp = await makePerson(); const hc = await makeCompany(hp.id);
    for (const person of [hp.id, me.p.id]) await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: person, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const holder = await actorFor(hp.id, hc.id, "owner");
    const codes: string[] = [];
    for (const price of ["100000", "200000", "300000"]) { // settled Front End work, none of it typed
      const j = shows(await post({ title: "A dashboard", description: "", fieldId: "FE", price, currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: me.actor }));
      await accept({ jobId: j.jobId }, { actor: holder }); await deliver({ jobId: j.jobId }, { actor: holder }); await confirm({ jobId: j.jobId }, { actor: holder }); await confirm({ jobId: j.jobId }, { actor: me.actor });
      codes.push(j.code);
    }
    const { planId } = shows(await decompose({ objective: "Get my smart contracts audited and shipped to production" }, { actor: me.actor }));
    const out = await savePlan({ planId, rows: [{ seq: 1, title: "A staking dashboard", fieldId: "FE", typeCode: "FE.APP.SURFACE", price: null, currency: "GBP", criteria: ["Live"], dependsOn: [] }, { seq: 2, title: "Full review", fieldId: "SC", typeCode: "SEC.AUDIT.FULL", price: null, currency: "GBP", criteria: ["Report"], dependsOn: [1] }] }, { actor: me.actor });
    expect(out.ok).toBe(true);
    const plan = (await planById(planId, me.co.id))!;
    const field = (await stats({ field: "FE" }))[0]!;
    expect(plan.estimate.priced[1]).toMatchObject({ basis: "field", typeN: 0, n: 3, thin: false, p50: field.p50!.toString() });
    expect([...plan.estimate.priced[1]!.sample].sort()).toEqual([...codes].sort());
    expect(plan.rows[0]!.price).toBe(field.p50);
    expect(plan.estimate.priced[2]).toMatchObject({ thin: true, n: 0, p50: null }); // nothing settled in Security & Audit: thin, and says 0
    expect(plan.estimate.thinRows).toEqual([2]);
    // a plan not yet posted is priced again when read: Security & Audit work settled since then shows in the row's line (26 C-6)
    const sc = shows(await post({ title: "A review", description: "", fieldId: "SC", price: "480000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: me.actor }));
    const need = (await db().selectFrom("fields").select("requires_licence_kind").where("id", "=", "SC").executeTakeFirst())?.requires_licence_kind;
    if (need) await db().insertInto("licences").values({ id: crypto.randomUUID(), company_id: hc.id, kind: need, number: "LIC-1", confirmed_at: new Date(), confirmed_by_person_id: me.p.id }).execute(); // the field asks for a confirmed licence
    for (const r of [await accept({ jobId: sc.jobId }, { actor: holder }), await deliver({ jobId: sc.jobId }, { actor: holder }), await confirm({ jobId: sc.jobId }, { actor: holder }), await confirm({ jobId: sc.jobId }, { actor: me.actor })]) expect(r).toMatchObject({ ok: true });
    expect((await planById(planId, me.co.id))!.estimate.priced[2]).toMatchObject({ thin: true, n: 1 }); // read fresh without a viewer too: every screen reads one total (Checklist 28)
    expect((await planById(planId, me.co.id, me.actor))!.estimate.priced[2]).toMatchObject({ thin: true, n: 1, sample: [sc.code] }); // read fresh
  });

  it("the engine is a port: a swapped adapter is what the act calls, and an error refunds the credits", async () => {
    // design/09 §The port (jev later), §Credits
    const me = await seeded();
    setEngineForTests({ name: "jev", async decompose() { throw new Error("jev down"); }, async answer() { return { outcome: "refused", reason: "no" }; } });
    try {
      const out = await decompose({ objective: "Get my smart contracts audited and shipped to production" }, { actor: me.actor });
      expect(out).toMatchObject({ ok: false, code: "cannot-cut-retry", says: expect.stringMatching(/no credits were used\. Press Try again/) }); // nothing came back: the card stays to press again
      expect((await creditsOf(me.co.id)).balance).toBe(50);
      expect((await db().selectFrom("engine_calls").select(["adapter", "outcome"]).where("company_id", "=", me.co.id).execute())).toEqual([{ adapter: "jev", outcome: "error" }]);
      setEngineForTests({ name: "jev", async decompose() { return { outcome: "answered", path: "model", from: "jev 0.1", confidence: 0.9, rows: [{ seq: 1, typeCode: "SEC.AUDIT.FULL", field: "SC", title: "Jev says audit", dependsOn: [] }], usage: { inputTokens: 10, outputTokens: 5, model: "jev-0.1" } }; }, async answer() { return { outcome: "refused", reason: "no" }; } });
      const ok = await decompose({ objective: "anything the model can cut" }, { actor: me.actor });
      expect(ok.ok).toBe(true);
      expect((await planById(shows(ok).planId, me.co.id))!.rows[0]!.title).toBe("Jev says audit");
      expect((await creditsOf(me.co.id)).balance).toBe(46);
    } finally { setEngineForTests(null); }
    void uuidv7;
  });

  it("a cut for a project deleted while the model worked saves nothing and gives its credits back (review 2026-11-17)", async () => {
    const me = await seeded();
    const pr = shows(await createProject({ title: "Gone soon", jobIds: [] }, { actor: me.actor })) as { id: string };
    setEngineForTests({ name: "jev", async decompose() { await db().deleteFrom("projects").where("id", "=", pr.id).execute(); return { outcome: "answered", path: "model", from: "jev 0.1", confidence: 0.9, rows: [{ seq: 1, typeCode: "SEC.AUDIT.FULL", field: "SC", title: "Jev says audit", dependsOn: [] }], usage: { inputTokens: 1, outputTokens: 1, model: "jev-0.1" } }; }, async answer() { return { outcome: "refused", reason: "no" }; } });
    try {
      const out = await decompose({ objective: "Get my smart contracts audited and shipped to production", projectId: pr.id }, { actor: me.actor });
      expect(out).toMatchObject({ ok: false, code: "not-found", says: expect.stringContaining("no credits were used") });
      expect((await creditsOf(me.co.id)).balance).toBe(50);
      expect(await db().selectFrom("studio_plans").select("id").where("company_id", "=", me.co.id).execute()).toEqual([]);
    } finally { setEngineForTests(null); }
  });

  it("a conversation opened with a trade's title cuts from that trade as its starting point, after the answers", async () => {
    const me = await seeded(); const t = CUT_TEMPLATES[0]!;
    const starts: (string | undefined)[] = [];
    setEngineForTests({ name: "jev", async decompose(req) { starts.push(req.start); return { outcome: "answered", path: "model", from: "jev 0.1", confidence: 0.9, rows: [{ seq: 1, typeCode: "SEC.AUDIT.FULL", field: "SC", title: "Jev says audit", dependsOn: [] }], usage: { inputTokens: 1, outputTokens: 1, model: "jev-0.1" } }; }, async answer() { return { outcome: "refused", reason: "no" }; } });
    try {
      expect((await decompose({ objective: `${t.title}, for a team of five on Ethereum`, __opened: t.title }, { actor: me.actor })).ok).toBe(true);
      expect((await decompose({ objective: "Audit our contracts before launch", __opened: "Audit our contracts before launch" }, { actor: me.actor })).ok).toBe(true);
      expect(starts).toEqual([t.label, undefined]);
    } finally { setEngineForTests(null); }
  });

  it("a model cut rests on the member's answers and its assumptions, never on the count; the reasons follow the jobs through edits (QA 2026-11-14)", async () => {
    expect(parseDecomposition({ rows: [{ seq: 1, typeCode: "SEC.AUDIT.FULL", title: "Full review", dependsOn: [] }], why: "  One job: the review and its fixes go to one firm. Fixes go to the firm that found them. ", assumed: "" }, registry)).toMatchObject({ why: "Fixes go to the firm that found them.", assumed: undefined });
    const me = await seeded();
    const brief = [{ q: "Which chain?", a: "Ethereum", state: "answered" as const }, { q: "Audited before?", a: "I don't know", state: "unknown" as const }];
    let asked: unknown = null;
    const rows = [{ seq: 1, typeCode: "SEC.AUDIT.FULL", field: "SC", title: "Audit of the contracts", dependsOn: [], estimate: { minor: "500000", source: null }, from: [{ source: "answer" as const, answer: 1, text: "You said Ethereum, so an EVM audit firm." }] }];
    const basis = { summary: "An audit of your Ethereum contracts before release.", answers: [{ answer: 1, effect: "Ethereum means an EVM audit firm.", rows: [1] }], assumptions: [{ about: "Earlier audits", assumed: "Never audited before, so a full audit.", change: "Tell me if it was audited and I will cut a re-check.", rows: [1] }], leftOut: [] };
    setEngineForTests({ name: "jev", async decompose(req) { asked = { brief: req.brief, budget: req.budget, currency: req.currency, maxRows: req.maxRows }; return { outcome: "answered", path: "model", from: "jev 0.1", confidence: 0.9, rows, why: basis.summary, assumed: basis.assumptions[0]!.assumed, basis, usage: { inputTokens: 1, outputTokens: 1, model: "jev-0.1" } }; }, async answer() { return { outcome: "refused", reason: "no" }; } });
    try {
      const out = await decompose({ objective: "Audit our contracts", budget: 100, __brief: brief }, { actor: me.actor });
      expect(asked).toEqual({ brief, budget: { amount: 100, currency: "GBP" }, currency: "GBP", maxRows: undefined }); // the whole cut is asked for; rows past the limit are locked, not cut (client checklist 2026-12-14). The answers and the budget reach the engine as the member gave them
      expect(out.ok && out.says).toBe("Cut into 1 job from jev 0.1. Key figures: the jobs come to more than your budget of £100, about 3 weeks (rough) end to end. An audit of your Ethereum contracts before release. Ask me to fit the plan to your budget.");
      const planId = shows(out).planId as string;
      const kept = await planById(planId, me.co.id);
      expect(kept).toMatchObject({ why: basis.summary, assumed: "Never audited before, so a full audit.", basis: { ...basis, brief, budget: { amount: 100, currency: "GBP" } } });
      expect(kept!.rows[0]!.from).toEqual(rows[0]!.from);
      const at = async () => new Date((await planById(planId, me.co.id))!.updated_at).toISOString();
      expect(await editRows({ planId, at: await at(), add: [{ title: "Fix what the audit finds", fieldId: "SC" }] }, { actor: me.actor })).toMatchObject({ ok: true });
      const moved = await planById(planId, me.co.id);
      expect(moved!.rows.map((r) => [r.title, r.from?.length ?? 0])).toEqual([["Audit of the contracts", 1], ["Fix what the audit finds", 0]]); // a hand-added job has no reasons; the audit keeps its own
      expect(moved).toMatchObject({ why: basis.summary }); // the basis stands through an edit
      await db().updateTable("studio_plans").set({ why: "Two jobs.", assumed: "Kept general.", basis: null }).where("id", "=", planId).execute();
      expect(await editRows({ planId, at: await at(), drop: [1] }, { actor: me.actor })).toMatchObject({ ok: true });
      expect(await planById(planId, me.co.id)).toMatchObject({ why: null, assumed: null }); // a plan cut before the basis: its free text no longer holds
    } finally { setEngineForTests(null); }
  });
});

describe("work of any kind (Rohit, 2026-11-07: \"open for any kind\")", () => {
  it("every field is open and Other work has a type, so a model cut of any industry keeps its rows", () => {
    expect(FIELDS.every((f) => f.open)).toBe(true);
    expect(FIELDS.find((f) => f.id === "GN")).toMatchObject({ name: "Other work", open: true });
    expect(JOB_TYPES.find((t) => t.field === "GN" && !t.gap)).toBeTruthy();
    const rows = normaliseCut([{ seq: 1, typeCode: "", gap: true, field: "GN", title: "Bakery flour supplier shortlist", dependsOn: [] }, { seq: 2, typeCode: "GEN.JOB", title: "Opening week leaflet drop", dependsOn: [1] }], registry); // a fit-out now files under trades and an opening day is a milestone (QA 2026-11-08)
    expect(rows.map((r) => r.field)).toEqual(["GN", "GN"]);
    expect(FORMAT_RULES).not.toMatch(/is left out/);
  });

  it("a bakery is cut, saved and kept as the company's own trade, though no row has a specific job type", async () => {
    const me = await seeded();
    const rows = [{ seq: 1, typeCode: "GAP", field: "GN", gap: true, title: "Bakery site and lease", dependsOn: [] }, { seq: 2, typeCode: "GAP", field: "GN", gap: true, title: "Ovens and kitchen fit-out", dependsOn: [1] }, { seq: 3, typeCode: "GAP", field: "GR", gap: true, title: "Opening week promotion", dependsOn: [2] }];
    setEngineForTests({ name: "jev", async decompose() { return { outcome: "answered", path: "model", from: "jev 0.1", confidence: 0.5, rows, usage: { inputTokens: 1, outputTokens: 1, model: "jev-0.1" } }; }, async answer() { return { outcome: "refused", reason: "no" }; } });
    try {
      const out = await decompose({ objective: "Open a vegan bakery in Lisbon" }, { actor: me.actor });
      expect(out).toMatchObject({ ok: true });
      const planId = shows(out).planId as string;
      expect((await planById(planId, me.co.id))!.rows.map((r) => r.fieldId)).toEqual(["GN", "GN", "GR", "CM", "GN"]); // a bakery's fire risk assessment and insurance (QA 15 Dec Q15-9)
      expect(await saveAsTemplate({ planId, title: "A vegan bakery opened" }, { actor: me.actor })).toMatchObject({ ok: true });
      const kept = await db().selectFrom("cut_templates").select(["rows", "field_id"]).where("company_id", "=", me.co.id).executeTakeFirstOrThrow();
      expect(kept.field_id).toBe("GN");
      expect(normaliseCut(kept.rows, registry)).toHaveLength(5); // cut again from the trade, every row comes back
    } finally { setEngineForTests(null); }
  });
});

// @spec QA 15 Dec round 5 · a full plan cut with no basis still shows what it could not take
describe("Left out without a basis", () => {
  it("records the premises' fire risk assessment and insurance when a basis-less cut is full", async () => {
    const me = await seeded();
    const rows = Array.from({ length: 25 }, (_, i) => ({ seq: i + 1, typeCode: "GAP", field: "GN", gap: true, title: i === 0 ? "Café fit-out" : `Piece of work number ${i + 1}`, dependsOn: [] }));
    setEngineForTests({ name: "jev", async decompose() { return { outcome: "answered", path: "model", from: "jev 0.1", confidence: 0.5, rows, usage: { inputTokens: 1, outputTokens: 1, model: "jev-0.1" } }; }, async answer() { return { outcome: "refused", reason: "no" }; } });
    try {
      const out = await decompose({ objective: "Open a café in Leeds" }, { actor: me.actor });
      expect(out).toMatchObject({ ok: true });
      const plan = await db().selectFrom("studio_plans").select("basis").where("id", "=", shows(out).planId as string).executeTakeFirstOrThrow();
      expect((plan.basis as { leftOut: { what: string }[] }).leftOut.map((l) => l.what)).toEqual(["Fire risk assessment", "Insurance for the premises"]);
    } finally { setEngineForTests(null); }
  });
});

describe("studio.deletePlan (26 Q-24)", () => {
  it("discards a draft plan of the company's own; refuses a posted plan, another company's, and a viewer", async () => {
    // GUIDELINES §66: what it writes and each refusal
    const me = await seeded(); const other = await seeded();
    const plan = async (state: string) => { const id = uuidv7(); await db().insertInto("studio_plans").values({ id, company_id: me.co.id, person_id: me.p.id, objective: "Ship the bridge", state }).execute(); return id; };
    const draft = await plan("draft"); const posted = await plan("posted");
    expect(await deletePlan({ planId: draft }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await deletePlan({ planId: draft }, { actor: await actorFor(me.p.id, me.co.id, "viewer") })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await deletePlan({ planId: posted }, { actor: me.actor })).toMatchObject({ ok: false, code: "posted" });
    expect(await deletePlan({ planId: draft }, { actor: me.actor })).toMatchObject({ ok: true, says: "Plan discarded." });
    expect((await db().selectFrom("studio_plans").select("id").where("company_id", "=", me.co.id).execute()).map((r) => r.id)).toEqual([posted]);
    expect(await deletePlan({ planId: draft }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-found" });
  });
});

