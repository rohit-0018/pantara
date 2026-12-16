// Payment rail port (design/08). Custody is the rail's; our ledger mirrors it. `manual` is bank transfer confirmed by an operator;
// `stripe` is Stripe Connect through the REST API (no SDK) in test mode until the client's account exists.
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../env";
import { toDecimalString } from "../money";
import { escrow, dealId, toUnits, type Sent, type DealState } from "./chain";

/** `extra`: a payment on top of a hold (hold_extras: an agreed higher price, a bonus), its own checkout, never taken for the hold's own. */
export type RailHold = { id: string; amount: bigint; currency: string; jobCode: string; payerCompanyId: string; payeeCompanyId: string | null; railRef: string | null; extra?: true };
/** One payment's money moved under a key of Pantara's: asked of the rail first, so a key once used never moves money twice. */
export type KeyedMove = { paymentRef: string; key: string; currency: string };
export type RailResult =
  | { status: "done"; ref: string; /** the rail paid the company itself: its share is not waiting in a balance */ direct?: true }
  | { status: "needs_operator"; says: string; ref?: string }
  | { status: "redirect"; href: string; ref: string };

type Guard = () => Promise<boolean>;
export interface PaymentRail {
  name: "stripe" | "manual" | "usdc";
  /** How the payer funds the hold: a reference to quote (manual) or a checkout to go to (stripe). */
  createHold(h: RailHold, opts: { returnUrl: string; payerEmail: string; idempotencyKey?: string }): Promise<RailResult>;
  /** A checkout made earlier, if the rail has such a thing: still payable, where, and for how much (24 L-3: reuse, never a second). */
  checkout?(ref: string): Promise<{ open: boolean; href: string | null; amount: bigint | null }>;
  /** Return one payment by its rail reference: money that arrived for nothing (a second checkout paid, a cancelled plan; 24 L-3, L-19). */
  refundPayment?(ref: string, why: string): Promise<RailResult>;
  /** `guard` is asked just before money moves; false throws, so the queue looks again. */
  release(h: RailHold, split: { payeeMinor: bigint; feeMinor: bigint; payeeDestinationRef: string | null }, guard?: Guard): Promise<RailResult>;
  refund(h: RailHold, guard?: Guard): Promise<RailResult>;
  /** A split's share sent back the way it came in, where the rail can. */
  returnPart?(h: RailHold, amount: bigint, guard?: Guard): Promise<RailResult>;
  /** Read only: what the rail already sent for this hold. */
  sentRef?(h: RailHold, kind: "release" | "returnPart" | "refund"): Promise<string | null>;
  payout(p: { id: string; amount: bigint; currency: string; destinationRef: string }): Promise<RailResult>;
  /** Part of one payment sent to a connected account (an extra released to the worker). */
  transferFromPayment?(p: KeyedMove & { amount: bigint; destination: string }): Promise<RailResult>;
  /** One payment given back, in part (`amount`) or all that is left of it (null): a price cut, an extra not kept. */
  refundOfPayment?(p: KeyedMove & { amount: bigint | null }): Promise<RailResult>;
  /** The currency a card payment settled in, once known. */
  settledIn?(paymentRef: string): Promise<string | null>;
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

/** Pinned: without it each Stripe account answers in the version it was opened with, and two accounts would differ. */
export const STRIPE_VERSION = "2026-11-18.endive";
export { stripe as stripeApi };
/** A 400 or 402 on a POST is refused for good; the rest is retried (QA 2026-12-12 #30). */
class StripeRefused extends Error { constructor(message: string, readonly says: string, readonly code?: string) { super(message); } }
/** One sentence for the release and the read right after payment (QA 2026-12-12 #30). */
export const settledElsewhere = (settled: string, currency: string) => `The payment settled in ${settled}, not ${currency}, so Stripe cannot send it on; an operator sends it by hand. A ${currency} bank account on Pantara's Stripe account lets later payments go by themselves.`;
async function stripe(path: string, body: Record<string, string> | null, idempotencyKey?: string): Promise<Record<string, unknown>> {
  const key = env().STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  // a key per hold and verb: Stripe answers a retry with the first result instead of moving the money again. A null body is a read.
  const res = await fetch(`https://api.stripe.com/v1${path}`, body === null ? { method: "GET", signal: AbortSignal.timeout(20_000), headers: { authorization: `Bearer ${key}`, "stripe-version": STRIPE_VERSION } } : { method: "POST", signal: AbortSignal.timeout(20_000), headers: { authorization: `Bearer ${key}`, "stripe-version": STRIPE_VERSION, "content-type": "application/x-www-form-urlencoded", ...(idempotencyKey ? { "idempotency-key": idempotencyKey } : {}) }, body: new URLSearchParams(body) });
  const json = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const error = (json as { error?: { message?: string; code?: string } }).error, message = `stripe ${res.status}: ${JSON.stringify(error ?? json).slice(0, 300)}`;
    if (body !== null && (res.status === 400 || res.status === 402)) throw new StripeRefused(message, String(error?.message ?? message).slice(0, 300), error?.code);
    throw new Error(message);
  }
  return json;
}
const latestCharge = async (pi: string) => (await stripe(`/payment_intents/${encodeURIComponent(pi)}?expand[]=latest_charge.balance_transaction`, null)).latest_charge as { id?: string; balance_transaction?: { currency?: string } | null } | null;
async function sentOnStripe(h: RailHold, kind: "release" | "returnPart" | "refund") {
  if (kind === "release") return ((await stripe(`/transfers?limit=1&transfer_group=${encodeURIComponent(`hold:${h.id}`)}`, null)).data as { id: string }[] | undefined)?.[0]?.id ?? null;
  if (!h.railRef?.startsWith("pi_")) return null;
  return ((await stripe(`/refunds?limit=100&payment_intent=${encodeURIComponent(h.railRef)}`, null)).data as { id: string; status?: string; metadata?: { hold_id?: string } }[] | undefined)
    ?.find((x) => x.metadata?.hold_id === h.id && x.status !== "failed" && x.status !== "canceled")?.id ?? null;
}
const mayPost = async (guard?: Guard) => { if (guard && !(await guard())) throw new Error("the hold changed hands before Stripe was asked; left for the queue to look again"); };
async function orOperator(run: () => Promise<RailResult>): Promise<RailResult> {
  try { return await run(); } catch (e) { if (e instanceof StripeRefused) return { status: "needs_operator", says: `Stripe refused it: ${e.says}` }; throw e; }
}

