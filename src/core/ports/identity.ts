// Identity-check port (design/03 §Identity checks). `manual` is the month-one adapter: an
// operator reviews and records the result; a hosted provider is a one-file addition.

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

let override: IdentityProvider | null = null;
export function setIdentityProviderForTests(p: IdentityProvider | null) { override = p; }

export function identityProvider(): IdentityProvider {
  if (override) return override;
  return manualIdentity; // "manual" is the only IDENTITY_ADAPTER env.ts accepts (26 Q-8)
}
