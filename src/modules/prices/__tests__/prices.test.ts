import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { typicalPrice, typicalPrices, stats, viewsOf } from "../queries";
import { typicalPrices as postingPrices } from "@/modules/jobs/queries";
import { quantile } from "@/core/stats";
import { sql } from "kysely";
import { consensusDoor, priceBoard } from "../consensus-queries";
import { saveView, deleteView } from "../acts/views";
import { spOfView, statsOfView } from "../view-params";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

describe("typical price", () => {
  it("is the median of settled work in the field and names its sample; under three it says it is thin; one middle over one year on every page, a tie rounded as Postgres does (QA row 38)", async () => {
    // @spec §The Studio · 3, U3; design/08
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const a = await makeCompany(p.id); const b = await makeCompany(p.id);
    const settled = async (price: number, state: "confirmed" | "paid" | "open", demo = false, decided = false) => {
      const id = uuidv7();
      const now = Date.now();
      const code = `J-PR${id.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`;
      await db().insertInto("jobs").values({ id, code, company_id: a.id, holder_company_id: state === "open" ? null : b.id, title: "x", field_id: "PR", price, currency: "GBP", state, posted_at: new Date(now - 30 * 86400_000), accepted_at: new Date(now - 21 * 86400_000), confirmed_at: state === "open" ? null : new Date(now - 7 * 86400_000), demo, decided_by_operator: decided }).execute();
      return code;
    };
    expect(await typicalPrice("PR")).toMatchObject({ n: 0, thin: true, p50: null });
    await settled(10000, "confirmed"); await settled(30000, "paid");
    expect(await typicalPrice("PR")).toMatchObject({ n: 2, thin: true, p50: null });
    await settled(20000, "confirmed"); await settled(99999, "open"); await settled(500, "paid", true);
    const t = await typicalPrice("PR");
    expect(t).toMatchObject({ n: 3, thin: false, p50: 20000n, p25: 15000n, p75: 25000n, currency: "GBP" });
    expect(t.sample.length).toBe(3);
    expect(t.weeks).toBe(2);
    expect((await typicalPrice("PR", null, "EUR")).n).toBe(0);
    // a split an operator decided is not a price both sides settled at (verify-CD MUST-2; 0024)
    const decided = await settled(600, "paid", false, true);
    const after = await typicalPrice("PR");
    expect(after).toMatchObject({ n: 3, p50: 20000n, p25: 15000n });
    expect(after.sample).not.toContain(decided);
    await settled(40000, "paid");
    await db().insertInto("jobs").values({ id: uuidv7(), code: "J-PROLD01", company_id: a.id, holder_company_id: b.id, title: "x", field_id: "PR", price: 900000, currency: "GBP", state: "paid", posted_at: new Date(Date.now() - 430 * 86400_000), accepted_at: new Date(Date.now() - 420 * 86400_000), confirmed_at: new Date(Date.now() - 400 * 86400_000) }).execute();
    const even = { n: 4, p25: 17500n, p50: 25000n, p75: 32500n };
    expect(await typicalPrice("PR")).toMatchObject(even);
    expect((await stats({ field: "PR" }))[0]).toMatchObject(even);
    expect((await typicalPrices()).get("PR:GBP")).toMatchObject(even);
    expect((await postingPrices()).find((r) => r.fieldId === "PR" && r.typeCode === null && r.currency === "GBP")).toMatchObject({ n: 4, p25: "17500", p50: "25000", p75: "32500" });
    const pg = await sql<{ a: string; b: string }>`select percentile_cont(0.5) within group (order by x)::bigint::text as a, (select percentile_cont(0.5) within group (order by y)::bigint::text from (values (1), (2)) w(y)) as b from (values (2), (3)) v(x)`.execute(db());
    expect([quantile([2n, 3n], 0.5), quantile([1n, 2n], 0.5)]).toEqual([BigInt(pg.rows[0]!.a), BigInt(pg.rows[0]!.b)]);
    expect(quantile([], 0.5)).toBe(0n);
  });
});

