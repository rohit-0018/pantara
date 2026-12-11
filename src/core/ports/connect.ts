// A payee's own Stripe account (Stripe Connect, design/08 §A payee's Stripe account): opened by Pantara, filled in on Stripe's own pages, paid
// by transfer when a hold is released. Null when the fiat rail is not Stripe.
import { env } from "../env";
import { STRIPE_VERSION } from "./rail";

export interface PayeeAccounts {
  /** A new account for the company; asked twice for the same company and country it is the same account. */
  open(p: { companyId: string; name: string; email: string; country: string; attempt: number }): Promise<string>;
  /** Stripe's own page where its owner fills it in. It expires in minutes, so it is made at each press and never kept. */
  link(account: string, urls: { back: string; again: string }): Promise<string>;
  /** Whether a transfer to it would be taken now. */
  ready(account: string): Promise<boolean>;
}

/** Stripe's newer accounts API: JSON, with a dated version. The older one refuses a platform opened since 2026 (checked on the sandbox 2026-12-11). */
async function v2(path: string, body: Record<string, unknown> | null, idempotencyKey?: string): Promise<Record<string, unknown>> {
  const key = env().STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  const res = await fetch(`https://api.stripe.com/v2/core${path}`, {
    method: body ? "POST" : "GET", signal: AbortSignal.timeout(20_000), ...(body ? { body: JSON.stringify(body) } : {}),
    headers: { authorization: `Bearer ${key}`, "stripe-version": STRIPE_VERSION, ...(body ? { "content-type": "application/json" } : {}), ...(idempotencyKey ? { "idempotency-key": idempotencyKey } : {}) },
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(`stripe ${res.status}: ${JSON.stringify(json.error ?? json).slice(0, 300)}`);
  return json;
}

export const stripeAccounts: PayeeAccounts = {
  async open({ companyId, name, email, country, attempt }) {
    const a = await v2("/accounts", {
      contact_email: email, display_name: name, identity: { country }, dashboard: "express", metadata: { company_id: companyId },
      defaults: { responsibilities: { fees_collector: "application", losses_collector: "application" } },
      configuration: { recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } } },
    }, `connect:${companyId}:${country}:${attempt}`);
    return String(a.id);
  },
  async link(account, { back, again }) {
    return String((await v2("/account_links", { account, use_case: { type: "account_onboarding", account_onboarding: { return_url: back, refresh_url: again } } })).url);
  },
  async ready(account) {
    const a = await v2(`/accounts/${encodeURIComponent(account)}?include[0]=configuration.recipient`, null);
    const c = a.configuration as { recipient?: { capabilities?: { stripe_balance?: { stripe_transfers?: { status?: string } } } } } | undefined;
    return c?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status === "active";
  },
};

let override: PayeeAccounts | null | undefined;
export function setPayeeAccountsForTests(p: PayeeAccounts | null | undefined) { override = p; }
export function payeeAccounts(): PayeeAccounts | null {
  if (override !== undefined) return override;
  return env().RAIL_FIAT === "stripe" ? stripeAccounts : null;
}
