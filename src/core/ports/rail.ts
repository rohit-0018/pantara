// Payment rail port (design/08). Custody is the rail's; our ledger mirrors it. `manual` is bank transfer confirmed by an operator;
// `stripe` is Stripe Connect through the REST API (no SDK) in test mode until the client's account exists.
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../env";
import { toDecimalString } from "../money";
import { escrow, dealId, toUnits, type Sent, type DealState } from "./chain";

export type RailHold = { id: string; amount: bigint; currency: string; jobCode: string; payerCompanyId: string; payeeCompanyId: string | null; railRef: string | null };
export type RailResult =
  | { status: "done"; ref: string }
  | { status: "needs_operator"; says: string; ref?: string }
  | { status: "redirect"; href: string; ref: string };

export interface PaymentRail {
  name: "stripe" | "manual" | "usdc";
  /** How the payer funds the hold: a reference to quote (manual) or a checkout to go to (stripe). */
  createHold(h: RailHold, opts: { returnUrl: string; payerEmail: string; idempotencyKey?: string }): Promise<RailResult>;
  /** A checkout made earlier, if the rail has such a thing: still payable, where, and for how much (24 L-3: reuse, never a second). */
  checkout?(ref: string): Promise<{ open: boolean; href: string | null; amount: bigint | null }>;
  /** Return one payment by its rail reference: money that arrived for nothing (a second checkout paid, a cancelled plan; 24 L-3, L-19). */
  refundPayment?(ref: string, why: string): Promise<RailResult>;
  release(h: RailHold, split: { payeeMinor: bigint; feeMinor: bigint; payeeDestinationRef: string | null }): Promise<RailResult>;
  refund(h: RailHold): Promise<RailResult>;
  payout(p: { id: string; amount: bigint; currency: string; destinationRef: string }): Promise<RailResult>;
}

export const manualRail: PaymentRail = {
  name: "manual",
  async createHold(h) {
    const ref = h.railRef ?? `PT-${h.jobCode}-${h.id.slice(-4).toUpperCase()}`;
    return { status: "needs_operator", ref, says: `Pay by bank transfer quoting ${ref}. An operator confirms when it arrives.` };
  },
  async release() { return { status: "needs_operator", says: "An operator transfers the money and records the reference." }; },
  async refund() { return { status: "needs_operator", says: "An operator returns the money and records the reference." }; },
  async payout() { return { status: "needs_operator", says: "An operator sends the payout and records the reference." }; },
};

/** USDC by direct transfer: the payer sends to the treasury address quoting the reference; an operator confirms the hash and the hold
 *  shows as held. Release, refund and payout are transfers an operator records. A custody provider replaces this adapter, not the flow. */
export const usdcRail: PaymentRail = {
  name: "usdc",
  async createHold(h) {
    const ref = h.railRef ?? `PT-${h.jobCode}-${h.id.slice(-4).toUpperCase()}`;
    return { status: "needs_operator", ref, says: `Send ${toDecimalString(h.amount)} USDC with memo ${ref}. An operator confirms the transfer by its hash when it arrives.` };
  },
  async release() { return { status: "needs_operator", says: "An operator sends the USDC and records the transaction hash." }; },
  async refund() { return { status: "needs_operator", says: "An operator returns the USDC and records the transaction hash." }; },
  async payout() { return { status: "needs_operator", says: "An operator sends the payout in USDC and records the hash." }; },
};

/** USDC held in the escrow contract (ADR-016): Pantara's agent settles the deal between its two wallets. A hold paid the manual way
 *  before the escrow was on (no `escrow:` reference) keeps the operator's path. Release pays the payee's wallet directly, so the release
 *  reference is the settling transaction and there is no payout to send afterwards. */
export const escrowRail: PaymentRail = {
  name: "usdc",
  async createHold(h) {
    return { status: "needs_operator", ref: h.railRef ?? undefined, says: "Pay it in from your wallet: Fund from wallet." };
  },
  async release(h, split) {
    const chain = escrow();
    if (!chain || !h.railRef?.startsWith("escrow:")) return usdcRail.release(h, split);
    return settled(await chain.settle(dealId(h.id), toUnits(split.payeeMinor + split.feeMinor)), ["settled", "released"]);
  },
  async refund(h) {
    const chain = escrow();
    if (!chain || !h.railRef?.startsWith("escrow:")) return usdcRail.refund(h);
    return settled(await chain.settle(dealId(h.id), 0n), ["settled", "refunded"]);
  },
  async payout(p) { return usdcRail.payout(p); },
};

