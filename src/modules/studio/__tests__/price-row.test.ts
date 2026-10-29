import { describe, it, expect, vi, beforeEach } from "vitest";

const seen: unknown[] = [];
const AT = new Date("2026-10-27T10:00:00.000Z");
let stored: { id: string; updated_at: Date; rows: { seq: number; price: bigint | null; postedJobId?: string }[] } | null = null;
vi.mock("@/modules/studio/acts/plan", () => ({ savePlan: async (i: unknown) => { seen.push(i); return { ok: true, says: "Saved." }; }, decompose: vi.fn(), postPlan: vi.fn(), deletePlan: vi.fn(), tailorPlan: vi.fn() }));
vi.mock("@/modules/studio/queries", () => ({ planById: async (id: string, companyId: string) => (stored && companyId === "c-own" && id === stored.id ? stored : null) }));
vi.mock("@/core/session", () => ({ viewer: async () => ({ companyId: "c-own" }) }));
const { priceRowAction } = await import("@/app/_actions/studio");

const PLAN = "00000000-0000-4000-8000-000000000001";
const form = (planId: string, seq: number, price: string, at = AT.toISOString()) => { const d = new FormData(); d.set("planId", planId); d.set("seq", String(seq)); d.set("price", price); d.set("at", at); return d; };

describe("A job's price set from the canvas (design/29 §Canvas)", () => {
  beforeEach(() => { seen.length = 0; stored = { id: PLAN, updated_at: AT, rows: [{ seq: 1, price: 10000n }, { seq: 2, price: 20000n }, { seq: 3, price: 5000n, postedJobId: "00000000-0000-4000-8000-0000000000aa" }] }; });
  it("saves the plan with only that row's price changed", async () => {
    await priceRowAction(null, form(PLAN, 2, "1,750"));
    expect(seen.at(-1)).toMatchObject({ planId: PLAN, at: AT.toISOString(), rows: [{ seq: 1, price: "10000" }, { seq: 2, price: "175000" }, { seq: 3, price: "5000" }] });
  });
  it("an empty box takes the figure out of that row alone", async () => {
    await priceRowAction(null, form(PLAN, 1, ""));
    expect(seen.at(-1)).toMatchObject({ rows: [{ seq: 1, price: null }, { seq: 2, price: "20000" }, { seq: 3, price: "5000" }] });
  });
  it.each(["0", "abc", "-5"])("refuses %s and saves nothing", async (p) => {
    expect(await priceRowAction(null, form(PLAN, 1, p))).toMatchObject({ ok: false, code: "bad-price", field: "price" });
    expect(seen).toHaveLength(0);
  });
  it("a plan that is not the company's, or not an id, is not found", async () => {
    expect(await priceRowAction(null, form("00000000-0000-4000-8000-000000000009", 1, "5"))).toMatchObject({ ok: false, code: "not-found" });
    expect(await priceRowAction(null, form("x' or 1=1", 1, "5"))).toMatchObject({ ok: false, code: "not-found" });
    expect(seen).toHaveLength(0);
  });
  it("a plan changed since it was drawn is redrawn, not written back", async () => {
    expect(await priceRowAction(null, form(PLAN, 1, "5", "2026-10-27T09:00:00.000Z"))).toMatchObject({ ok: false, code: "stale", href: `/studio/${PLAN}` });
    expect(seen).toHaveLength(0);
  });
  it("a job not in the plan, or already posted, is refused", async () => {
    expect(await priceRowAction(null, form(PLAN, 9, "5"))).toMatchObject({ ok: false, code: "not-found" });
    expect(await priceRowAction(null, form(PLAN, 3, "5"))).toMatchObject({ ok: false, code: "posted-row" });
    expect(seen).toHaveLength(0);
  });
});
