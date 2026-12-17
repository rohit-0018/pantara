// Sign-in with a provider (design/07 §Sign-in with a provider). Arctic runs the OAuth exchange; what comes back is read from the OpenID id
// token the provider's token endpoint returned over TLS to our secret, so its claims are checked (issuer, audience, expiry) but its signature
// is not fetched and verified (OpenID Connect Core §3.1.3.7, item 6). A provider is offered only when its id and secret are both set.
import { Google, MicrosoftEntraId, LinkedIn, decodeIdToken } from "arctic";
import { env } from "../env";

export const PROVIDERS = ["google", "microsoft", "linkedin"] as const;
export type ProviderId = (typeof PROVIDERS)[number];
export const PROVIDER_LABEL: Record<ProviderId, string> = { google: "Google", microsoft: "Microsoft", linkedin: "LinkedIn" };
export const isProviderId = (v: string): v is ProviderId => (PROVIDERS as readonly string[]).includes(v);

/** Who the provider says signed in. `emailVerified` is the provider's own word that the address is theirs; nothing is linked without it. */
/** `picture`: the photo address the provider gave (LinkedIn's sign-in, for the name and photo at sign-up, item 80.5); never read for anything else. */
export type ProviderIdentity = { provider: ProviderId; subject: string; email: string | null; emailVerified: boolean; name: string | null; picture?: string | null };

export interface LoginProvider {
  id: ProviderId;
  /** Where the member is sent. `verifier` is the PKCE secret the flow cookie keeps; a provider without PKCE ignores it. */
  authUrl(state: string, verifier: string): URL;
  identify(code: string, verifier: string): Promise<ProviderIdentity>;
}

const SCOPES = ["openid", "email", "profile"];
/** Microsoft's tenant for personal accounts (Outlook.com, Hotmail, Live): Microsoft itself owns and has checked those addresses. */
export const MS_CONSUMER_TENANT = "9188040d-6c67-4c5b-b112-36a304b66dad";

type Claims = Record<string, unknown>;
const str = (v: unknown, max = 255): string | null => (typeof v === "string" && v.trim() && v.length <= max ? v.trim() : null);
const truthy = (v: unknown) => v === true || v === "true" || v === 1 || v === "1";
const looksEmail = (v: string | null) => !!v && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254;

