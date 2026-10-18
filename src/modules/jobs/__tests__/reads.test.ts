import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { post } from "../acts/post";
import { market, pulse, workList, type MarketParams } from "../queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const tomorrow = () => new Date(Date.now() + 86400_000);
const body = (over: Record<string, unknown> = {}) => ({ title: "Index the bridge events", description: "Subgraph plus a dashboard.", fieldId: "PR", price: "80000", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });

async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("reads that page and count", () => {
  it("the pulse a stranger reads counts no demonstration job or company", async () => {
    // @spec §Signed out · U4 (P5-1)
    const before = await pulse(null);
    const real = await company(); const demo = await company();
    shows(await post(body(), { actor: real.actor }));
    const flagged = shows(await post(body(), { actor: real.actor }));
    shows(await post(body(), { actor: demo.actor }));
    await db().updateTable("jobs").set({ demo: true }).where("id", "=", flagged.jobId).execute();
    await db().updateTable("companies").set({ demo: true }).where("id", "=", demo.co.id).execute();
    const after = await pulse(null);
    expect(after.open - before.open).toBe(1); // only the real job of the real company
    expect((after.byField.PR ?? 0) - (before.byField.PR ?? 0)).toBe(1);
  });

  it("Older jobs pages by keyset under every sort: no row repeats, none is skipped, and a cursor that is not a job reads nothing", async () => {
    // @spec §The market · U5 (P2-7)
    const { actor } = await company();
    const tag = `keyset${Date.now()}`;
    const prices = ["30000", "10000", "20000", "10000", "50000", "20000", "40000"];
    for (const [i, price] of prices.entries()) shows(await post(body({ price, title: `${tag} ${i}`, deadline: i % 3 === 0 ? null : new Date(Date.now() + (i + 1) * 3600_000), currency: i === 6 ? "USD" : "GBP" }), { actor }));
    for (const sort of ["newest", "oldest", "price_asc", "price_desc", "deadline"] as const) {
      const p: MarketParams = { q: tag, sort, preferCurrency: "USD" };
      const whole = (await market({ ...p, limit: 100 }, null)).rows.map((r) => r.id);
      expect(whole.length).toBe(prices.length);
      const paged: string[] = []; let cursor: string | undefined;
      for (let i = 0; i < 10; i++) {
        const pg = await market({ ...p, limit: 2, cursor }, null);
        paged.push(...pg.rows.map((r) => r.id));
        if (!pg.nextCursor) break;
        cursor = pg.nextCursor;
      }
      expect(paged, sort).toEqual(whole);
    }
    expect((await market({ q: tag, cursor: crypto.randomUUID() }, null)).rows).toEqual([]);
    expect((await market({ q: tag, cursor: "not-a-uuid" }, null)).rows.length).toBe(prices.length); // a malformed cursor is no cursor, not a fault
  });

  it("the work list pages instead of dropping rows past the cap, and says when more follow", async () => {
    // @spec §The work list · 1, U4 (P2-15)
    const { co, actor } = await company();
    for (let i = 0; i < 5; i++) shows(await post(body({ title: `Work ${i}` }), { actor }));
    const all = (await workList(co.id)).rows.map((r) => r.id);
    expect(all.length).toBe(5);
    const p1 = await workList(co.id, {}, { limit: 2 });
    const p2 = await workList(co.id, {}, { limit: 2, offset: 2 });
    const p3 = await workList(co.id, {}, { limit: 2, offset: 4 });
    expect([p1.more, p2.more, p3.more]).toEqual([true, true, false]);
    expect([...p1.rows, ...p2.rows, ...p3.rows].map((r) => r.id)).toEqual(all);
  });
});