describe("one sample for every typical price (QA row 38)", () => {
  it("over 200 settled jobs in a year, the job page, the market, Post a job and /prices read the same p50, for a field and a job type", async () => {
    await db().insertInto("fields").values({ id: "QX", name: "Quantile Works", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 9 }).onConflict((oc) => oc.doNothing()).execute();
    await db().insertInto("job_types").values({ code: "QX-A", field_id: "QX", name: "Audit" }).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const a = await makeCompany(p.id); const b = await makeCompany(p.id);
    const now = Date.now();
    const rows = Array.from({ length: 205 }, (_, i) => {
      const id = uuidv7(); const old = i >= 200;
      return { id, code: `J-QX${String(i).padStart(5, "0")}`, company_id: a.id, holder_company_id: b.id, title: "x", field_id: "QX", job_type_code: "QX-A", price: old ? 999999 : 1000 + i, currency: "GBP", state: "paid" as const,
        posted_at: new Date(now - 300 * 86400_000), accepted_at: new Date(now - 290 * 86400_000), confirmed_at: new Date(now - (old ? 200 : 1) * 86400_000 - i * 60_000) };
    });
    await db().insertInto("jobs").values(rows).execute();
    const all = { n: 205, p50: 1102n };
    expect(await typicalPrice("QX")).toMatchObject(all);
    expect(await typicalPrice("QX", "QX-A")).toMatchObject(all);
    expect((await typicalPrices()).get("QX:GBP")).toMatchObject(all);
    expect((await stats({ field: "QX" }))[0]).toMatchObject(all);
    const posting = (await postingPrices()).filter((r) => r.fieldId === "QX" && r.currency === "GBP");
    expect(posting.map((r) => [r.typeCode, r.n, r.p50]).sort()).toEqual([["QX-A", 205, "1102"], [null, 205, "1102"]].sort());
  });
});

describe("the Prices view", () => {
  it("a saved view reopens with its size; field, period and size narrow the board and the door's open count (P4-4, P4-5)", async () => {
    // @spec §Prices · 460, 464, 472
    await db().insertInto("fields").values([{ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }, { id: "FE", name: "Front End", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 3 }]).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const a = await makeCompany(p.id); const b = await makeCompany(p.id);
    const job = async (field: string, price: number, state: "confirmed" | "open", daysAgo = 3) => {
      const id = uuidv7(); const at = new Date(Date.now() - daysAgo * 86400_000);
      await db().insertInto("jobs").values({ id, code: `J-${field}${id.slice(-5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: a.id, holder_company_id: state === "open" ? null : b.id, title: "x", field_id: field, price, currency: "GBP", state, posted_at: at, accepted_at: state === "open" ? null : at, confirmed_at: state === "open" ? null : at }).execute();
    };
    const base = { board: await priceBoard({ field: "FE" }), door: await consensusDoor({ field: "FE", sizeMin: 100000n }) };
    await job("FE", 50000, "confirmed"); await job("FE", 200000, "confirmed"); await job("FE", 200000, "confirmed", 200); await job("PR", 200000, "confirmed");
    await job("FE", 150000, "open"); await job("FE", 5000, "open"); await job("PR", 150000, "open");
    const n = (b: Awaited<ReturnType<typeof priceBoard>>) => b.grand.n;
    expect(n(await priceBoard({ field: "FE" })) - n(base.board)).toBe(3);
    expect((await priceBoard({ field: "FE" })).rows.map((r) => r.id)).toEqual(["FE"]);
    expect(n(await priceBoard({ field: "FE", sizeMin: 100000n })) - n(base.board)).toBe(2);
    const month = await priceBoard({ field: "FE", sizeMin: 100000n, days: 30 });
    expect(month.months.length).toBeLessThanOrEqual(2); // thirty days span at most two calendar months
    expect(month.grand.n).toBeLessThanOrEqual(n(base.board) + 1); // the one 200 days old falls outside
    expect((await consensusDoor({ field: "FE", sizeMin: 100000n })).open - base.door.open).toBe(1);
    // a view keeps its size: stored as sizeMin/sizeMax in minor units, reopened as min/max in major units
    const actor = await actorFor(p.id, a.id, "owner");
    shows(await saveView({ name: "Big front end", params: { field: "FE", days: "90", sizeMin: "100000", sizeMax: "250050" } }, { actor }));
    const v = (await viewsOf(a.id)).find((x) => x.name === "Big front end")!;
    expect(spOfView(v.params)).toEqual({ field: "FE", days: "90", min: "1000", max: "2500.50" });
    expect(statsOfView(v.params)).toMatchObject({ field: "FE", days: 90, sizeMin: 100000n, sizeMax: 250050n });
  });
});

describe("prices.deleteView (26 Q-24)", () => {
  it("removes the company's own view, says when it was already gone, leaves another company's alone, and refuses a viewer", async () => {
    // GUIDELINES §66: what it writes and each refusal
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const q = await makePerson(); const other = await actorFor(q.id, (await makeCompany(q.id)).id, "owner");
    const { viewId } = shows(await saveView({ name: "Front end", params: { field: "FE", days: "90" } }, { actor })) as { viewId: string };
    expect(await deleteView({ viewId }, { actor: await actorFor(p.id, co.id, "viewer") })).toMatchObject({ ok: false, code: "not-allowed" });
    expect(await deleteView({ viewId }, { actor: other })).toMatchObject({ ok: true, says: "That view was already gone." });
    expect(await viewsOf(co.id)).toHaveLength(1);
    expect(await deleteView({ viewId }, { actor })).toMatchObject({ ok: true, says: "View removed." });
    expect(await viewsOf(co.id)).toHaveLength(0);
    expect(await deleteView({ viewId }, { actor })).toMatchObject({ ok: true, says: "That view was already gone." });
  });
});

