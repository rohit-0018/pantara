// Insights: prices against settled work, the cost of posting with the fee, and who in the network delivered in a field (client call 2026-11-13).
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { takeRate, TAKE_RATE_RULE } from "@/core/money";
import { priceReadings, costReadings, networkReadings, planMoney } from "../insights";
import { postedJobs } from "../queries";
import { planCost } from "../board";
import { makeCompany, makePerson } from "../../../../tests/setup/helpers";
import { FIELDS } from "../../../../db/seed/system/fields";

type P = Parameters<typeof priceReadings>[0];
const plan = (rows: Record<string, unknown>[], priced: Record<number, unknown> = {}, company_id = "00000000-0000-4000-8000-000000000001") =>
  ({ company_id, rows: rows.map((r) => ({ title: "J", dependsOn: [], currency: "GBP", fieldId: "DS", price: null, ...r })), estimate: { priced } }) as unknown as P;

describe("price and cost readings", () => {
  it("sets each price beside settled work, and says too few when the sample is thin", () => {
    const p = plan([{ seq: 1, price: 90000n }, { seq: 2, price: 150000n }, { seq: 3, price: 50000n }, { seq: 4, fieldId: "CP" }],
      { 1: { p50: "100000", n: 6, thin: false }, 2: { p50: "100000", n: 6, thin: false }, 3: { p50: null, n: 2, thin: true } });
    const out = priceReadings(p);
    expect(out.map((x) => x.seq)).toEqual([1, 2, 3]);
    expect(out[0]).toMatchObject({ suggested: "100000", n: 6, pct: -10 });
    expect(out[1]!.pct).toBe(50);
    expect(out[2]).toMatchObject({ suggested: null, n: 2, pct: null });
  });

  it("leaves a piece Pantara AI makes for credits out of the price comparison", () => {
    // @spec tester 2026-12-12 #5: an AI piece counted in "above typical"
    const AI = { kind: "brand identity", what: "Brand guide" };
    const p = plan([{ seq: 1, price: 150000n }, { seq: 2, price: 150000n, by: "ai", ai: AI }], { 1: { p50: "100000", n: 6, thin: false }, 2: { p50: "100000", n: 6, thin: false } });
    expect(priceReadings(p).map((x) => x.seq)).toEqual([1]);
  });

  it("totals what posting now costs with the fee on each job, leaving posted and capital rows out", () => {
    const p = plan([{ seq: 1, price: 100000n }, { seq: 2, price: 2000000n }, { seq: 3 }, { seq: 4, price: 5000n, postedJobId: "x" }, { seq: 5, fieldId: "CP", price: 9000n }]);
    const { cost, unpriced } = costReadings(p);
    const fee = takeRate(100000n) + takeRate(2000000n);
    expect(cost).toEqual([{ currency: "GBP", jobs: "2100000", fee: String(fee), pay: String(2100000n + fee), n: 2 }]);
    expect(unpriced).toBe(1);
  });

  // @spec client chat 2026-12-07 (screenshot): the Studio added every row's price, Pantara AI's too, and had no fee to quote
  it("gives the plan's money with Pantara AI's rows out: every market job, the unposted ones, and the fee on each job", () => {
    const AI = { kind: "brand identity", what: "Brand guide" };
    const p = plan([{ seq: 1, price: 100000n }, { seq: 2, price: 1500000n, postedJobId: "x" }, { seq: 3, price: 37000n, by: "ai", ai: AI },
      { seq: 4, price: 20000n, by: "market", ai: AI }, { seq: 5, fieldId: "CP", price: 900000n }, { seq: 6 }]);
    const m = planMoney(p);
    const fee = takeRate(100000n) + takeRate(1500000n) + takeRate(20000n);
    expect(m.all).toEqual([{ currency: "GBP", jobs: "1620000", fee: String(fee), pay: String(1620000n + fee), n: 3 }]);
    // the fee is charged per job: 15,000 pays 12% of 10,000 and 6% of 5,000, so the sum is never 12% of the plan's total
    expect(takeRate(1500000n)).toBe(150000n);
    expect(m.toPost).toEqual(costReadings(p).cost);
    expect(m.toPost[0]).toMatchObject({ jobs: "120000", n: 2 });
    expect(m).toMatchObject({ unpriced: { all: 1, toPost: 1 }, aiRows: 1 });
  });

  // review of PR #56: a USDC job's escrow takes the plan's share from the worker, so no fee is added on top (money/events.ts ensureHold)
  // review of PR #56: the Studio's money never differs from the board's. Checklist 28: a preview's build is posted to the market beside
  // its piece (postPlan), so it is paid in money everywhere, the board included; only a piece Pantara AI makes outright is credits
  it("counts a row Pantara AI makes as credits, a preview's build as money, and matches the board's total", () => {
    const shop = { kind: "website preview", what: null }, brand = { kind: "brand identity", what: "Brand guide" };
    const p = plan([{ seq: 1, title: "Online shop with checkout", fieldId: "FE", price: 200000n, by: "ai", ai: shop }, { seq: 2, title: "Brand identity", fieldId: "DS", price: 50000n, by: "ai", ai: brand },
      { seq: 3, price: 70000n }, { seq: 4, price: 30000n, by: "market", ai: brand }, { seq: 5, fieldId: "CP", price: 900000n }]);
    const m = planMoney(p);
    expect(m).toMatchObject({ all: [{ jobs: "300000", n: 3 }], aiRows: 1 });
    expect(BigInt(m.all[0]!.jobs)).toBe(planCost(p.rows).cost.GBP);
    expect(m.toPost).toEqual(m.all);
  });

  it("adds no fee on top of a USDC job held in escrow", () => {
    const p = plan([{ seq: 1, price: 500000n, currency: "USDC" }, { seq: 2, price: 100000n }]);
    expect(planMoney(p).all).toEqual([{ currency: "USDC", jobs: "500000", fee: "0", pay: "500000", n: 1 }, { currency: "GBP", jobs: "100000", fee: String(takeRate(100000n)), pay: String(100000n + takeRate(100000n)), n: 1 }]);
    expect(costReadings(p).cost[0]).toMatchObject({ currency: "USDC", fee: "0" });
  });

  // review of PR #56: a posted job repriced in the Studio (jobs_edit, projects_repriceJobs) keeps its old price on the plan row
  it("reads a posted job at its current price, and leaves a withdrawn, expired or handed-back one out", async () => {
    await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
    const p0 = await makePerson(); const co = await makeCompany(p0.id);
    const job = async (price: number, state: string) => { const id = uuidv7(); await db().insertInto("jobs").values({ id, code: `J-PM${id.slice(-6).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: co.id, title: "x", field_id: "DS", price, currency: "GBP", state: state as "open", posted_at: new Date() }).execute(); return id; };
    const [moved, gone, old, back] = await Promise.all([job(120000, "open"), job(80000, "withdrawn"), job(30000, "expired"), job(40000, "handed_back")]);
    // a USDC job paid outside Pantara is invoiced the fee (money/acts/owed.ts); one held in escrow is not (review of PR #56)
    const usdcOut = uuidv7(); await db().insertInto("jobs").values({ id: usdcOut, code: `J-PM${usdcOut.slice(-6).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: co.id, title: "x", field_id: "DS", price: 500000, currency: "USDC", state: "open", posted_at: new Date(), payment_terms: JSON.stringify({ hold: "none", kinds: ["usdc"] }) }).execute();
    const out = plan([{ seq: 1, price: 500000n, currency: "USDC", postedJobId: usdcOut }, { seq: 2, price: 500000n, currency: "USDC" }], {}, co.id);
    expect(planMoney(out, await postedJobs(out)).all).toEqual([{ currency: "USDC", jobs: "1000000", fee: String(takeRate(500000n)), pay: String(1000000n + takeRate(500000n)), n: 2 }]);
    // a job id that is not found, or not a uuid at all, leaves the totals like an ended job and never breaks the read (review of PR #56)
    const p = plan([{ seq: 1, price: 100000n, postedJobId: moved }, { seq: 2, price: 80000n, postedJobId: gone }, { seq: 3, price: 30000n, postedJobId: old }, { seq: 4, price: 50000n }, { seq: 5, price: 40000n, postedJobId: back },
      { seq: 6, price: 10000n, postedJobId: uuidv7() }, { seq: 7, price: 10000n, postedJobId: "x" }], {}, co.id);
    const m = planMoney(p, await postedJobs(p));
    const fee = takeRate(120000n) + takeRate(50000n);
    expect(m.all).toEqual([{ currency: "GBP", jobs: "170000", fee: String(fee), pay: String(170000n + fee), n: 2 }]);
    expect(m.toPost[0]).toMatchObject({ jobs: "50000", n: 1 });
    // another company's job by the same id is never read
    const other = plan([{ seq: 1, price: 100000n, postedJobId: moved }]);
    expect([...(await postedJobs(other)).values()]).toEqual([null]); // not found among its own jobs: ended for its money
  });

  it("states the take rate from the figures the fee is charged with, pence kept", () => {
    expect(TAKE_RATE_RULE).toMatch(/12% of its price up to 10,000 and 6% of the rest, at least 5 and at most 50,000 per job/);
    expect(TAKE_RATE_RULE).toMatch(/pays it on top of the price and the worker keeps the whole price/);
    expect(TAKE_RATE_RULE).toMatch(/A USDC job held in Pantara.s escrow has no fee on top.*a USDC job paid outside Pantara pays the fee/);
    expect(takeRate(1000000n)).toBe(120000n); expect(takeRate(1000n)).toBe(500n); expect(takeRate(10n ** 12n)).toBe(5000000n);
  });
});

describe("network readings", () => {
  beforeAll(async () => {
    await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
  });
  const job = (poster: string, holder: string, field: string, state: string) => { const id = uuidv7(); return db().insertInto("jobs").values({ id, code: `J-IN${id.slice(-6).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, company_id: poster, holder_company_id: holder, title: "x", field_id: field, price: 10000, currency: "GBP", state: state as "confirmed", posted_at: new Date(Date.now() - 9e7), accepted_at: new Date(Date.now() - 8e7), confirmed_at: new Date() }).execute(); };

  it("names a company the member worked with that settled work in the field, and not a stranger", async () => {
    const [a, b, c] = await Promise.all([makePerson(), makePerson(), makePerson()]);
    const me = await makeCompany(a.id), friend = await makeCompany(b.id), stranger = await makeCompany(c.id);
    await job(me.id, friend.id, "PR", "confirmed"); await job(me.id, friend.id, "DS", "confirmed"); await job(stranger.id, friend.id, "DS", "confirmed");
    const p = plan([{ seq: 1, title: "Logo", fieldId: "DS", price: 50000n }, { seq: 2, fieldId: "CP" }], {}, me.id);
    const out = await networkReadings(p, { DS: "Design" });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ seq: 1, companyId: friend.id, n: 2, worked: true, fieldName: "Design" });
    expect(out[0]!.invite).toBe(`/jobs/new?invite=${friend.id}&field=DS&price=500.00&currency=GBP`);
    expect(out.find((x) => x.companyId === stranger.id)).toBeUndefined();
  });
});
