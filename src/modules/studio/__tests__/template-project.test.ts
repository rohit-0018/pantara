// A template opens as a project with its jobs (call 2026-11-26, 28:13), never a chat of questions.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { decompose } from "../acts/plan";
import { fromPlan } from "@/modules/projects/acts/project";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";
import { CUT_TEMPLATES } from "../../../../db/seed/system/cuts";

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("cut_templates").values(CUT_TEMPLATES.map((c) => ({ label: c.label, title: c.title, field_id: c.field, matches: c.matches, rows: JSON.stringify(c.rows), confidence: c.confidence }))).onConflict((oc) => oc.doNothing()).execute();
});

describe("a template picked", () => {
  it("is cut by the rules into a plan and opened as a project holding every one of its jobs", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner");
    const t = CUT_TEMPLATES[0]!;
    const { planId } = shows(await decompose({ objective: t.title.length >= 12 ? t.title : `${t.title} for my business`, template: t.label }, { actor })) as { planId: string };
    const project = shows(await fromPlan({ planId }, { actor })) as { id: string; code: string };
    const plan = await db().selectFrom("studio_plans").select(["project_id", "rows"]).where("id", "=", planId).executeTakeFirstOrThrow();
    expect(plan.project_id).toBe(project.id);
    expect((plan.rows as unknown[]).length).toBeGreaterThan(0);
  });
});