export const stripeRail: PaymentRail = {
  name: "stripe",
  async createHold(h, opts) {
    const s = await stripe("/checkout/sessions", {
      mode: "payment", customer_email: opts.payerEmail, success_url: `${opts.returnUrl}?funded=${h.id}`, cancel_url: opts.returnUrl,
      "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": h.currency.toLowerCase(), "line_items[0][price_data][unit_amount]": h.amount.toString(),
      "line_items[0][price_data][product_data][name]": `Pantara ${h.jobCode}${h.extra ? ", on top" : ""}`,
      ...(h.extra ? { "payment_intent_data[transfer_group]": `extra:${h.id}`, "payment_intent_data[metadata][extra_id]": h.id, "metadata[extra_id]": h.id }
        : { "payment_intent_data[transfer_group]": `hold:${h.id}`, "payment_intent_data[metadata][hold_id]": h.id, "metadata[hold_id]": h.id }),
    }, opts.idempotencyKey); // a double click or two tabs get the same session back, not a second one to pay (24 L-3)
    return { status: "redirect", href: String(s.url), ref: String(s.id) };
  },
  async checkout(ref) {
    if (!ref.startsWith("cs_")) return { open: false, href: null, amount: null };
    const s = await stripe(`/checkout/sessions/${encodeURIComponent(ref)}`, null);
    return { open: s.status === "open", href: typeof s.url === "string" ? s.url : null, amount: s.amount_total === null || s.amount_total === undefined ? null : BigInt(String(s.amount_total)) };
  },
  async refundPayment(ref, why) { return orOperator(async () => {
    if (!ref.startsWith("pi_")) return { status: "needs_operator", says: `No payment intent to refund (${ref}); refund by hand.` };
    const r = await stripe("/refunds", { payment_intent: ref, "metadata[why]": why.slice(0, 400) }, `refund-payment:${ref}`).catch((e: unknown) => {
      if (e instanceof StripeRefused && e.code === "charge_already_refunded") return { id: `already-refunded:${ref}` }; // QA 15 Dec Q15-1: refunded by hand, or a retry past the key's day
      throw e;
    });
    return { status: "done", ref: String(r.id) };
  }); },
  async settledIn(ref) {
    return (await latestCharge(ref))?.balance_transaction?.currency?.toUpperCase() ?? null;
  },
  async sentRef(h, kind) { return sentOnStripe(h, kind); },
  async release(h, split, guard) { return orOperator(async () => {
    if (!split.payeeDestinationRef) return { status: "needs_operator", says: "The payee has no connected account yet; the money stays on the platform balance until they add one." };
    // one transfer per hold, asked of Stripe itself: its retry key is forgotten after a day, and a payee may have changed account since
    const sent = await sentOnStripe(h, "release");
    if (sent) return { status: "done", ref: sent, direct: true };
    if (!h.railRef?.startsWith("pi_")) return { status: "needs_operator", says: "No payment intent is recorded for this hold; send it by hand." };
    // paid out of the charge that funded it, so it does not wait days for the card's money to clear; Stripe takes it only in the currency
    // that charge settled in
    const charge = await latestCharge(h.railRef);
    if (!charge?.id) return { status: "needs_operator", says: "The payment has no charge to send from; send it by hand." };
    const settled = charge.balance_transaction?.currency?.toUpperCase();
    if (settled && settled !== h.currency.toUpperCase()) return { status: "needs_operator", says: settledElsewhere(settled, h.currency) };
    await mayPost(guard);
    const t = await stripe("/transfers", { amount: split.payeeMinor.toString(), currency: h.currency.toLowerCase(), destination: split.payeeDestinationRef, source_transaction: charge.id, transfer_group: `hold:${h.id}`, "metadata[hold_id]": h.id }, `release:${h.id}:${split.payeeDestinationRef}`);
    return { status: "done", ref: String(t.id), direct: true };
  }); },
  async returnPart(h, amount, guard) { return orOperator(async () => {
    if (!h.railRef?.startsWith("pi_")) return { status: "needs_operator", says: "No payment intent is recorded for this hold; return the share by hand." };
    // asked of Stripe itself first, as a transfer is: a share sent back once is never sent again, whatever the retry key remembers
    const done = await sentOnStripe(h, "returnPart");
    if (done) return { status: "done", ref: done, direct: true };
    await mayPost(guard);
    const r = await stripe("/refunds", { payment_intent: h.railRef, amount: amount.toString(), "metadata[hold_id]": h.id }, `return-part:${h.id}`);
    return { status: "done", ref: String(r.id), direct: true };
  }); },
  async refund(h, guard) { return orOperator(async () => {
    if (!h.railRef?.startsWith("pi_")) return { status: "needs_operator", says: "No payment intent is recorded for this hold; refund by hand." };
    const done = await sentOnStripe(h, "refund");
    if (done) return { status: "done", ref: done };
    await mayPost(guard);
    const r = await stripe("/refunds", { payment_intent: h.railRef, "metadata[hold_id]": h.id }, `refund:${h.id}`);
    return { status: "done", ref: String(r.id) };
  }); },
  async payout() { return { status: "done", ref: "stripe-connect-schedule" }; },
  async transferFromPayment(p) { return orOperator(async () => {
    if (!p.paymentRef.startsWith("pi_")) return { status: "needs_operator", says: "No payment intent is recorded for this payment; send it by hand." };
    const sent = ((await stripe(`/transfers?limit=1&transfer_group=${encodeURIComponent(p.key)}`, null)).data as { id: string }[] | undefined)?.[0]?.id;
    if (sent) return { status: "done", ref: sent, direct: true };
    const charge = await latestCharge(p.paymentRef);
    if (!charge?.id) return { status: "needs_operator", says: "The payment has no charge to send from; send it by hand." };
    const settled = charge.balance_transaction?.currency?.toUpperCase();
    if (settled && settled !== p.currency.toUpperCase()) return { status: "needs_operator", says: settledElsewhere(settled, p.currency) };
    const t = await stripe("/transfers", { amount: p.amount.toString(), currency: p.currency.toLowerCase(), destination: p.destination, source_transaction: charge.id, transfer_group: p.key, "metadata[pantara_key]": p.key }, p.key);
    return { status: "done", ref: String(t.id), direct: true };
  }); },
  async refundOfPayment(p) { return orOperator(async () => {
    if (!p.paymentRef.startsWith("pi_")) return { status: "needs_operator", says: "No payment intent is recorded for this payment; return it by hand." };
    // no hold_id on it: a hold's own refund and a split's share are found by that, and this is neither
    const done = ((await stripe(`/refunds?limit=100&payment_intent=${encodeURIComponent(p.paymentRef)}`, null)).data as { id: string; status?: string; metadata?: { pantara_key?: string } }[] | undefined)
      ?.find((x) => x.metadata?.pantara_key === p.key && x.status !== "failed" && x.status !== "canceled")?.id;
    if (done) return { status: "done", ref: done };
    const r = await stripe("/refunds", { payment_intent: p.paymentRef, ...(p.amount !== null ? { amount: p.amount.toString() } : {}), "metadata[pantara_key]": p.key }, p.key);
    return { status: "done", ref: String(r.id) };
  }); },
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
