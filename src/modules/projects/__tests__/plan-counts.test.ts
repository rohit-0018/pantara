// @spec QA 2026-12-10 #3 review · the list card's "ready" is Run's rule: priced and waiting on no piece Pantara AI has still to make
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { planCountsOf } from "../project-queries";
import { workspaceOf } from "../workspace-queries";
import { planFigures } from "../plan-figures";
import { makeCompany, makePerson, actorFor } from "../../../../tests/setup/helpers";

describe("planCountsOf", () => {
  it("counts a held row (it waits on an unmade piece) and an unpriced one as not ready", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id);
    const projectId = uuidv7();
    await db().insertInto("projects").values({ id: projectId, code: `P-C${projectId.slice(-5).toUpperCase()}`, company_id: co.id, title: "Candles", objective: "Sell candles" }).execute();
    const rows = [
      { seq: 1, title: "Website", fieldId: "DS", price: null, currency: "GBP", by: "ai", ai: { kind: "website", what: null }, dependsOn: [], postedJobId: null },
      { seq: 2, title: "Shop fit-out", fieldId: "LE", price: "41100", currency: "GBP", by: "market", dependsOn: [1], postedJobId: null },
      { seq: 3, title: "Company set-up", fieldId: "LE", price: "60000", currency: "GBP", by: "market", dependsOn: [], postedJobId: null },
      { seq: 4, title: "Insurance", fieldId: "LE", price: null, currency: "GBP", by: "market", dependsOn: [], postedJobId: null },
    ];
    await db().insertInto("studio_plans").values({ id: uuidv7(), company_id: co.id, person_id: p.id, project_id: projectId, objective: "Sell candles", state: "draft", path: "manual", rows: JSON.stringify(rows) }).execute();
    const f = (await planCountsOf([projectId], co.id)).get(projectId)!;
    expect(f).toMatchObject({ toPost: 3, unpriced: 1, ready: 1, ai: { total: 1 } });
  });
  it("leaves the owner's own job out of what the plan comes to and of what is ready to post (QA 2026-12-14 A)", async () => {
    // @spec design/19 "You" jobs: no cost, never posted
    const p = await makePerson(); const co = await makeCompany(p.id);
    const projectId = uuidv7();
    await db().insertInto("projects").values({ id: projectId, code: `P-Y${projectId.slice(-5).toUpperCase()}`, company_id: co.id, title: "Books", objective: "Bookkeeping practice" }).execute();
    const rows = [
      { seq: 1, title: "Terms of business", fieldId: "LE", price: "52000", currency: "GBP", by: "market", dependsOn: [], postedJobId: null },
      { seq: 2, title: "Open a business bank account", fieldId: "GN", price: "12000", currency: "GBP", by: "you", dependsOn: [], postedJobId: null },
    ];
    await db().insertInto("studio_plans").values({ id: uuidv7(), company_id: co.id, person_id: p.id, project_id: projectId, objective: "Bookkeeping practice", state: "draft", path: "manual", rows: JSON.stringify(rows) }).execute();
    const f = (await planCountsOf([projectId], co.id)).get(projectId)!;
    expect(f).toMatchObject({ ready: 1, planned: { GBP: 52000n } });
  });
  it("counts locked rows and the owner's own jobs as the page does: neither ready nor unpriced, a done one done (QA 2026-12-14 A review)", async () => {
    // @spec client checklist 2026-12-14 (Free holds 9 jobs a project) · design/19 "You" jobs
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id);
    const projectId = uuidv7();
    await db().insertInto("projects").values({ id: projectId, code: `P-L${projectId.slice(-5).toUpperCase()}`, company_id: co.id, title: "Cafe", objective: "Open a cafe" }).execute();
    const rows = [
      ...Array.from({ length: 11 }, (_, i) => ({ seq: i + 1, title: `Job ${i + 1}`, fieldId: "LE", price: "10000", currency: "GBP", by: "market", dependsOn: [], postedJobId: null })),
      { seq: 12, title: "Open a business bank account", fieldId: "GN", price: null, currency: "GBP", by: "you", dependsOn: [], postedJobId: null },
      { seq: 13, title: "Pay the ICO fee", fieldId: "GN", price: null, currency: "GBP", by: "you", dependsOn: [], postedJobId: null, doneAt: "2026-12-14T10:00:00Z" },
    ];
    await db().insertInto("studio_plans").values({ id: uuidv7(), company_id: co.id, person_id: p.id, project_id: projectId, objective: "Open a cafe", state: "draft", path: "manual", rows: JSON.stringify(rows) }).execute();
    const list = (await planCountsOf([projectId], co.id)).get(projectId)!;
    const page = planFigures(await workspaceOf(projectId, actor));
    expect(list).toMatchObject({ toPost: 11, ready: 9, unpriced: 0, yours: 1, yoursDone: 1 }); // rows 10 and 11 are past Free's 9
    expect({ toPost: list.toPost, ready: list.ready, unpriced: list.unpriced, yours: list.yours, yoursDone: list.yoursDone }).toEqual({ toPost: page.toPost, ready: page.ready, unpriced: page.unpriced, yours: page.yours, yoursDone: page.yoursDone });
  });
});

