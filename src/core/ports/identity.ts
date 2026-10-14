// Identity-check port (design/03 §Identity checks). `manual` is the month-one adapter: an
// operator reviews and records the result; a hosted provider is a one-file addition.
import { env } from "../env";

export type CheckKind = "person" | "entity" | "investor";

export type StartInput = { kind: CheckKind; personId: string; companyId: string | null; email: string };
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
  const adapter = env().IDENTITY_ADAPTER;
  if (adapter === "manual") return manualIdentity;
  throw new Error(`${adapter} identity adapter is not wired yet; set IDENTITY_ADAPTER=manual`);
}
