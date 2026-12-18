// @spec Checklist 28 — every plan shows the real money: the full cost to start (rent, deposit, stock, the cash to survive until it breaks
// even, and fees), the profit on each item and the date it pays for itself, the same on the plan page and the project page.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("@/app/_actions/studio", () => ({ setEconomicsAction: async () => ({ ok: true, says: "" }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }) }));
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { startUp, paybackDate, figureOf, cutEconomics, economicsOf, type Economics } from "../startup";
import { setEconomics } from "../acts/startup";
import { planById } from "../queries";
import { boardOf } from "../board";
import { startUpOf } from "@/core/engine/claude";
import { planFigures } from "@/modules/projects/plan-figures";
import { StartMoney } from "../ui/StartMoney";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const paid = [{ currency: "GBP", jobs: "900000", fee: "100000", pay: "1000000", n: 1 }];
const fig = (value: string, by: "founder" | "source" | "assumed" = "founder", source: string | null = null) => ({ value, by, source });
const cafe: Economics = { currency: "GBP", item: "cup of coffee", figures: {
  price: fig("350"), unitCost: fig("100"), firstSales: fig("1000", "assumed"), settledSales: fig("3000", "assumed"), rampMonths: fig("3", "assumed"),
  rent: fig("300000", "source", "https://example.com/rents"), otherMonthly: fig("200000", "assumed"), deposit: fig("600000", "source", "https://example.com/rents"), stock: fig("200000", "assumed") } };

