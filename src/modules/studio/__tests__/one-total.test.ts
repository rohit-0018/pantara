// @spec Checklist 28 — one total everywhere: the cut card, the board, the plan page, the project page and its list read one sum
// (studio/money), Pantara's fee on each job in it, posted jobs at their price now, one rule for which rows are paid in money.
import { describe, it, expect } from "vitest";
import { takeRate, fmt } from "@/core/money";
import { planMoney, paidInMoney, payIn, paySays, splitSays, addReadings, type MoneyRow, type Posted } from "../money";
import { budgetOf } from "../board";
import { fitRows } from "../acts/plan";
import { projectMoney } from "@/modules/projects/plan-figures";

const row = (seq: number, price: bigint | null, more: Partial<MoneyRow> = {}): MoneyRow & { seq: number; price: bigint | null } =>
  ({ seq, fieldId: "M", title: `Row ${seq}`, currency: "GBP", price, by: "market", ...more });

describe("one total (Checklist 28)", () => {
  it("counts the jobs paid in money with Pantara's fee on each, and leaves out raises, the owner's own and unpriced rows", () => {
    const rows = [row(1, 100_000n), row(2, 250_000n), row(3, 900_000n, { fieldId: "CP" }), row(4, 50_000n, { by: "you" }), row(5, null)];
    const m = planMoney({ rows });
    const fee = takeRate(100_000n) + takeRate(250_000n);
    expect(m.all).toEqual([{ currency: "GBP", jobs: "350000", fee: String(fee), pay: String(350_000n + fee), n: 2 }]);
    expect(m.unpriced.all).toBe(1);
    expect(paySays(m.all)).toBe(fmt(350_000n + fee, "GBP"));
    expect(splitSays(m.all)).toContain("work +");
    expect(splitSays(m.all)).toContain("Pantara's fee");
  });

  it("reads a posted row at its job's price now, and drops one whose job ended", () => {
    const rows = [row(1, 100_000n, { postedJobId: "j1" }), row(2, 100_000n, { postedJobId: "j2" }), row(3, 40_000n)];
    const posted: Posted = new Map([["j1", { price: 120_000n, currency: "GBP", hold: null }], ["j2", null]]);
    const m = planMoney({ rows }, posted);
    expect(m.all[0]!.jobs).toBe("160000");
    expect(m.toPost[0]!.jobs).toBe("40000");
  });

  it("adds no fee on a USDC job held in escrow", () => {
    const m = planMoney({ rows: [row(1, 100_000_000n, { currency: "USDC" })] });
    expect(m.all[0]!.fee).toBe("0");
  });

  it("compares the budget with what is paid, the fee in it", () => {
    const rows = [row(1, 1_000_000n)];
    const pay = 1_000_000n + takeRate(1_000_000n);
    expect(budgetOf({ budget_minor: String(pay), budget_currency: "GBP", rows })!.over).toBe(false);
    const b = budgetOf({ budget_minor: "1000000", budget_currency: "GBP", rows })!;
    expect(b.over).toBe(true);
    expect(b.totalMinor).toBe(String(pay));
  });

  it("fits estimates so the jobs with the fee on each come within the budget", () => {
    const rows = [row(1, 800_000n, { priceFrom: "estimate" } as Partial<MoneyRow>), row(2, 600_000n, { priceFrom: "estimate" } as Partial<MoneyRow>)]
      .map((r) => ({ ...r, seq: r.seq, price: r.price, priceFrom: "estimate" }));
    const fitted = fitRows(rows, 1_000_000n, "GBP")!;
    expect(fitted).not.toBeNull();
    const paid = payIn(planMoney({ rows: fitted }).all, "GBP");
    expect(paid).toBeLessThanOrEqual(1_000_000n);
    expect(paid).toBeGreaterThan(1_000_000n - 2n * 112n * 100n); // it uses the room: within a unit and its fee per row
  });

  it("gives the project its plans' total plus loose live jobs, each with the fee, and ended jobs not at all", () => {
    const plan = planMoney({ rows: [row(1, 100_000n, { postedJobId: "a" })] }, new Map([["a", { price: 100_000n, currency: "GBP", hold: null }]])).all;
    const jobs = [{ id: "a", price: 100_000n, currency: "GBP", state: "open" }, { id: "b", price: "20000", currency: "GBP", state: "open" }, { id: "c", price: 70_000n, currency: "GBP", state: "withdrawn" }];
    const total = projectMoney([plan], new Set(["a"]), jobs);
    expect(total).toEqual(addReadings(plan, [{ currency: "GBP", jobs: "20000", fee: String(takeRate(20_000n)), pay: String(20_000n + takeRate(20_000n)), n: 1 }]));
    expect(paidInMoney(row(9, 1n, { fieldId: "CP" }))).toBe(false);
  });
});
