// A company's own Stripe account for selling (Checklist 25: "a payment link" for a new business). Separate from the account job money is paid
// out to (core/ports/connect.ts): Stripe collects its own fees from the member and the member carries its own refunds and chargebacks
// (user 2026-12-15), so a sale never touches Pantara's balance. Checked against the sandbox 2026-12-15. Null when the fiat rail is not Stripe.
import { env } from "../env";
import { STRIPE_VERSION } from "./rail";

export type MadeLink = { id: string; url: string };
export interface SellerAccounts {
  /** A new selling account; asked twice with the same key it is the same account. */
  open(p: { companyId: string; name: string; email: string; country: string; key: string }): Promise<string>;
  /** Stripe's own page where the member fills it in; made at each press, never kept. */
  onboard(account: string, urls: { back: string; again: string }): Promise<string>;
  /** Whether card payments are switched on for it. */
  canSell(account: string): Promise<boolean>;
  /** A payment link on the member's own account: one item at one price. */
  link(account: string, p: { name: string; amount: bigint; currency: string; key: string }): Promise<MadeLink>;
  /** The link stops taking payments. */
  end(account: string, linkId: string): Promise<void>;
}

const key = () => { const k = env().STRIPE_SECRET_KEY; if (!k) throw new Error("STRIPE_SECRET_KEY is not set"); return k; };
async function v2(path: string, body: Record<string, unknown> | null, idem?: string): Promise<Record<string, unknown>> {
  const res = await fetch(`https://api.stripe.com/v2/core${path}`, { method: body ? "POST" : "GET", signal: AbortSignal.timeout(20_000), ...(body ? { body: JSON.stringify(body) } : {}),
    headers: { authorization: `Bearer ${key()}`, "stripe-version": STRIPE_VERSION, ...(body ? { "content-type": "application/json" } : {}), ...(idem ? { "idempotency-key": idem } : {}) } });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(`stripe ${res.status}: ${JSON.stringify(json.error ?? json).slice(0, 300)}`);
  return json;
}
async function v1(path: string, form: Record<string, string>, account: string, idem?: string): Promise<Record<string, unknown>> {
  const res = await fetch(`https://api.stripe.com/v1${path}`, { method: "POST", signal: AbortSignal.timeout(20_000), body: new URLSearchParams(form),
    headers: { authorization: `Bearer ${key()}`, "content-type": "application/x-www-form-urlencoded", "stripe-account": account, ...(idem ? { "idempotency-key": idem } : {}) } });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(`stripe ${res.status}: ${JSON.stringify(json.error ?? json).slice(0, 300)}`);
  return json;
}

export const stripeSellers: SellerAccounts = {
  async open({ companyId, name, email, country, key: k }) {
    const a = await v2("/accounts", {
      contact_email: email, display_name: name, identity: { country: country.toLowerCase() }, dashboard: "full", metadata: { company_id: companyId, purpose: "selling" },
      defaults: { responsibilities: { fees_collector: "stripe", losses_collector: "stripe" } },
      configuration: { merchant: { capabilities: { card_payments: { requested: true } } } },
    }, `selling:${k}`);
    return String(a.id);
  },
  async onboard(account, { back, again }) {
    return String((await v2("/account_links", { account, use_case: { type: "account_onboarding", account_onboarding: { return_url: back, refresh_url: again } } })).url);
  },
  async canSell(account) {
    const a = await v2(`/accounts/${encodeURIComponent(account)}?include[0]=configuration.merchant`, null);
    const c = a.configuration as { merchant?: { capabilities?: { card_payments?: { status?: string } } } } | undefined;
    return c?.merchant?.capabilities?.card_payments?.status === "active";
  },
  async link(account, { name, amount, currency, key: k }) {
    const price = await v1("/prices", { currency: currency.toLowerCase(), unit_amount: amount.toString(), "product_data[name]": name }, account, `${k}:price`);
    const l = await v1("/payment_links", { "line_items[0][price]": String(price.id), "line_items[0][quantity]": "1", "metadata[pantara]": k }, account, `${k}:link`);
    return { id: String(l.id), url: String(l.url) };
  },
  async end(account, linkId) { await v1(`/payment_links/${encodeURIComponent(linkId)}`, { active: "false" }, account); },
};

let override: SellerAccounts | null | undefined;
export function setSellerAccountsForTests(p: SellerAccounts | null | undefined) { override = p; }
export function sellerAccounts(): SellerAccounts | null {
  if (override !== undefined) return override;
  return env().RAIL_FIAT === "stripe" ? stripeSellers : null;
}