describe("the start-up money (Checklist 28)", () => {
  it("adds the jobs with fee, the deposit, the stock and the cash until it breaks even, and finds the month it pays for itself", () => {
    const s = startUp(paid, cafe, "GBP");
    // month 1 sells 1,000 (loses £2,500), month 2 2,000 (even), then 3,000 a month (£2,500 profit after £5,000 rent and costs)
    expect(s).toMatchObject({ work: "1000000", deposit: "600000", stock: "200000", runway: "250000", runwayMonths: 1, total: "2050000", margin: "250", marginPct: 71.42, settledProfit: "250000", paybackMonth: 11, never: null, missing: [] });
    const at = paybackDate(s, 4, new Date("2027-01-01T00:00:00Z"))!;
    expect(at.toISOString().slice(0, 7)).toBe("2027-12"); // four weeks to open, then eleven months
  });

  it("says it never pays back when the running costs are not covered, and asks for what is missing rather than taking it as nothing", () => {
    const thin = startUp(paid, { ...cafe, figures: { ...cafe.figures, settledSales: fig("1000") } }, "GBP");
    expect(thin.paybackMonth).toBeNull();
    expect(thin.never).toMatch(/running costs are not covered/);
    expect(thin.total).toBe("1800000");
    const none = startUp(paid, null, "GBP");
    expect(none).toMatchObject({ total: "1000000", margin: null, paybackMonth: null, never: null });
    expect(none.missing).toEqual(expect.arrayContaining(["price of one item", "rent a month", "rent deposit", "first stock"]));
  });

  it("reads typed figures and the cut's figures, a url making a figure a source's and none an assumption", () => {
    expect(figureOf("rent", "£2,500")).toBe("250000");
    expect(figureOf("price", "3.5")).toBe("350");
    expect(figureOf("settledSales", "1,200")).toBe("1200");
    expect(figureOf("rampMonths", "40")).toBeNull();
    expect(figureOf("rent", "a lot")).toBeNull();
    const cut = startUpOf({ item: "grooming session", figures: [{ key: "price", value: "45", source: "" }, { key: "rent", value: "£900", source: "https://example.com/leeds" }, { key: "price", value: "50", source: "" }, { key: "made-up", value: "1", source: "" }] });
    expect(cut).toEqual({ item: "grooming session", figures: [{ key: "price", value: "45", source: null }, { key: "rent", value: "900", source: "https://example.com/leeds" }] });
    expect(cutEconomics(cut, "GBP")).toEqual({ currency: "GBP", item: "grooming session", figures: { price: { value: "4500", by: "assumed", source: null }, rent: { value: "90000", by: "source", source: "https://example.com/leeds" } } });
    expect(startUpOf({ item: "", figures: [] })).toBeUndefined();
    expect(economicsOf({ nonsense: true })).toBeNull();
  });

  it("keeps the founder's figures on their plan, marks them theirs, and the board reads them", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner");
    const id = uuidv7();
    await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "Open a cafe in Leeds", state: "draft", economics: JSON.stringify(cafe),
      rows: JSON.stringify([{ seq: 1, title: "Shop fit-out", fieldId: "DS", typeCode: null, price: "900000", currency: "GBP", criteria: ["Done"], scope: "Fit-out", phase: "build", dependsOn: [], postedJobId: null }]) }).execute();
    expect(await setEconomics({ planId: id, set: { rent: "a lot" } }, { actor })).toMatchObject({ ok: false, code: "not-a-figure" });
    const out = await setEconomics({ planId: id, set: { rent: "2,000", settledSales: "3500" }, clear: ["stock"] }, { actor });
    expect(out).toMatchObject({ ok: true, says: expect.stringContaining("rent a month £2,000") });
    const kept = economicsOf((await db().selectFrom("studio_plans").select("economics").where("id", "=", id).executeTakeFirstOrThrow()).economics)!;
    expect(kept.figures.rent).toEqual({ value: "200000", by: "founder", source: null });
    expect(kept.figures.deposit).toMatchObject({ by: "source" }); // what was not changed keeps its mark
    expect(kept.figures.stock).toBeUndefined();
    const other = await makePerson(); const theirs = await makeCompany(other.id);
    expect(await setEconomics({ planId: id, set: { rent: "1" } }, { actor: await actorFor(other.id, theirs.id, "owner") })).toMatchObject({ ok: false, code: "not-found" });
    const board = boardOf((await planById(id, co.id))!, {}, {});
    expect(board.start).toMatchObject({ work: board.money!.all[0]!.pay, deposit: "600000", stock: "0" });
    expect(board.start!.figures.rent).toMatchObject({ value: "200000", by: "founder" });
  });

  // @spec QA 16 Dec 2 · jobs in euros and a budget in pounds: the first Keep keeps the jobs in the cost to start
  it("keeps the jobs in the cost to start when the budget is in another currency", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner");
    const id = uuidv7();
    await db().insertInto("studio_plans").values({ id, company_id: co.id, person_id: p.id, objective: "Open a cafe in Lisbon", state: "draft", budget_minor: "2000000", budget_currency: "GBP",
      rows: JSON.stringify([{ seq: 1, title: "Money raised", fieldId: "CP", typeCode: null, price: null, currency: "GBP", criteria: ["Done"], scope: null, phase: "ground", dependsOn: [], postedJobId: null }, // an unpriced first row in another currency does not set it
        { seq: 2, title: "Shop fit-out", fieldId: "DS", typeCode: null, price: "900000", currency: "EUR", criteria: ["Done"], scope: "Fit-out", phase: "build", dependsOn: [], postedJobId: null }]) } as never).execute();
    expect(await setEconomics({ planId: id, set: { rent: "1,000" } }, { actor })).toMatchObject({ ok: true });
    const board = boardOf((await planById(id, co.id))!, {}, {});
    expect(board.start).toMatchObject({ currency: "EUR", work: board.money!.all[0]!.pay });
    expect(BigInt(board.start!.work)).toBeGreaterThan(0n);
  });
  it("gives the project the plan's own figures on the project's whole money, and draws whose each figure is", () => {
    const start = startUp(paid, cafe, "GBP");
    const ws = [{ planId: "p1", at: "", done: [], market: [], bricks: [], money: { all: paid, toPost: paid, unpriced: { all: 0, toPost: 0 }, aiRows: 0 }, start, weeks: 4 }];
    const f = planFigures(ws as never);
    expect(f).toMatchObject({ startPlan: "p1", weeks: 4, start: { total: start.total, paybackMonth: start.paybackMonth } });
    const loose = planFigures(ws as never, [{ id: "j", price: 50000n, currency: "GBP", state: "open" }]);
    expect(BigInt(loose.start!.work)).toBe(BigInt(loose.money[0]!.pay)); // a job posted outside the plan is in the project's cost to start too
    const html = renderToStaticMarkup(<StartMoney s={start} planId="p1" paysBack={new Date("2027-12-01T00:00:00Z")} canEdit />);
    expect(html).toContain("Cost to start");
    expect(html).toContain("£20,500");
    expect(html).toContain("Cash for the first month, until it breaks even");
    expect(html).toContain("Pays for itself in month 11</b> after opening, about December 2027");
    expect(html).toContain("Each cup of coffee sells at £3.50 and costs £1 to make: <b>£2.50 profit");
    expect(html).toContain('href="https://example.com/rents"');
    expect(html).toContain("assumed: change it if it is not right");
    expect(html).toContain("Change the figures");
    expect(renderToStaticMarkup(<StartMoney s={start} planId="p1" paysBack={null} canEdit={false} />)).not.toContain("Change the figures");
  });
});
