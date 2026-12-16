// @spec QA 15 Dec R-3, L-M2 · the job page's fee line on work paid outside, and a payment not taken, true in every state
import { describe, it, expect } from "vitest";
import { strayLine, outsideFeeLine } from "../ui/money/job-lines";
import type { OutsideFee } from "../queries";
import { REISSUED } from "../owed";

const inv = (over: Partial<OutsideFee> = {}): OutsideFee => ({ number: "INV-F-2026-00100", state: "issued", amount: 2400n, currency: "GBP", due_at: new Date("2099-12-29T12:00:00Z"), void_reason: null, ...over });
const line = (jobState: string, invoice: OutsideFee | null) => outsideFeeLine({ price: 20000n, currency: "GBP", fee: 2400n, jobState, invoice, tz: "UTC" });

describe("the fee line on a job paid outside Pantara (R-3)", () => {
  it("says when it is invoiced before it is taken, and names the live invoice after, in every state", () => {
    expect(line("open", null)).toBe("Pantara's fee, £24, is invoiced to you when it is taken");
    expect(line("open", inv({ state: "void", void_reason: "the holder handed the job back before delivering it" }))).toBe("Pantara's fee, £24, is invoiced to you when it is taken");
    for (const s of ["accepted", "delivered", "confirmed", "paid", "withdrawn"]) expect(line(s, inv())).toBe("Pantara's fee, £24, is invoiced to you: INV-F-2026-00100 due 29 Dec 2099");
    expect(line("accepted", inv({ due_at: new Date("2020-01-02T12:00:00Z") }))).toBe("Pantara's fee, £24, is invoiced to you: INV-F-2026-00100, overdue since 02 Jan 2020");
    expect(line("paid", inv({ state: "paid" }))).toBe("Pantara's fee, £24, is paid: INV-F-2026-00100");
    expect(line("handed_back", inv({ state: "void", void_reason: "the holder handed the job back before delivering it" }))).toBe("No fee is owed: INV-F-2026-00100 is void (the holder handed the job back before delivering it)");
    // @spec QA 16 Dec F-10a · repriced to no fee: the void one is all there is, so it is not "issued again"
    expect(line("in_progress", inv({ state: "void", void_reason: REISSUED }))).toBe("No fee is owed: INV-F-2026-00100 is void; the price both sides agreed leaves no fee");
    expect(line("expired", null)).toBe("No fee is owed: nobody took the job");
  });
});

describe("a payment for the job that was not taken (L-M2)", () => {
  it("reads being returned, an operator's, then returned", () => {
    const s = { ref: "pi_1", amount: 11200n, currency: "GBP", stale: true };
    expect(strayLine({ ...s, state: "returning" })).toBe("£112 paid on an old payment page is being returned to your card");
    expect(strayLine({ ...s, state: "operator" })).toBe("£112 paid on an old payment page could not be returned automatically; an operator returns it to you");
    expect(strayLine({ ...s, state: "returned" })).toBe("£112 paid on an old payment page was returned to your card");
    expect(strayLine({ ...s, stale: false, amount: null, state: "returning" })).toBe("A payment paid that was not taken is being returned to your card");
  });
});