/** A deal already past settlement in the expected way is done (a retry after the transaction went through); any other state is a person's. */
function settled(s: Sent, fine: DealState[]): RailResult {
  if ("hash" in s) return { status: "done", ref: s.hash };
  if (fine.includes(s.already)) return { status: "done", ref: `deal-${s.already}` };
  return { status: "needs_operator", says: `The escrow deal is ${s.already}, not what Pantara expected; an operator must look at it on chain.` };
}

async function stripe(path: string, body: Record<string, string> | null, idempotencyKey?: string): Promise<Record<string, unknown>> {
  const key = env().STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  // a key per hold and verb: Stripe answers a retry with the first result instead of moving the money again. A null body is a read.
  const res = await fetch(`https://api.stripe.com/v1${path}`, body === null ? { method: "GET", headers: { authorization: `Bearer ${key}` } } : { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/x-www-form-urlencoded", ...(idempotencyKey ? { "idempotency-key": idempotencyKey } : {}) }, body: new URLSearchParams(body) });
  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok) throw new Error(`stripe ${res.status}: ${JSON.stringify((json as { error?: unknown }).error ?? json).slice(0, 300)}`);
  return json;
}

export const stripeRail: PaymentRail = {
  name: "stripe",
  async createHold(h, opts) {
    const s = await stripe("/checkout/sessions", {
      mode: "payment", customer_email: opts.payerEmail, success_url: `${opts.returnUrl}?funded=${h.id}`, cancel_url: opts.returnUrl,
      "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": h.currency.toLowerCase(), "line_items[0][price_data][unit_amount]": h.amount.toString(),
      "line_items[0][price_data][product_data][name]": `Pantara ${h.jobCode}`,
      "payment_intent_data[transfer_group]": `hold:${h.id}`, "payment_intent_data[metadata][hold_id]": h.id, "metadata[hold_id]": h.id,
    }, opts.idempotencyKey); // a double click or two tabs get the same session back, not a second one to pay (24 L-3)
    return { status: "redirect", href: String(s.url), ref: String(s.id) };
  },
  async checkout(ref) {
    if (!ref.startsWith("cs_")) return { open: false, href: null, amount: null };
    const s = await stripe(`/checkout/sessions/${encodeURIComponent(ref)}`, null);
    return { open: s.status === "open", href: typeof s.url === "string" ? s.url : null, amount: s.amount_total === null || s.amount_total === undefined ? null : BigInt(String(s.amount_total)) };
  },
  async refundPayment(ref, why) {
    if (!ref.startsWith("pi_")) return { status: "needs_operator", says: `No payment intent to refund (${ref}); refund by hand.` };
    const r = await stripe("/refunds", { payment_intent: ref, "metadata[why]": why.slice(0, 400) }, `refund-payment:${ref}`);
    return { status: "done", ref: String(r.id) };
  },
  async release(h, split) {
    if (!split.payeeDestinationRef) return { status: "needs_operator", says: "The payee has no connected account yet; the money stays on the platform balance until they add one." };
    const t = await stripe("/transfers", { amount: split.payeeMinor.toString(), currency: h.currency.toLowerCase(), destination: split.payeeDestinationRef, transfer_group: `hold:${h.id}`, "metadata[hold_id]": h.id }, `release:${h.id}`);
    return { status: "done", ref: String(t.id) };
  },
  async refund(h) {
    if (!h.railRef?.startsWith("pi_")) return { status: "needs_operator", says: "No payment intent is recorded for this hold; refund by hand." };
    const r = await stripe("/refunds", { payment_intent: h.railRef, "metadata[hold_id]": h.id }, `refund:${h.id}`);
    return { status: "done", ref: String(r.id) };
  },
  async payout() { return { status: "done", ref: "stripe-connect-schedule" }; },
};

let override: PaymentRail | null = null;
export function setRailForTests(r: PaymentRail | null) { override = r; }

export function rail(name?: string): PaymentRail {
  if (override) return override;
  const which = name ?? env().RAIL_FIAT;
  if (which === "stripe") return stripeRail;
  if (which === "manual") return manualRail;
  if (which === "usdc") return escrow() ? escrowRail : usdcRail;
  throw new Error(`${which} rail is not wired yet`);
}

/** Stripe webhook signature: `t=<ts>,v1=<hmac>` over `${ts}.${payload}` with the endpoint secret (tolerance 5 minutes). */
export function verifyStripeSignature(payload: string, header: string | null, secret: string, now = Date.now()): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(now / 1000 - t) > 300) return false;
  const expect = createHmac("sha256", secret).update(`${parts.t}.${payload}`).digest("hex");
  const got = parts.v1 ?? "";
  return got.length === expect.length && timingSafeEqual(Buffer.from(got), Buffer.from(expect));
}

export function signStripePayloadForTests(payload: string, secret: string, now = Date.now()): string {
  const t = Math.floor(now / 1000);
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex")}`;
}
