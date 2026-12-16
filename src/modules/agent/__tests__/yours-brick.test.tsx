// @spec Checklist 23 · QA 15 Dec Q15-17 · an opened "You" brick says it is the owner's and asks for no price
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { brickExtra } from "../ui/PlanCanvas";
import { doerOf } from "@/modules/studio/doer";
import type { MoneyRow } from "@/modules/studio/money";

const row = (by?: "you") => ({ seq: 1, title: "Open a business bank account", fieldId: "GN", typeCode: null, price: null, currency: "GBP", scope: null, criteria: [], phase: "ground", dependsOn: [], ...(by && { by }) }) as never;
const extra = (by?: "you") => brickExtra({ r: row(by), b: { seq: 1, doer: doerOf(row(by), [row(by)], {}) } as never, planId: "p", at: "t", gate: { ok: true }, priced: { p50: null, n: 0, thin: true, sample: [], weeks: null } as never, next: null });
const html = (by?: "you") => { const x = extra(by); return renderToStaticMarkup(<>{x.who}{x.children}</>); };

describe("an opened You brick", () => {
  it("says it is yours, never posted, with no price box and no price question", () => {
    const mine = html("you");
    expect(mine).toContain("never posted to the Market"); // main's doer words (Checklist 29) say whose it is
    expect(mine).not.toContain("it goes to the market when you post the plan");
    expect(mine).not.toContain("Set the price");
    expect(mine).not.toContain("What should it pay?");
  });
  it("a market brick still says it goes to the market", () => {
    expect(renderToStaticMarkup(<>{extra().who}</>)).not.toContain("never posted to the Market");
  });
});

// @spec QA 15 Dec Q15-17 · the studio list's "N unpriced" and the canvas's price counts leave the owner's own job out
describe("what is still to price", () => {
  it("is neither a You job, capital nor Pantara AI's", async () => {
    const { toPrice } = await import("@/modules/studio/board");
    const r = (seq: number, more: Partial<MoneyRow> = {}): MoneyRow => ({ seq, fieldId: "GN", currency: "GBP", price: null, ...more });
    expect(toPrice([r(1, {}), r(2, { by: "you" }), r(3, { fieldId: "CP" }), r(4, { by: "ai", ai: { kind: "copy" } }), r(5, { price: 100n })]).map((x) => x.seq)).toEqual([1]);
    // @spec QA 16 Dec merge · a preview's build is paid in money, so it is priced like the board's own count (studio/money paidInMoney)
    const site = r(6, { fieldId: "FE", title: "Website with menu and bookings", by: "ai", ai: { kind: "website preview" } });
    expect(toPrice([site]).map((x) => x.seq)).toEqual([6]);
  });
});
