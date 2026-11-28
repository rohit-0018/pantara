// Identity-check port (design/03 §Identity checks). `manual`: an operator reviews and records the result. `stripe`: Stripe Identity checks a
// person's ID document and a matching selfie (Pantara-Money-Services.pdf: "Stripe Identity … checks a buyer's ID"); its result comes back by
// webhook (verification/events.ts). A company, investor or raiser check needs documents Stripe does not read, so it stays manual either way.
import { env } from "../env";

export type CheckKind = "person" | "entity" | "investor" | "raiser" | "raise_closed";

/** `region` is the investor's (US, UK, EU), so an accredited-investor verifier can be chosen per region (client call 2026-11-24, 57:16: a
 *  third-party provider "the same as AngelList"); until one is chosen the manual reviewer reads the proof. */
export type StartInput = { kind: CheckKind; personId: string; companyId: string | null; email: string; region?: string | null };
export type Started = { providerRef: string | null; href: string | null };

export interface IdentityProvider {
  name: string;
  /** Opens a check with the provider. `href` is where the subject goes next, null when nothing to do. */
  start(input: StartInput): Promise<Started>;
}

export const manualIdentity: IdentityProvider = {
  name: "manual",
  async start() { return { providerRef: null, href: null }; },
};

/** Stripe Identity: a verification session for the person check (document and a matching selfie), its hosted page the next step. */
export const stripeIdentity: IdentityProvider = {
  name: "stripe",
  async start(input) {
    const body = new URLSearchParams({
      type: "document", "options[document][require_matching_selfie]": "true", "options[document][require_live_capture]": "true",
      "metadata[person_id]": input.personId, ...(input.companyId ? { "metadata[company_id]": input.companyId } : {}),
      return_url: `${env().APP_URL.replace(/\/$/, "")}/settings#verification`, "provided_details[email]": input.email,
    });
    const res = await fetch("https://api.stripe.com/v1/identity/verification_sessions", { method: "POST", body, signal: AbortSignal.timeout(15_000),
      headers: { authorization: `Bearer ${env().STRIPE_SECRET_KEY}`, "content-type": "application/x-www-form-urlencoded", "idempotency-key": `idv-${input.personId}-${Math.floor(Date.now() / 60_000)}` } });
    const j = (await res.json().catch(() => ({}))) as { id?: string; url?: string; error?: { message?: string } };
    if (!res.ok || !j.id || !j.url) throw new Error(`Stripe Identity refused the session: ${j.error?.message ?? res.status}`);
    return { providerRef: j.id, href: j.url };
  },
};

let override: IdentityProvider | null = null;
export function setIdentityProviderForTests(p: IdentityProvider | null) { override = p; }

/** The provider for a check of this kind: Stripe for a person when it is switched on, else the manual reviewer. */
export function identityProvider(kind: CheckKind = "person"): IdentityProvider {
  if (override) return override;
  return env().IDENTITY_ADAPTER === "stripe" && kind === "person" ? stripeIdentity : manualIdentity;
}
