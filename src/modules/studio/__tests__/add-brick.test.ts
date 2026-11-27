// A new job on a project's map, from its "Add a brick" panel or a sentence in its Studio (user 2026-11-27), not only a posted job picked.
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { setEngineForTests, type DecisionEngine } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { addBrick } from "../acts/plan";
import { runTurn } from "@/modules/agent/loop";
import { say } from "@/modules/agent/acts/say";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { FIELDS, JOB_TYPES } from "../../../../db/seed/system/fields";

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  await db().insertInto("job_types").values(JOB_TYPES.map((j, i) => ({ code: j.code, field_id: j.field, name: j.name, position: i, active: !j.gap }))).onConflict((oc) => oc.doNothing()).execute();
});
afterEach(() => setEngineForTests(null));

async function setUp() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner");
  const project = { id: uuidv7(), code: `P-B${Math.random().toString(36).slice(2, 7).toUpperCase()}`, title: "Cafe in Shoreditch" };
  await db().insertInto("projects").values({ ...project, company_id: co.id }).execute();
  const plans = () => db().selectFrom("studio_plans").select(["id", "state", "rows", "project_id"]).where("project_id", "=", project.id).execute();
  return { p, co, actor, project, plans };
}

describe("studio.addBrick", () => {
  it("puts a new job on a project with no plan, then on the same plan, and a posted plan reopens to post it", async () => {
    // @spec §Projects · 3
    const s = await setUp();
    expect(shows(await addBrick({ projectId: s.project.id, title: "Find a bookkeeper", fieldId: "GN" }, { actor: s.actor }))).toMatchObject({ seq: 1 });
    shows(await addBrick({ projectId: s.project.id, title: "Logo for the cafe", fieldId: "DS", price: "300", dependsOn: [1] }, { actor: s.actor }));
    const [plan, ...more] = await s.plans();
    expect(more).toEqual([]);
    expect((plan!.rows as { seq: number; title: string; dependsOn: number[]; by?: string }[]).map((r) => [r.seq, r.title, r.dependsOn])).toEqual([[1, "Find a bookkeeper", []], [2, "Logo for the cafe", [1]]]);
    expect((plan!.rows as { by?: string }[])[1]!.by).toBe("ai"); // a logo is Pantara AI's by default, as in a cut
    await db().updateTable("studio_plans").set({ state: "posted" }).where("id", "=", plan!.id).execute();
    shows(await addBrick({ projectId: s.project.id, title: "Menu boards", fieldId: "DS" }, { actor: s.actor }));
    expect((await s.plans())[0]!.state).toBe("draft");
  });

  it("refuses another company's project, and a job that waits on a row the plan lacks", async () => {
    const s = await setUp(); const other = await setUp();
    expect(await addBrick({ projectId: s.project.id, title: "Find a bookkeeper", fieldId: "GN" }, { actor: other.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect(await addBrick({ projectId: s.project.id, title: "Find a bookkeeper", fieldId: "GN", dependsOn: [4] }, { actor: s.actor })).toMatchObject({ ok: false, code: "bad-dependency" });
    expect(await s.plans()).toEqual([]);
  });

  it("two adds at once to a project with no plan make one plan holding both (review 2026-11-27)", async () => {
    const s = await setUp();
    await Promise.all([addBrick({ projectId: s.project.id, title: "Find a bookkeeper", fieldId: "GN" }, { actor: s.actor }), addBrick({ projectId: s.project.id, title: "Menu boards", fieldId: "DS" }, { actor: s.actor })]);
    const all = await s.plans();
    expect(all).toHaveLength(1);
    expect((all[0]!.rows as { seq: number }[]).map((r) => r.seq)).toEqual([1, 2]);
  });

  it("a sentence in the project's Studio adds the job to its map, with or without a model", async () => {
    const s = await setUp();
    const turn = async (message: string) => {
      const t = shows(await say({ threadId: null, message }, { actor: s.actor })) as { threadId: string; history: { role: "member" | "assistant"; body: string }[] };
      await db().updateTable("assistant_threads").set({ project_id: s.project.id }).where("id", "=", t.threadId).execute();
      return runTurn({ actor: s.actor, threadId: t.threadId, message, history: t.history, planIds: [], project: s.project, emit: () => {} });
    };
    setEngineForTests({ ...rulesEngine });
    await turn("Add a job posting to the careers page");
    expect(await s.plans()).toEqual([]); // an ordinary sentence is never taken for a brick
    expect((await turn("Add a job: find a bookkeeper")).text).toMatch(/^Added "Find a bookkeeper" to Cafe in Shoreditch's map as job 1/);
    const model: DecisionEngine = { ...rulesEngine, name: "claude", async converse(req) {
      const said = await req.call("studio_addBrick", { title: "Signage for the shopfront", fieldId: "GN", intent: "add a brick for the shopfront signage" });
      req.onText(said); return { outcome: "answered", text: said };
    } };
    setEngineForTests(model);
    await turn("add a brick for the shopfront signage");
    expect(((await s.plans())[0]!.rows as { title: string }[]).map((r) => r.title)).toEqual(["Find a bookkeeper", "Signage for the shopfront"]);
  });
});
