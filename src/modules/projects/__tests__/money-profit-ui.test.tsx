// @spec Checklist 42.6 · every number says where it came from; actual sales wait on Xero or QuickBooks, never an invented number
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/projects", () => ({ setEstimatesAction: async () => ({ ok: true }), setPlanResultAction: async () => ({ ok: true }) }));

import { MoneyProfit, moneyLine } from "../ui/MoneyProfit";
import { moneyProfit } from "../money-profit";

const read = {
  projectId: "00000000-0000-7000-8000-000000000001", code: "PRJ-1",
  ...moneyProfit({
    now: new Date("2026-12-15T12:00:00Z"), startedAt: new Date("2026-10-10T09:00:00Z"), weeksToOpen: 0, fallbackCurrency: "GBP", econ: null,
    form: { currency: "GBP", item: "cup of coffee", priceMinor: 450n, unitCostMinor: 120n, fixedMonthlyMinor: 300000n, salesPerMonth: 2000, cashMinor: 1_000_000n, feeBp: 290 },
    work: [{ currency: "GBP", jobs: "100000", fee: "12000", pay: "112000", n: 1 }], raises: [],
    plans: [{ id: "pl1", title: "Marketing", result: { count: 40, unit: "bookings" } }],
    spent: [{ at: new Date("2026-11-20T10:00:00Z"), amount: 30000n, currency: "GBP", planId: "pl1" }],
  }),
};

describe("the Money & profit section", () => {
  it("shows the cost to start, payback, cash, profit per item, the months and each plan, each with its source", () => {
    const html = renderToStaticMarkup(<MoneyProfit read={read} gate={{ ok: true }} />);
    for (const w of ["Money &amp; profit", "Cost to start, everything included", "£1,120", "Month 1", "Not running down", "Profit on each cup of coffee, after fees", "£3.17",
      "Estimate", "From Pantara&#x27;s records", "Connect Xero or QuickBooks for actual sales", "Not connected", "Nov 2026", "Marketing: £300 → 40 bookings, £7.50 each",
      "Not raising", "Card or payment fee (2.9%)", "Your estimates", "Keep these estimates", "Change what it brought in"]) expect(html, w).toContain(w);
    expect(moneyLine(read)).toBe("£1,120 to start · pays for itself in month 1");
  });
  it("gives a viewer the reason in place of the forms", () => {
    const html = renderToStaticMarkup(<MoneyProfit read={read} gate={{ ok: false, why: "Only an owner or a manager can do that." }} />);
    expect(html).toContain("Only an owner or a manager can do that.");
    expect(html).not.toContain("Keep these estimates"); expect(html).not.toContain("Change what it brought in");
  });
});
