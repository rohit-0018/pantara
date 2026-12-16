// @spec Checklist 14.2-14.4 · money on top of a held job: Pay for the payer, a wait for the worker, a bonus with its fee shown first
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/money", () => ({ fundExtraAction: async () => ({ ok: true }), dropExtraAction: async () => ({ ok: true }), addBonusAction: async () => ({ ok: true }) }));

import { Extras } from "../ui/Extras";
import type { Extra } from "../extra-queries";

const at = new Date("2026-12-15T10:00:00Z");
const base = { currency: "GBP", rail: "stripe", railRef: null, note: null, why: null, at, heldAt: null, settledAt: null };
const rise: Extra = { ...base, id: "x1", kind: "rise", state: "pending", price: 20000n, fee: 2400n, amount: 22400n };
const bonus: Extra = { ...base, id: "x2", kind: "bonus", state: "released", price: 100000n, fee: 6000n, amount: 106000n, note: "Great work", settledAt: at };
const gate = { ok: true as const };

describe("the Paid on top panel", () => {
  it("the payer pays what waits and may add a bonus; the worker reads that it waits; what was paid on top stays listed", () => {
    const payer = renderToStaticMarkup(<Extras jobId="j" extras={[rise, bonus]} payer canBonus currency="GBP" bonusFee="£12 on a bonus of £100" gate={gate} />);
    for (const w of ["Paid on top", "£200 more for the agreed price", "£224", "Pay £224", "Add a bonus", "£12 on a bonus of £100", "Sent to the worker", "Bonus of £1,000", "fee £60"]) expect(payer, w).toContain(w);
    expect(payer).not.toContain("Drop the bonus"); // an agreed higher price is not the payer's to drop
    const worker = renderToStaticMarkup(<Extras jobId="j" extras={[rise]} payer={false} canBonus={false} currency="GBP" bonusFee="" gate={gate} />);
    expect(worker).toContain("Waiting for the payer to pay it in. The work is handed in once it is.");
    expect(worker).not.toContain("Pay £224");
    expect(renderToStaticMarkup(<Extras jobId="j" extras={[]} payer={false} canBonus={false} currency="GBP" bonusFee="" gate={gate} />)).toBe("");
  });
});

import { moneyTile } from "@/modules/jobs/ui/job/parts";
import { leavesSite } from "@/ui/ActForm";

describe("the job's money, with what was paid on top (live check 2026-12-15)", () => {
  const hold = (state: string, extra: Record<string, unknown> = {}) => ({ state, amount: 11200n, currency: "GBP", rail: "stripe", rail_ref: "pi_1", rail_release_ref: null, payee_minor: null, fee_minor: null, rail_says: null, needs_account: false, charged_back: false, job_state: "delivered", ...extra }) as never;
  const who = { holder: "Kestrel Audits", poster: "Harbor Mint Labs", holderIsMe: false, posterIsMe: true };
  it("counts an extra paid in with the held money, and says one sent on", () => {
    expect(moneyTile(hold("held"), who)).toEqual({ v: "£112 held", sub: "Releases on both ticks" });
    expect(moneyTile(hold("held"), { ...who, onTop: { held: 2240n, sent: 0n } })).toEqual({ v: "£134.40 held", sub: "£22.40 of it paid on top · Releases on both ticks" });
    expect(moneyTile(hold("released", { rail_release_ref: "tr_1", payee_minor: 10000n }), { ...who, onTop: { held: 0n, sent: 2000n } }).sub).toBe("£100 to Kestrel Audits' Stripe account; £20 paid on top, sent to Kestrel Audits");
  });
  it("a payment page on another site is left by the browser, not the router", () => {
    vi.stubGlobal("window", { location: { origin: "https://pantara.onrender.com" } });
    expect(leavesSite("https://checkout.stripe.com/c/pay/cs_test_1")).toBe(true);
    expect(leavesSite("https://pantara.onrender.com/money")).toBe(false);
    expect(leavesSite("/jobs/J-1#changes")).toBe(false);
    vi.unstubAllGlobals();
  });
});

describe("live QA 15 Dec", () => {
  it("a rise given back in full reads what went back; a dropped bonus says why; phone targets reach 44 px (Q15-14, Q15-15, Q15-19)", () => {
    // @spec QA 15 Dec Q15-14, Q15-15, Q15-19 · HP-05, HP-08, MB-01
    const gone: Extra = { ...base, id: "x3", kind: "rise", state: "refunded", price: 0n, fee: 0n, amount: 0n, back: 5600n, why: "the agreed price came down" };
    const dropped: Extra = { ...base, id: "x4", kind: "bonus", state: "cancelled", price: 1500n, fee: 180n, amount: 1680n, why: "not paid in before the job was released" };
    const html = renderToStaticMarkup(<Extras jobId="j" extras={[rise, gone, dropped]} payer canBonus currency="GBP" bonusFee="" gate={gate} />);
    expect(html).toContain("£56 back, the extra and Pantara’s fee on it");
    expect(html).not.toContain("£0 more");
    expect(html).toContain("Dropped");
    expect(html).toContain("not paid in before the job was released");
    expect(html).toMatch(/<summary class="[^"]*max-md:leading-\[44px\][^"]*">Add a bonus/);
    expect(html).not.toMatch(/<summary class="[^"]*flex/);
    expect(html).toMatch(/<button[^>]*class="[^"]*max-md:min-h-11[^"]*"[^>]*>Pay £224/);
  });

  it("a rise dropped when the job was cancelled is listed as Dropped with its reason (HP-12c)", () => {
    // @spec QA 15 Dec HP-12c · a cancelled rise shows as a dropped bonus does
    const gone: Extra = { ...base, id: "x5", kind: "rise", state: "cancelled", price: 5000n, fee: 600n, amount: 5600n, why: "not paid in before the job was cancelled" };
    const html = renderToStaticMarkup(<Extras jobId="j" extras={[gone]} payer canBonus={false} currency="GBP" bonusFee="" gate={gate} />);
    for (const w of ["Dropped", "£50 more for the agreed price", "fee £6", "not paid in before the job was cancelled"]) expect(html, w).toContain(w);
  });
});
