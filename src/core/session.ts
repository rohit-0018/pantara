// Sessions are rows; ending one ends it everywhere at once (SPEC §Account · U1). No validity cache.
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { db, type Tx } from "./db/client";
import { sha256, ipHash } from "./secret";
import { uuidv7, token as mintToken } from "./ids";
import { SESSION_COOKIE } from "./public-routes";
import { env } from "./env";

export const SESSION_DAYS = 30;
export const SESSION_ABSOLUTE_DAYS = 90;

export type Role = "owner" | "manager" | "viewer";

export type Actor = {
  personId: string;
  email: string;
  personName: string | null;
  verified: boolean;
  operator: boolean;
  sessionId: string;
  companyId: string | null;
  companyHandle: string | null;
  companyName: string | null;
  /** "company" or "individual": an individual's account is spoken of as "you", never as a company with an owner */
  companyKind?: string | null;
  companyState: string | null;
  companyStateReason: string | null;
  role: Role | null;
  settings: { timezone: string; currency: string; dateFormat: string };
  termsAcceptedVersionId: string | null;
};

export type DeviceInfo = { ua: string; ip: string | null; country: string | null };

function label(ua: string): string {
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "Unknown";
  const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /Firefox\//.test(ua) ? "Firefox" : "Browser";
  return `${br} on ${os}`;
}

/** Open a session row for a person; returns the raw token for the cookie. */
export async function openSession(t: Tx, personId: string, companyId: string | null, device: DeviceInfo): Promise<{ token: string; sessionId: string }> {
  const token = mintToken(32);
  const id = uuidv7();
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await t.insertInto("sessions").values({
    id, person_id: personId, company_id: companyId, token_hash: sha256(token),
    device_label: label(device.ua), ua: device.ua.slice(0, 300), ip_hash: ipHash(device.ip), country: device.country,
    expires_at: expires,
  }).execute();
  return { token, sessionId: id };
}

export async function revokeSession(t: Tx, sessionId: string, reason: string) {
  await t.updateTable("sessions").set({ revoked_at: new Date(), revoked_reason: reason })
    .where("id", "=", sessionId).where("revoked_at", "is", null).execute();
}

export async function revokeAllSessions(t: Tx, personId: string, reason: string, except?: string) {
  let q = t.updateTable("sessions").set({ revoked_at: new Date(), revoked_reason: reason })
    .where("person_id", "=", personId).where("revoked_at", "is", null);
  if (except) q = q.where("id", "<>", except);
  await q.execute();
}

export async function revokeCompanySessions(t: Tx, personId: string, companyId: string, reason: string) {
  await t.updateTable("sessions").set({ company_id: null, revoked_at: new Date(), revoked_reason: reason })
    .where("person_id", "=", personId).where("company_id", "=", companyId).where("revoked_at", "is", null).execute();
}

export function cookieOptions() {
  return {
    httpOnly: true, sameSite: "lax" as const, path: "/",
    secure: env().APP_ENV !== "local" && env().APP_ENV !== "test",
    maxAge: SESSION_DAYS * 86400,
  };
}

export async function setSessionCookie(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions());
}

export async function clearSessionCookie() {
  (await cookies()).set(SESSION_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
}

export async function deviceFromRequest(): Promise<DeviceInfo> {
  const h = await headers();
  // the client address is believed only from the proxy TRUST_PROXY names; anywhere else the header could be typed by the caller
  const mode = env().TRUST_PROXY;
  const vercel = mode === "vercel" && !!h.get("x-vercel-id");
  const forwarded = mode === "forwarded" ? (h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")) ?? null : null;
  const ip = vercel ? h.get("x-real-ip") ?? null : forwarded;
  return { ua: h.get("user-agent") ?? "", ip, country: countryFrom(h) };
}

/** The viewer's country as two letters, from the edge in front of the app, and only when TRUST_PROXY says one is there: Vercel's header,
 *  or behind a forwarding proxy Cloudflare's, CloudFront's or a plain X-Country-Code (Render adds none of its own, so a record read
 *  "country unknown" for every view there, walkthrough B9). A country is all that is kept; never an address. */
export function countryFrom(h: Pick<Headers, "get">, mode = env().TRUST_PROXY): string | null {
  const raw = mode === "vercel" ? (h.get("x-vercel-id") ? h.get("x-vercel-ip-country") : null)
    : mode === "forwarded" ? h.get("cf-ipcountry") ?? h.get("cloudfront-viewer-country") ?? h.get("x-country-code")
    : null;
  const c = raw?.trim().toUpperCase() ?? "";
  return /^[A-Z]{2}$/.test(c) && c !== "XX" && c !== "T1" ? c : null; // XX: unknown, T1: Tor (Cloudflare)
}

/** Resolve the actor for a raw token. Touches last_seen_at at most once a minute. */
export async function actorForToken(rawToken: string | undefined | null): Promise<Actor | null> {
  if (!rawToken) return null;
  const now = new Date();
  const row = await db().selectFrom("sessions as s")
    .innerJoin("persons as p", "p.id", "s.person_id")
    .leftJoin("companies as c", "c.id", "s.company_id")
    .leftJoin("memberships as m", (j) => j.onRef("m.person_id", "=", "p.id").onRef("m.company_id", "=", "s.company_id").on("m.removed_at", "is", null))
    .select([
      "s.id as session_id", "s.company_id", "s.last_seen_at", "s.created_at as session_created",
      "p.id as person_id", "p.email", "p.name as person_name", "p.verified_at", "p.is_operator", "p.state as person_state",
      "p.timezone", "p.currency", "p.date_format",
      "c.handle as company_handle", "c.name as company_name", "c.kind as company_kind", "c.state as company_state", "c.state_reason as company_state_reason",
      "m.role",
    ])
    .where("s.token_hash", "=", sha256(rawToken))
    .where("s.revoked_at", "is", null)
    .where("s.expires_at", ">", now)
    .executeTakeFirst();
  if (!row) return null;
  if (row.person_state === "deleted") return null;
  const age = now.getTime() - new Date(row.session_created).getTime();
  if (age > SESSION_ABSOLUTE_DAYS * 86400_000) return null;
  if (now.getTime() - new Date(row.last_seen_at).getTime() > 60_000) {
    await db().updateTable("sessions").set({ last_seen_at: now, expires_at: new Date(now.getTime() + SESSION_DAYS * 86400_000) })
      .where("id", "=", row.session_id).execute();
  }
  const terms = await db().selectFrom("terms_acceptances").select("terms_version_id")
    .where("person_id", "=", row.person_id).orderBy("at", "desc").limit(1).executeTakeFirst();
  return {
    personId: row.person_id, email: row.email, personName: row.person_name,
    verified: row.verified_at !== null, operator: row.is_operator, sessionId: row.session_id,
    companyId: row.company_id, companyHandle: row.company_handle, companyName: row.company_name, companyKind: row.company_kind, companyState: row.company_state, companyStateReason: row.company_state_reason,
    role: (row.role as Role | null) ?? null,
    settings: { timezone: row.timezone, currency: row.currency, dateFormat: row.date_format },
    termsAcceptedVersionId: terms?.terms_version_id ?? null,
  };
}

/** The viewer of the current request (server components, actions, route handlers); one lookup per request. */
export const viewer = cache(async (): Promise<Actor | null> => {
  const c = await cookies();
  return actorForToken(c.get(SESSION_COOKIE)?.value);
});
