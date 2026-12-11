// @spec QA 2026-12-10 #3 review · the list card's "ready" is Run's rule: priced and waiting on no piece Pantara AI has still to make
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { planCountsOf } from "../project-queries";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";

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
});
