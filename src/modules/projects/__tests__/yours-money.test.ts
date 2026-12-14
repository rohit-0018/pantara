// @spec design/19 "You" jobs: no price, no cost, never posted · QA 2026-12-14 A round 2: Insights, the Studio's read and Run counted them as Market jobs
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { costReadings, planMoney } from "@/modules/studio/insights";
import { estimate } from "@/modules/studio/acts/plan";
import { projectStateFor } from "../queries";
import { runPlan } from "../ui/map-model";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

type P = Parameters<typeof planMoney>[0];
const plan = (rows: Record<string, unknown>[]) => ({ company_id: "00000000-0000-4000-8000-000000000001", rows: rows.map((r) => ({ title: "J", dependsOn: [], currency: "GBP", fieldId: "LE", price: null, ...r })), estimate: { priced: {} } }) as unknown as P;

describe("the owner's own jobs are not Market jobs", () => {
  it("carry no price or fee in what posting costs (Insights) or in the plan's money (studio_plan)", () => {
    const p = plan([{ seq: 1, price: 160100n }, { seq: 2, price: 45000n, by: "you" }]);
    expect(costReadings(p).cost.map((c) => [c.jobs, c.n])).toEqual([["160100", 1]]);
    const m = planMoney(p);
    expect(m.all.map((c) => [c.jobs, c.n])).toEqual([["160100", 1]]);
    expect(m.toPost.map((c) => [c.jobs, c.n])).toEqual([["160100", 1]]);
  });
  it("count in no cost when a row edit says what the plan comes to", async () => {
    const row = (seq: number, o: Record<string, unknown>) => ({ seq, title: `Row ${seq}`, fieldId: "LE", typeCode: null, currency: "GBP", criteria: ["Done"], scope: null, phase: "ground", dependsOn: [], ...o });
    const est = await estimate([row(1, { price: 190000n }), row(2, { price: 15000n, by: "you" })] as never);
    expect(est.estimate.cost).toEqual({ GBP: "190000" });
  });
  it("are named as the owner's own in the Studio's read of the project, with no price", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const projectId = uuidv7();
    await db().insertInto("projects").values({ id: projectId, code: `P-Y${projectId.slice(-5).toUpperCase()}`, company_id: co.id, title: "Books", objective: "Bookkeeping practice" }).execute();
    const rows = [{ seq: 1, title: "Terms of business", fieldId: "LE", price: "52000", currency: "GBP", by: "market", dependsOn: [], postedJobId: null },
      { seq: 2, title: "Pay the ICO fee", fieldId: "GN", price: "15000", currency: "GBP", by: "you", dependsOn: [], postedJobId: null }];
    await db().insertInto("studio_plans").values({ id: uuidv7(), company_id: co.id, person_id: p.id, project_id: projectId, objective: "Bookkeeping practice", state: "draft", rows: JSON.stringify(rows) }).execute();
    const s = await projectStateFor(projectId, actor);
    expect(s).toMatch(/1\. Terms of business · market · 520/);
    expect(s).toContain("2. Pay the ICO fee · the owner's own job, never posted");
    expect(s).not.toMatch(/Pay the ICO fee[^\n]*150/);
  });
  it("hold back a row that waits on one until it is marked done, as the row's own line says", () => {
    const b = (seq: number, o: Record<string, unknown> = {}) => ({ seq, after: [] as { seq: number }[], postedJobId: null, price: "10000", capital: null, ai: null, ...o });
    const undone = runPlan([b(1, { price: null, yours: { done: false } }), b(2, { after: [{ seq: 1 }] }), b(3, { after: [{ seq: 2 }] })] as never);
    expect(undone.post.map((x) => x.seq)).toEqual([]);
    const done = runPlan([b(1, { price: null, yours: { done: true } }), b(2, { after: [{ seq: 1 }] })] as never);
    expect(done.post.map((x) => x.seq)).toEqual([2]);
  });
});
