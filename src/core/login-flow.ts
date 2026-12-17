// The short-lived state of a provider sign-in, sealed with APP_KEY (AES-256-GCM: unreadable and untouchable by the browser that carries it).
// Two cookies: the flow (state + PKCE verifier, sent only to /api/auth, ten minutes) and, when the provider's account has no Pantara account
// yet, the identity that /join finishes with (sent only to /join, thirty minutes). Neither ever sits in an address (25 T-28).
import { cookies } from "next/headers";
import { generateState, generateCodeVerifier } from "arctic";
import { timingSafeEqual } from "node:crypto";
import { encrypt, decrypt } from "./secret";
import { cookieOptions } from "./session";
import { isProviderId, type ProviderId, type ProviderIdentity } from "./ports/login";

type Sealed<K extends string> = { k: K; exp: number };

export function seal<K extends string, T extends object>(kind: K, payload: T, ttlMs: number, now = Date.now()): string {
  return encrypt(JSON.stringify({ ...payload, k: kind, exp: now + ttlMs }));
}

/** The payload, or null when it is not ours, is another kind, or has run out. */
export function unseal<K extends string, T extends object>(kind: K, blob: string | null | undefined, now = Date.now()): (T & Sealed<K>) | null {
  if (!blob || blob.length > 8000) return null;
  try {
    const v = JSON.parse(decrypt(blob)) as T & Sealed<K>;
    return v && v.k === kind && typeof v.exp === "number" && v.exp > now ? v : null;
  } catch { return null; }
}

export type Flow = { provider: ProviderId; state: string; verifier: string; intent: "signin" | "link"; sessionId: string | null; to: string | null; member: string | null; invite: string | null };
export const FLOW_COOKIE = "pantara.login";
const FLOW_MS = 10 * 60_000;
export const flowCookieOptions = () => ({ ...cookieOptions(), path: "/api/auth", maxAge: FLOW_MS / 1000 });

/** A fresh state and PKCE verifier for one trip to the provider. */
export const flowSecrets = () => ({ state: generateState(), verifier: generateCodeVerifier() });

export async function startFlow(f: Flow) { (await cookies()).set(FLOW_COOKIE, seal("flow", f, FLOW_MS), flowCookieOptions()); }

/** The flow the provider's return belongs to, spent on reading: a state that does not match the cookie's is a forged or replayed return. */
export async function takeFlow(provider: string, state: string | null): Promise<Flow | null> {
  const jar = await cookies();
  const f = unseal<"flow", Flow>("flow", jar.get(FLOW_COOKIE)?.value);
  jar.set(FLOW_COOKIE, "", { ...flowCookieOptions(), maxAge: 0 });
  if (!f || !state || !isProviderId(provider) || f.provider !== provider) return null;
  const a = Buffer.from(f.state), b = Buffer.from(state);
  return a.length === b.length && timingSafeEqual(a, b) ? f : null;
}

/** What an act is handed: the identity, sealed, so an act trusts nothing a form could type (accounts.join, accounts.signInWithProvider). */
const IDENTITY_MS = 30 * 60_000;
export const sealIdentity = (id: ProviderIdentity, now = Date.now()) => seal("identity", id, IDENTITY_MS, now);
export function openIdentity(blob: string | null | undefined, now = Date.now()): ProviderIdentity | null {
  const v = unseal<"identity", ProviderIdentity>("identity", blob, now);
  return v && isProviderId(v.provider) && typeof v.subject === "string" ? { provider: v.provider, subject: v.subject, email: v.email, emailVerified: !!v.emailVerified, name: v.name ?? null, ...(typeof v.picture === "string" ? { picture: v.picture } : {}) } : null;
}

export const JOIN_VIA_COOKIE = "pantara.joinvia";
export const joinViaCookieOptions = () => ({ ...cookieOptions(), path: "/join", maxAge: IDENTITY_MS / 1000 });
export async function setJoinVia(sealed: string) { (await cookies()).set(JOIN_VIA_COOKIE, sealed, joinViaCookieOptions()); }
export async function readJoinVia(): Promise<string | undefined> { return (await cookies()).get(JOIN_VIA_COOKIE)?.value || undefined; }
export async function clearJoinVia() { (await cookies()).set(JOIN_VIA_COOKIE, "", { ...joinViaCookieOptions(), maxAge: 0 }); }
