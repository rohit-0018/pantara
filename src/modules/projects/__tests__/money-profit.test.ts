// Money & profit (Checklist 42, 66): the one model, pure; then the estimates and plan-result acts and the owner-only read on a real database.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { post } from "@/modules/jobs/acts/post";
import { create } from "../acts/project";
import { setEstimates, setPlanResult } from "../acts/money-profit";
import { moneyProfitOf } from "../money-profit-queries";
import { moneyProfit, estimatesOf, CONNECT_ACCOUNTS, type MoneyProfitIn, type EstimatesRow } from "../money-profit";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

const now = new Date("2026-12-15T12:00:00Z");
const form: EstimatesRow = { currency: "GBP", item: "cup of coffee", priceMinor: 450n, unitCostMinor: 120n, fixedMonthlyMinor: 300000n, salesPerMonth: 2000, cashMinor: 1_000_000n, feeBp: 290 };
const base: MoneyProfitIn = {
  now, startedAt: new Date("2026-10-10T09:00:00Z"), weeksToOpen: 0, fallbackCurrency: "GBP", form, econ: null,
  work: [{ currency: "GBP", jobs: "100000", fee: "12000", pay: "112000", n: 1 }],
  raises: [], plans: [{ id: "pl1", title: "Marketing", result: { count: 40, unit: "bookings" } }, { id: "pl2", title: "Website", result: null }],
  spent: [{ at: new Date("2026-11-20T10:00:00Z"), amount: 30000n, currency: "GBP", planId: "pl1" }, { at: new Date("2026-12-02T10:00:00Z"), amount: 11200n, currency: "GBP", planId: null }, { at: new Date("2026-12-03T10:00:00Z"), amount: 999n, currency: "EUR", planId: null }],
};

describe("the Money & profit model", () => {
  it("each month shows the plan from the estimates beside the costs that happened; actual sales wait on accounts, never a number", () => {
    // @spec Checklist 42.2, 42.6 · the plan next to what happened; every number says where it came from
    const r = moneyProfit(base);
    expect(r.months.map((m) => m.month)).toEqual(["2026-10", "2026-11", "2026-12", "2027-01", "2027-02"]);
    const dec = r.months[2]!;
    expect(dec.plan.sales).toMatchObject({ value: 900000n, source: "estimate" });
    expect(dec.plan.costs.value).toBe(2000n * 133n + 300000n);
    expect(dec.actual.costs).toMatchObject({ value: 11200n, source: "records", n: 1 });
    expect(dec.actual.sales).toMatchObject({ value: null, source: "accounts", thin: true });
    expect(dec.actual.profit.value).toBeNull();
    expect(r.months[1]!.actual.costs.value).toBe(30000n); expect(r.months[0]!.actual.costs.value).toBe(0n);
    expect(r.months[3]!.ahead).toBe(true); expect(r.months[3]!.actual.costs.value).toBeNull();
    expect(r.accounts).toEqual({ connected: false, says: CONNECT_ACCOUNTS });
    expect(r.otherCurrency).toBe(1);
  });
  it("the cost to start, payback after fees and profit per item come from the one model; no capital brick is not raising", () => {
    // @spec Checklist 42.1, 42.3, 42.4 · cost to start; when it pays for itself; price, cost and profit per item after fees
    const r = moneyProfit(base);
    expect(r.start.total).toMatchObject({ value: 112000n, source: "estimate" });
    expect(r.start.work).toMatchObject({ value: 112000n, source: "records" });
    expect(r.payback.month).toBe(1); // 2000 × (450 − 120 − 13) − 3000.00 = 3340.00 a month earns back 1120.00 in month 1
    expect(r.payback.date?.toISOString().slice(0, 10)).toBe("2026-11-10");
    expect(r.perItem).toMatchObject({ fee: { value: 13n }, profit: { value: 317n, source: "estimate" }, pct: 70.44, feePct: 2.9 });
    expect(r.cash).toMatchObject({ weeks: null, says: expect.stringContaining("not running down") });
    expect(r.raise).toEqual({ raising: false });
  });
  it("weeks of cash left read the cash the owner entered against this month's estimated burn", () => {
    // @spec Checklist 42.3, 66 · weeks of cash left = cash ÷ weekly net burn
    const r = moneyProfit({ ...base, form: { ...form, salesPerMonth: 1000, fixedMonthlyMinor: 500000n } });
    expect(r.cash).toMatchObject({ weeks: 23, weeklyBurn: { value: 42231n, source: "estimate" }, cash: { value: 1_000_000n } });
    expect(r.payback.month).toBeNull(); expect(r.payback.never).toBeTruthy();
    expect(moneyProfit({ ...base, form: { ...form, cashMinor: null } }).cash.weeklyBurn.value).toBeNull();
  });
  it("each plan says what it spent and what it brought in, and the cost of each", () => {
    // @spec Checklist 42.5 · "Marketing £300 → 40 bookings, £7.50 each"
    const r = moneyProfit(base);
    expect(r.plans[0]).toMatchObject({ says: "Marketing: £300 → 40 bookings, £7.50 each", each: { value: 750n }, spent: { source: "records" } });
    expect(r.plans[1]).toMatchObject({ says: "Website: £0, nothing recorded yet as brought in", each: null });
  });
  it("raised against needed counts closed capital bricks; the target is every live one", () => {
    // @spec Checklist 42.1 · how much has been raised against how much is needed
    const raises = [{ code: "CP-1", title: "Seed", state: "open", price: 5_000_000n, currency: "GBP" }, { code: "CP-2", title: "Friends", state: "paid", price: 2_000_000n, currency: "GBP" }, { code: "CP-3", title: "Old", state: "withdrawn", price: 9n, currency: "GBP" }];
    expect(moneyProfit({ ...base, raises }).raise).toMatchObject({ raising: true, target: { value: 7_000_000n, n: 2 }, raised: { value: 2_000_000n, n: 1 }, needed: { value: 112000n } });
  });
  it("the form wins over the plan's start-up figures; what it leaves blank is read from the plan, in its currency only", () => {
    // @spec Checklist 66 · the Studio's figures are reused; all marked as estimates
    const econ = { currency: "GBP", item: "haircut", figures: { price: { value: "3000", by: "founder" as const }, unitCost: { value: "500", by: "assumed" as const }, settledSales: { value: "200", by: "assumed" as const }, firstSales: { value: "50", by: "assumed" as const }, rampMonths: { value: "4", by: "assumed" as const }, rent: { value: "100000", by: "founder" as const } } };
    const e = estimatesOf({ ...form, item: null, unitCostMinor: null, salesPerMonth: null, fixedMonthlyMinor: null }, econ, "GBP");
    expect(e).toMatchObject({ item: "haircut", priceMinor: 450n, unitCostMinor: 500n, salesPerMonth: 200, firstSales: 50, rampMonths: 4, fixedMonthlyMinor: 100000n });
    expect([...e.fromPlan].sort()).toEqual(["fixedMonthlyMinor", "salesPerMonth", "unitCostMinor"]);
    expect(estimatesOf({ ...form, currency: "EUR", priceMinor: null }, econ, "GBP").priceMinor).toBeNull();
    expect(estimatesOf(null, null, "USD")).toMatchObject({ currency: "USD", priceMinor: null, fromPlan: [] });
  });
});

