// @spec design/08 §Stripe; QA 2026-12-12 #30: what Stripe refuses for good waits for an operator, what may pass is retried, nothing hangs
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { _resetEnvForTests } from "@/core/env";
import { stripeRail, settledElsewhere, type RailHold } from "@/core/ports/rail";

const hold: RailHold = { id: "01a2-hold", amount: 11200n, currency: "EUR", jobCode: "J-T", payerCompanyId: "c1", payeeCompanyId: "c2", railRef: "pi_123" };
const split = { payeeMinor: 10000n, feeMinor: 1200n, payeeDestinationRef: "acct_1" };
let answers: Record<string, { status: number; body: unknown }>;
const calls: { url: string; init: RequestInit }[] = [];
const answer = (status: number, body: unknown) => ({ status, body });

beforeEach(() => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_fake"); _resetEnvForTests(); calls.length = 0;
  answers = { "GET /transfers": answer(200, { data: [] }), "GET /refunds": answer(200, { data: [] }), "GET /payment_intents": answer(200, { latest_charge: { id: "ch_1", balance_transaction: { currency: "eur" } } }) };
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const path = new URL(url).pathname.replace("/v1", "").split("/").slice(0, 2).join("/");
    const a = answers[`${init.method} ${path}`] ?? answer(500, { error: { message: "unexpected" } });
    return new Response(JSON.stringify(a.body), { status: a.status });
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); _resetEnvForTests(); });

describe("stripeRail", () => {
  it("a transfer Stripe refuses for good (a 4xx) waits for an operator with Stripe's words", async () => {
    answers["POST /transfers"] = answer(400, { error: { message: "Your destination account needs to have the transfers capability enabled." } });
    expect(await stripeRail.release(hold, split)).toEqual({ status: "needs_operator", says: "Stripe refused it: Your destination account needs to have the transfers capability enabled." });
  });
  it("a refund Stripe refuses for good waits for an operator", async () => {
    answers["POST /refunds"] = answer(400, { error: { message: "Charge ch_1 has been charged back." } });
    expect(await stripeRail.refund(hold)).toMatchObject({ status: "needs_operator", says: "Stripe refused it: Charge ch_1 has been charged back." });
  });
  it.each([500, 429, 409, 401, 403, 404])("a %i is thrown for the queue to retry, never handed to an operator", async (status) => {
    answers["POST /transfers"] = answer(status, { error: { message: "try again" } });
    answers["POST /refunds"] = answer(status, { error: { message: "try again" } });
    await expect(stripeRail.release(hold, split)).rejects.toThrow(`stripe ${status}`);
    await expect(stripeRail.refund(hold)).rejects.toThrow(`stripe ${status}`);
  });
  it("a refused look-up (a 400 on a read) is retried, never handed to an operator", async () => {
    answers["GET /transfers"] = answer(400, { error: { message: "bad list" } });
    await expect(stripeRail.release(hold, split)).rejects.toThrow("stripe 400");
    await expect(stripeRail.sentRef!(hold, "release")).rejects.toThrow("stripe 400");
  });
  it("money already sent is found by a read alone, and a guard that says no stops the POST", async () => {
    answers["GET /transfers"] = answer(200, { data: [{ id: "tr_old" }] });
    expect(await stripeRail.sentRef!(hold, "release")).toBe("tr_old");
    answers["GET /transfers"] = answer(200, { data: [] }); answers["GET /refunds"] = answer(200, { data: [] });
    await expect(stripeRail.release(hold, split, async () => false)).rejects.toThrow("changed hands");
    await expect(stripeRail.refund(hold, async () => false)).rejects.toThrow("changed hands");
    expect(calls.filter((c) => c.init.method === "POST")).toHaveLength(0);
  });
  it("every call carries a timeout, so a hung call fails and the queue retries", async () => {
    answers["POST /transfers"] = answer(200, { id: "tr_1" });
    expect(await stripeRail.release(hold, split)).toEqual({ status: "done", ref: "tr_1", direct: true });
    expect(calls.length).toBeGreaterThan(1);
    for (const c of calls) expect(c.init.signal).toBeInstanceOf(AbortSignal);
  });
  it("reads the settled currency once, and the release refuses another currency in the same words", async () => {
    answers["GET /payment_intents"] = answer(200, { latest_charge: { id: "ch_1", balance_transaction: { currency: "gbp" } } });
    expect(await stripeRail.settledIn!("pi_123")).toBe("GBP");
    expect(await stripeRail.release(hold, split)).toEqual({ status: "needs_operator", says: settledElsewhere("GBP", "EUR") });
    expect(calls.filter((c) => c.init.method === "POST")).toHaveLength(0);
  });
  it("a payment Stripe says is refunded already counts as returned; a 429 is retried (QA 15 Dec Q15-1)", async () => {
    // @spec QA 15 Dec Q15-1 · round 3: refunded by hand, or a retry past the idempotency key's day
    answers["POST /refunds"] = answer(400, { error: { code: "charge_already_refunded", message: "Charge ch_1 has already been refunded." } });
    expect(await stripeRail.refundPayment!("pi_stale", "stale")).toEqual({ status: "done", ref: "already-refunded:pi_stale" });
    answers["POST /refunds"] = answer(400, { error: { code: "charge_expired_for_capture", message: "Too old." } });
    expect(await stripeRail.refundPayment!("pi_stale", "stale")).toMatchObject({ status: "needs_operator" });
    answers["POST /refunds"] = answer(429, { error: { code: "rate_limit", message: "Too many requests." } });
    await expect(stripeRail.refundPayment!("pi_stale", "stale")).rejects.toThrow("stripe 429");
  });
});
