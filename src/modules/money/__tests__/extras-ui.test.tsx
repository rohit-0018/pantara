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