/** The claims every provider must get right before anything is read from the token; throws with the reason (logged, never shown). */
export function identityFromClaims(provider: ProviderId, c: Claims, clientId: string, now = Date.now(), tenant = "common"): ProviderIdentity {
  const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
  if (!aud.includes(clientId)) throw new Error(`${provider}: id token audience is not this app`);
  if (typeof c.exp !== "number" || c.exp * 1000 < now - 60_000) throw new Error(`${provider}: id token expired`);
  const subject = str(c.sub);
  if (!subject) throw new Error(`${provider}: id token has no subject`);
  const iss = typeof c.iss === "string" ? c.iss : "";
  let email = str(c.email, 254)?.toLowerCase() ?? null;
  let emailVerified = false;
  if (provider === "google") {
    if (iss !== "https://accounts.google.com" && iss !== "accounts.google.com") throw new Error("google: wrong issuer");
    emailVerified = truthy(c.email_verified);
  } else if (provider === "microsoft") {
    const m = /^https:\/\/login\.microsoftonline\.com\/([0-9a-f-]{36})\/v2\.0$/.exec(iss);
    const tid = str(c.tid);
    if (!m || m[1] !== tid) throw new Error("microsoft: wrong issuer");
    if (/^[0-9a-f-]{36}$/.test(tenant) && tid !== tenant) throw new Error("microsoft: another tenant");
    if (tenant === "consumers" && tid !== MS_CONSUMER_TENANT) throw new Error("microsoft: not a personal account");
    if (!email && tid === MS_CONSUMER_TENANT) email = str(c.preferred_username, 254)?.toLowerCase() ?? null;
    // a work or school tenant's admin can type any address into `email`, so it counts only when Microsoft says the domain's owner checked it
    // (the optional claim `xms_edov`); a personal account's address is Microsoft's own
    emailVerified = tid === MS_CONSUMER_TENANT || truthy(c.xms_edov);
  } else {
    if (iss !== "https://www.linkedin.com/oauth" && iss !== "https://www.linkedin.com") throw new Error("linkedin: wrong issuer");
    emailVerified = truthy(c.email_verified);
  }
  if (!looksEmail(email)) { email = null; emailVerified = false; }
  const name = str(c.name, 120) ?? (([str(c.given_name, 60), str(c.family_name, 60)].filter(Boolean).join(" ")) || null);
  const pic = str(c.picture, 500);
  return { provider, subject, email, emailVerified, name, ...(pic && /^https:\/\//.test(pic) ? { picture: pic } : {}) };
}

const redirect = (id: ProviderId) => `${env().APP_URL.replace(/\/$/, "")}/api/auth/${id}/callback`;

function arcticProvider(id: ProviderId): LoginProvider | null {
  const e = env();
  if (id === "google" && e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET) {
    const g = new Google(e.GOOGLE_CLIENT_ID, e.GOOGLE_CLIENT_SECRET, redirect(id));
    const cid = e.GOOGLE_CLIENT_ID;
    return {
      id,
      authUrl: (state, verifier) => { const u = g.createAuthorizationURL(state, verifier, SCOPES); u.searchParams.set("prompt", "select_account"); return u; },
      identify: async (code, verifier) => identityFromClaims(id, decodeIdToken((await g.validateAuthorizationCode(code, verifier)).idToken()) as Claims, cid),
    };
  }
  if (id === "microsoft" && e.MICROSOFT_CLIENT_ID && e.MICROSOFT_CLIENT_SECRET) {
    const m = new MicrosoftEntraId(e.MICROSOFT_TENANT, e.MICROSOFT_CLIENT_ID, e.MICROSOFT_CLIENT_SECRET, redirect(id));
    const cid = e.MICROSOFT_CLIENT_ID, tenant = e.MICROSOFT_TENANT;
    return {
      id,
      authUrl: (state, verifier) => { const u = m.createAuthorizationURL(state, verifier, SCOPES); u.searchParams.set("prompt", "select_account"); return u; },
      identify: async (code, verifier) => identityFromClaims(id, decodeIdToken((await m.validateAuthorizationCode(code, verifier)).idToken()) as Claims, cid, Date.now(), tenant),
    };
  }
  if (id === "linkedin" && e.LINKEDIN_CLIENT_ID && e.LINKEDIN_CLIENT_SECRET) {
    const l = new LinkedIn(e.LINKEDIN_CLIENT_ID, e.LINKEDIN_CLIENT_SECRET, redirect(id));
    const cid = e.LINKEDIN_CLIENT_ID;
    return {
      id,
      authUrl: (state) => l.createAuthorizationURL(state, SCOPES), // LinkedIn takes no PKCE; the state cookie alone binds the return
      identify: async (code) => identityFromClaims(id, decodeIdToken((await l.validateAuthorizationCode(code)).idToken()) as Claims, cid),
    };
  }
  return null;
}

/** The journeys' stand-in (LOGIN_TEST_PROVIDER, refused by env() on a host): its "provider" is a form on /api/auth/test-consent, and its
 *  code is the identity typed there. */
export function testProvider(id: ProviderId): LoginProvider {
  return {
    id,
    authUrl: (state) => { const u = new URL(`${env().APP_URL.replace(/\/$/, "")}/api/auth/test-consent`); u.searchParams.set("provider", id); u.searchParams.set("state", state); return u; },
    identify: async (code) => {
      const c = JSON.parse(Buffer.from(code, "base64url").toString("utf8")) as { sub?: string; email?: string; verified?: boolean; name?: string; picture?: string };
      if (!c.sub) throw new Error("test provider: no subject");
      return { provider: id, subject: c.sub, email: c.email?.toLowerCase() ?? null, emailVerified: !!c.verified, name: c.name ?? null, ...(c.picture ? { picture: c.picture } : {}) };
    },
  };
}

let override: Partial<Record<ProviderId, LoginProvider>> | null = null;
/** Tests put fakes here (GUIDELINES §5: fakes, not mocks; never the network). */
export function setLoginProviders(p: Partial<Record<ProviderId, LoginProvider>> | null) { override = p; }

export function loginProvider(id: ProviderId): LoginProvider | null {
  if (override) return override[id] ?? null;
  if (env().LOGIN_TEST_PROVIDER) return testProvider(id);
  return arcticProvider(id);
}

/** The providers this host offers, in the order the buttons stand. */
export function offeredProviders(): ProviderId[] {
  return PROVIDERS.filter((id) => loginProvider(id) !== null);
}
