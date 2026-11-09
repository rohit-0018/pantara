import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { creditUse } from "../queries";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const row = (companyId: string, delta: number, reason: string, at = new Date()) => ({ id: uuidv7(), company_id: companyId, delta, balance_after: 0, reason, at });

describe("credit use", () => {
  it("this month's spends less their refunds, by kind, biggest first; last month's and other companies' rows are not counted", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); await actorFor(p.id, co.id, "owner");
    const q = await makePerson(); const other = await makeCompany(q.id);
    const month = new Date().toISOString().slice(0, 7);
    const lastMonth = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 0, 12));
    await db().insertInto("credit_ledger").values([
      row(co.id, 360, `grant:${month}`),
      row(co.id, -1, "spend:answer"), row(co.id, -1, "spend:answer"), row(co.id, 1, "refund:answer"), // one answer kept, one refunded
      row(co.id, -4, "spend:decompose"), row(co.id, -4, "spend:decompose"),
      row(co.id, -12, "spend:visibility", lastMonth),
      row(other.id, -4, "spend:decompose"),
    ]).execute();
    const u = await creditUse(co.id);
    expect(u.kinds).toEqual([{ kind: "decompose", label: "Cuts", n: 8, }, { kind: "answer", label: "Questions", n: 1 }]);
    expect(u.used).toBe(9);
    expect(u.monthly).toBe(0); // Free gives nothing a month; its 50 come once (Plans p1)
    expect(u.once).toBe(50);
    expect(u.prices.find((x) => x.kind === "visibility")?.credits).toBe(12);
  });

  it("a company that spent nothing has no kinds and Free's once-in-a-life credits left", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id);
    const u = await creditUse(co.id);
    expect(u).toMatchObject({ kinds: [], used: 0, left: 50, monthly: 0, once: 50 });
  });
});
