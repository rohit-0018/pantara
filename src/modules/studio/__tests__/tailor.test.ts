// A template's questions (client call 2026-10-19, item 34): the base template is the least the work needs, and the member's answers fit it.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests, type Registry } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { tailor, answersFor, questionsOf, formAnswers } from "@/core/engine/tailor";
import { normaliseCut } from "@/core/engine/cut";
import { decompose, tailorPlan, savePlan, postPlan } from "../acts/plan";
import { planById, templateQuestions } from "../queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";
import { CUT_QUESTIONS } from "../../../../db/seed/system/cut-questions";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

const registry: Registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: !j.gap }));
const raise = CUT_TEMPLATES.find((t) => t.label === "raise")!;

async function seeded() {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("cut_templates").values(CUT_TEMPLATES.map((c) => ({ label: c.label, title: c.title, field_id: c.field, matches: c.matches, rows: JSON.stringify(c.rows), confidence: c.confidence, questions: JSON.stringify(CUT_QUESTIONS[c.label] ?? []) }))).onConflict((oc) => oc.doNothing()).execute();
  const p = await makePerson(); const co = await makeCompany(p.id);
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("the questions as written", () => {
  it("every platform template asks something, every question is well formed, and every choice leaves rows that cut", () => {
    for (const t of CUT_TEMPLATES) {
      const qs = CUT_QUESTIONS[t.label] ?? [];
      expect(qs.length, t.label).toBeGreaterThan(0);
      expect(questionsOf(qs)).toHaveLength(qs.length); // none is thrown away as malformed
      const seqs = new Set(t.rows.map((r) => r.seq));
      for (const q of qs) for (const o of q.options) {
        for (const d of o.drop ?? []) expect(seqs.has(d), `${t.label}.${q.id}.${o.value} drops ${d}`).toBe(true);
        for (const a of o.add ?? []) expect(registry.some((r) => r.code === a.typeCode && r.active), `${t.label}.${q.id} adds ${a.typeCode}`).toBe(true);
        expect(tailor(t.rows, qs, { [q.id]: o.value }, registry).length, `${t.label}.${q.id}.${o.value}`).toBeGreaterThan(0);
      }
    }
    expect(Object.keys(CUT_QUESTIONS).every((k) => CUT_TEMPLATES.some((t) => t.label === k))).toBe(true); // no questions for a template that is not there
  });
});

describe("tailor", () => {
  it("with no answers is the template as written; answers drop and add rows, dependencies follow, and unknown answers fall back", () => {
    const qs = CUT_QUESTIONS.raise!;
    expect(tailor(raise.rows, qs, {}, registry)).toEqual(normaliseCut(raise.rows, registry));
    expect(answersFor(qs, { have: ["nonsense"], instrument: "nonsense", stray: "x" })).toEqual({ have: ["none"], instrument: "safe" });
    const formed = tailor(raise.rows, qs, { have: ["entity"] }, registry);
    expect(formed.map((r) => r.typeCode)).not.toContain("LEG.EW.ENTITY");
    expect(formed).toHaveLength(raise.rows.length - 1);
    expect(formed.every((r) => r.dependsOn.every((d) => d < r.seq))).toBe(true); // renumbered, each waiting only on earlier rows
    const token = tailor(raise.rows, qs, { instrument: "token" }, registry);
    expect(token.map((r) => r.typeCode)).toEqual(expect.arrayContaining(["CAP.TOKEN"]));
    expect(token.map((r) => r.typeCode)).not.toContain("CAP.SAFE");
    expect(token.map((r) => r.typeCode)).not.toContain("CAP.EQUITY");
    const entity = token.find((r) => r.typeCode === "LEG.EW.ENTITY")!, warrant = token.find((r) => r.typeCode === "CAP.TOKEN")!;
    expect(warrant.dependsOn).toContain(entity.seq); // an added row waits on the template's row it named
  });
});

describe("studio.tailorPlan", () => {
  it("fits a plan cut from a template to the answers, free, keeps the answers, and is asked again on the page", async () => {
    setEngineForTests(rulesEngine);
    const { co, actor } = await seeded();
    const cut = await decompose({ objective: "Raising money, and the paperwork under it", template: "raise" }, { actor });
    expect(cut.ok).toBe(true);
    const planId = (shows(cut) as { planId: string }).planId;
    const before = (await planById(planId, co.id))!;
    expect(before.template_label).toBe("raise");
    expect((await templateQuestions(before.template_label))!.questions.map((q) => q.id)).toEqual(["have", "instrument"]);

    const out = await tailorPlan({ planId, answers: { have: ["entity", "investors"] } }, { actor });
    expect(out).toMatchObject({ ok: true, says: "Fitted to your answers: 3 jobs." });
    const after = (await planById(planId, co.id))!;
    expect(after.rows.map((r) => r.typeCode)).toEqual(["CAP.SAFE", "INT.DILIGENCE", "CAP.EQUITY"]);
    expect(after.answers).toEqual({ have: ["entity", "investors"], instrument: "safe" });
    // @spec QA 17 Dec E4 · fitting again keeps what the member now saw, so later template edits leave it alone
    const kept = (await db().selectFrom("studio_plans").select("template_answers").where("id", "=", planId).executeTakeFirstOrThrow()).template_answers as { answers: unknown; saw: { title: string; meant: string[] } };
    expect(kept.answers).toEqual({ have: ["entity", "investors"], instrument: "safe" });
    expect(kept.saw.meant).toEqual(after.rows.map((r) => r.title));
    // asked again from the plan page's form: ticked several times, a list; a single choice its value
    const fd = new FormData(); fd.set("planId", planId); fd.append("answer.have", "entity"); fd.append("answer.have", "investors"); fd.set("answer.instrument", "safe");
    expect(formAnswers(fd)).toEqual({ have: ["entity", "investors"], instrument: "safe" });
    expect(await tailorPlan({ planId, answers: formAnswers(fd) }, { actor })).toMatchObject({ ok: true, says: "Fitted to your answers: 3 jobs." });
    expect((await planById(planId, co.id))!.answers).toEqual({ have: ["entity", "investors"], instrument: "safe" });
    // asked again: back to the template as written
    await tailorPlan({ planId, answers: {} }, { actor });
    expect((await planById(planId, co.id))!.rows).toHaveLength(raise.rows.length);
  });

  it("refuses once a row is posted, and on a plan that came from no template", async () => {
    setEngineForTests(rulesEngine);
    const { co, actor } = await seeded();
    const planId = (shows(await decompose({ objective: "Raising money, and the paperwork under it", template: "raise" }, { actor })) as { planId: string }).planId;
    const plan = (await planById(planId, co.id))!;
    await savePlan({ planId, rows: plan.rows.map((r) => ({ ...r, price: "1000" })) }, { actor });
    expect((await postPlan({ confirmed: true, planId, seqs: [1] }, { actor })).ok).toBe(true);
    expect(await tailorPlan({ planId, answers: { have: ["entity"] } }, { actor })).toMatchObject({ ok: false, code: "posted" });
    await db().updateTable("studio_plans").set({ template_label: null }).where("company_id", "=", co.id).execute();
    const other = (shows(await decompose({ objective: "Raising money, and the paperwork under it", template: "raise" }, { actor })) as { planId: string }).planId;
    await db().updateTable("studio_plans").set({ template_label: null }).where("id", "=", other).execute();
    expect(await tailorPlan({ planId: other, answers: {} }, { actor })).toMatchObject({ ok: false, code: "no-questions" });
  });
});