describe("planCountsOf against the project page", () => {
  it("counts the same plans and the same piece per row as the page, so the list and the page agree", async () => {
    // @spec tester 2026-12-12 · a project read "2/8 done" on its page and "1 of 8" in the list: one count of the whole work (design/35)
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id);
    const projectId = uuidv7();
    await db().insertInto("projects").values({ id: projectId, code: `P-D${projectId.slice(-5).toUpperCase()}`, company_id: co.id, title: "Candles", objective: "Sell candles" }).execute();
    const own = uuidv7(), talked = uuidv7();
    const rows = [
      { seq: 1, title: "Market research report", fieldId: "GN", price: null, currency: "GBP", by: "ai", ai: { kind: "text", what: null }, dependsOn: [], postedJobId: null },
      { seq: 2, title: "Shop fit-out", fieldId: "LE", price: "41100", currency: "GBP", by: "market", dependsOn: [], postedJobId: null },
    ];
    await db().insertInto("studio_plans").values({ id: own, company_id: co.id, person_id: p.id, project_id: projectId, objective: "Sell candles", state: "draft", path: "manual", rows: JSON.stringify(rows) }).execute();
    // a plan cut in the project's own conversation, not yet tied to it by project_id: the page shows its bricks, so the list counts them
    await db().insertInto("studio_plans").values({ id: talked, company_id: co.id, person_id: p.id, project_id: null, objective: "Candle fair", state: "draft", rows: JSON.stringify([{ seq: 1, title: "Stall at the fair", fieldId: "LE", price: "9000", currency: "GBP", by: "market", dependsOn: [], postedJobId: null }]) }).execute();
    await db().insertInto("assistant_threads").values({ id: uuidv7(), company_id: co.id, person_id: p.id, project_id: projectId, plan_ids: [talked] }).execute();
    // an old run left running, then the piece made: the page reads it made (the newest run), and so must the list
    await db().insertInto("studio_ai_works").values({ id: uuidv7(), company_id: co.id, person_id: p.id, plan_id: own, seq: 1, kind: "text", title: "Market research report", state: "running", created_at: new Date(Date.now() - 60_000) } as never).execute();
    await db().insertInto("studio_ai_works").values({ id: uuidv7(), company_id: co.id, person_id: p.id, plan_id: own, seq: 1, kind: "text", title: "Market research report", state: "done", finished_at: new Date() } as never).execute();
    const list = (await planCountsOf([projectId], co.id)).get(projectId)!;
    const page = planFigures(await workspaceOf(projectId, actor));
    expect(list.toPost).toBe(2); // the conversation's plan too
    expect({ toPost: list.toPost, capital: list.capital, ai: list.ai, failed: list.failed, unpriced: list.unpriced, ready: list.ready }).toEqual({ toPost: page.toPost, capital: page.capital, ai: page.ai, failed: page.failed, unpriced: page.unpriced, ready: page.ready });
  });
});
