// The plan table of Pantara-Plans.pdf p1–p2 (Week 3 close, Lane G): Free by name, open jobs and open projects, templates, the Studio's cut.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { setEngineForTests } from "@/core/ports/engine";
import { rulesEngine } from "@/core/engine/rules";
import { post, saveTemplate } from "@/modules/jobs/acts/post";
import { create as createProject } from "@/modules/projects/acts/project";
import { decompose, savePlan } from "@/modules/studio/acts/plan";
import { planById } from "@/modules/studio/queries";
import { premiumOf, plans } from "../queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(plan?: "operator" | "house") {
  const p = await makePerson(); const co = await makeCompany(p.id);
  if (plan) await db().updateTable("companies").set({ plan }).where("id", "=", co.id).execute();
  return { co, actor: await actorFor(p.id, co.id, "owner") };
}
const body = (title = "Plan table job") => ({ title, description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" });
const field = () => db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();

describe("the plan table (Pantara-Plans.pdf p1–p2)", () => {
  it("the plan coded standard is called Free, and the caps are the PDF's: 3 / 20 / no limit open jobs, 1 / 3 / no limit open projects", async () => {
    const all = await plans();
    expect(all.map((p) => p.name)).toEqual(["Free", "Operator", "House"]);
    expect(all.map((p) => p.code)).toEqual(["standard", "operator", "house"]);
    const caps = (await Promise.all(["standard", "operator", "house"].map(async (code) => { const c = await company(code === "standard" ? undefined : code as "operator"); return (await premiumOf(c.co.id)).plan.caps; })));
    expect(caps.map((c) => [c.open_jobs, c.projects, c.searches, c.studio_jobs, c.templates])).toEqual([[3, 1, 3, 9, 3], [20, 3, 20, 40, Infinity], [Infinity, Infinity, Infinity, Infinity, Infinity]]);
  });

  it("Free posts 3 open jobs and is refused the fourth with the plan named and what lifts it", async () => {
    await field();
    const me = await company();
    for (let i = 0; i < 3; i++) expect((await post(body(), { actor: me.actor })).ok).toBe(true);
    const refused = await post(body(), { actor: me.actor });
    expect(refused).toMatchObject({ ok: false, code: "cap", says: "Free allows 3 open jobs at once; you have 3. Close one, or move to Operator on Plans." });
  });

  it("an open project is one with a job still open: Free runs one; once its jobs close, another can be made", async () => {
    await field();
    const me = await company();
    const a = (shows(await post(body("Step one"), { actor: me.actor })) as { jobId: string }).jobId;
    const b = (shows(await post(body("Step two"), { actor: me.actor })) as { jobId: string }).jobId;
    expect((await createProject({ title: "First block", jobIds: [a] }, { actor: me.actor })).ok).toBe(true);
    expect(await createProject({ title: "Second block", jobIds: [b] }, { actor: me.actor })).toMatchObject({ ok: false, code: "cap", says: "Free allows 1 open project at once; you have 1. Close the jobs of one, or move to Operator on Plans." });
    expect((await premiumOf(me.co.id)).usage.projects).toBe(1);
    await db().updateTable("jobs").set({ state: "withdrawn" }).where("id", "=", a).execute();
    expect((await premiumOf(me.co.id)).usage.projects).toBe(0);
    expect((await createProject({ title: "Second block", jobIds: [b] }, { actor: me.actor })).ok).toBe(true);
  });

  it("Free keeps 3 templates and is refused a fourth; Operator keeps more", async () => {
    await field();
    for (const [plan, n] of [[undefined, 3], ["operator", 4]] as const) {
      const me = await company(plan);
      const jobId = (shows(await post(body(), { actor: me.actor })) as { jobId: string }).jobId;
      for (let i = 0; i < n; i++) expect((await saveTemplate({ jobId, name: `Template ${i}` }, { actor: me.actor })).ok).toBe(true);
      if (!plan) expect(await saveTemplate({ jobId, name: "One more" }, { actor: me.actor })).toMatchObject({ ok: false, code: "cap", says: "Free keeps 3 templates; you have 3. Remove one on Post a job, or move to Operator on Plans." });
    }
  });

  it("the Studio cuts a brief into at most 9 jobs on Free and says so; Operator keeps up to 40; a saved plan past the cap is refused", async () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({ seq: i + 1, typeCode: "GAP", gap: true, field: "PR", title: `Step number ${i + 1}`, dependsOn: i ? [i] : [] }));
    setEngineForTests({ ...rulesEngine, decompose: async () => ({ outcome: "answered", path: "model", from: "the model", confidence: 0.5, rows }) });
    await field();
    try {
      const free = await company();
      const cut = await decompose({ objective: "Twelve steps of protocol work, in order" }, { actor: free.actor });
      expect(cut.ok && cut.says).toContain("Free breaks a brief into at most 9 jobs, so the last 3 were left out; Operator on Plans takes more.");
      const plan = (await planById((shows(cut) as { planId: string }).planId, free.co.id))!;
      expect(plan.rows.map((r) => r.seq)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      const tenth = { ...plan.rows[8]!, seq: 10, title: "One step too many", dependsOn: [] };
      expect(await savePlan({ planId: plan.id, rows: [...plan.rows, tenth].map((r) => ({ ...r, price: r.price?.toString() ?? null })) }, { actor: free.actor }))
        .toMatchObject({ ok: false, code: "cap", says: "Free breaks a brief into at most 9 jobs and this plan has 10. Take out 1, or move to Operator on Plans." });
      const op = await company("operator");
      const whole = await decompose({ objective: "Twelve steps of protocol work, in order" }, { actor: op.actor });
      expect((await planById((shows(whole) as { planId: string }).planId, op.co.id))!.rows).toHaveLength(12);
    } finally { setEngineForTests(null); }
  });
});