const tomorrow = () => new Date(Date.now() + 86400_000);
async function company() {
  const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}
type Me = Awaited<ReturnType<typeof company>>;
const job = async (me: Me, title: string) =>
  shows(await post({ title, description: "", fieldId: "PR", price: "100", currency: "GBP", deadline: tomorrow(), criteria: [{ text: "Done" }], paymentTerms: { kinds: ["fiat"], hold: "on_accept" } } as never, { actor: me.actor })) as { jobId: string; code: string };

beforeAll(async () => {
  await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
});

describe("projects.setEstimates, projects.setPlanResult and the Money & profit read", () => {
  it("keeps the owner's estimates and a plan's result; the read works them out with the money paid out on the plan's jobs", async () => {
    // @spec Checklist 42.5, 66 · the estimates form; what a plan spent and brought in
    const me = await company();
    const a = await job(me, "Flyers");
    const p = shows(await create({ title: "Cafe in Leeds", jobIds: [a.jobId] }, { actor: me.actor })) as { id: string; code: string };
    const planId = uuidv7();
    await db().insertInto("studio_plans").values({ id: planId, company_id: me.co.id, person_id: me.p.id, objective: "Marketing", project_id: p.id, rows: JSON.stringify([{ seq: 1, title: "Flyers", postedJobId: a.jobId }]) }).execute();
    await db().insertInto("holds").values({ id: uuidv7(), job_id: a.jobId, amount: "30000", currency: "GBP", payer_company_id: me.co.id, rail: "manual", state: "released", released_at: new Date() }).execute();

    expect((await setEstimates({ projectId: p.id, currency: "GBP", item: "cup of coffee", priceMinor: "450", unitCostMinor: "120", fixedMonthlyMinor: "300000", salesPerMonth: 2000, cashMinor: "1000000", feeBp: 290 }, { actor: me.actor })).ok).toBe(true);
    expect((await setPlanResult({ projectId: p.id, planId, count: 40, unit: "bookings" }, { actor: me.actor })).ok).toBe(true);
    expect((await setPlanResult({ projectId: p.id, planId, count: 40, unit: "bookings" }, { actor: me.actor })).ok).toBe(true); // a second save changes the same row
    expect(await db().selectFrom("events").select("name").where("subject_id", "=", p.id).where("name", "in", ["estimates.set", "plan_result.set"]).execute()).toHaveLength(3);

    const r = (await moneyProfitOf(me.actor, p.id, { work: [{ currency: "GBP", jobs: "10000", fee: "1200", pay: "11200", n: 1 }], weeks: 0 }))!; // the page hands in its one total (planFigures)
    expect(r.estimates).toMatchObject({ priceMinor: 450n, cashMinor: 1_000_000n, feeBp: 290, item: "cup of coffee" });
    expect(r.plans).toEqual([expect.objectContaining({ title: "Marketing", says: "Marketing: £300 → 40 bookings, £7.50 each" })]);
    expect(r.months.at(-3)!.actual.costs).toMatchObject({ value: 30000n, source: "records" });
    expect(r.perItem?.profit.value).toBe(317n);
    expect(r.raise).toEqual({ raising: false });
  });

  it("counts money that left the buyer in a split hold, net of what came back (QA 18 Dec E-MON2)", async () => {
    // @spec Checklist 42.5 · what was spent
    const me = await company();
    const a = await job(me, "Flyers");
    const p = shows(await create({ title: "Cafe in Leeds", jobIds: [a.jobId] }, { actor: me.actor })) as { id: string; code: string };
    await db().updateTable("jobs").set({ state: "withdrawn" }).where("id", "=", a.jobId).execute();
    await db().insertInto("holds").values({ id: uuidv7(), job_id: a.jobId, amount: "11200", fee_held_minor: "1200", payee_minor: "5000", fee_minor: "1000", currency: "GBP", payer_company_id: me.co.id, rail: "manual", state: "split", released_at: new Date() }).execute();
    const r = (await moneyProfitOf(me.actor, p.id, { work: [], weeks: 0 }))!;
    expect(r.months.at(-3)!.actual.costs).toMatchObject({ value: 6000n, source: "records" });
  });

  it("refuses a plan from another project, a figure that is not one, and anyone outside the project's company or a viewer", async () => {
    // @spec Checklist 42, 66 · an owner or a manager of the project's company
    const me = await company(), other = await company();
    const p = shows(await create({ title: "Bakery" }, { actor: me.actor })) as { id: string };
    const elsewhere = uuidv7();
    await db().insertInto("studio_plans").values({ id: elsewhere, company_id: me.co.id, person_id: me.p.id, objective: "Not here" }).execute();
    expect(await setPlanResult({ projectId: p.id, planId: elsewhere, count: 3, unit: "orders" }, { actor: me.actor })).toMatchObject({ ok: false, code: "not-found" });
    expect((await setEstimates({ projectId: p.id, currency: "GBP", priceMinor: "x" }, { actor: me.actor })).ok).toBe(false);
    expect((await setEstimates({ projectId: p.id, currency: "GBP", feeBp: -1 }, { actor: me.actor })).ok).toBe(false);
    expect(await setEstimates({ projectId: p.id, currency: "GBP", salesPerMonth: 1_000_000_000 }, { actor: me.actor })).toMatchObject({ ok: false, code: "input", field: "salesPerMonth" }); // a refusal, not a numeric overflow (QA 18 Dec H1)
    expect((await setEstimates({ projectId: p.id, currency: "GBP", priceMinor: "450" }, { actor: other.actor })).ok).toBe(false);
    const member = await makePerson();
    await db().insertInto("memberships").values({ id: uuidv7(), person_id: member.id, company_id: me.co.id, role: "viewer" }).execute();
    expect((await setEstimates({ projectId: p.id, currency: "GBP", priceMinor: "450" }, { actor: await actorFor(member.id, me.co.id, "viewer") })).ok).toBe(false);
    expect(await db().selectFrom("project_estimates").select("project_id").where("project_id", "=", p.id).execute()).toHaveLength(0);
  });

  it("is read by the project's own company only: an outsider and a person with no company read nothing", async () => {
    // @spec Checklist 42 · visibility in SQL: the owner company only
    const me = await company(), other = await company();
    const p = shows(await create({ title: "Bike repair" }, { actor: me.actor })) as { id: string };
    const r = await moneyProfitOf(me.actor, p.id); // no total handed in: read from the project's plans, none here
    expect(r).toMatchObject({ projectId: p.id, raise: { raising: false }, perItem: null, plans: [] });
    expect(r!.start.missing).toContain("price of one item");
    expect(await moneyProfitOf(other.actor, p.id)).toBeNull();
    expect(await moneyProfitOf(await actorFor(other.p.id), p.id)).toBeNull();
    expect(await moneyProfitOf(null, p.id)).toBeNull();
  });
});
