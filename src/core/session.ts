// Sessions are rows; ending one ends it everywhere at once (SPEC §Account · U1). No validity cache.
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { db, type Tx } from "./db/client";
import { sha256, ipHash } from "./secret";
import { uuidv7, token as mintToken } from "./ids";
import { SESSION_COOKIE } from "./public-routes";
import { env } from "./env";
import { Refused } from "./errors";
import { countryOfIp } from "./geo";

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
  settings: { timezone: string; currency: string; dateFormat: string; /** Best quality for websites and designs; unset reads as on */ bestQuality?: boolean };
  termsAcceptedVersionId: string | null;
  /** The company this device was moved off when its person was removed from it or left it, until they say they have read it (27 P-2). */
  movedFrom?: string | null;
};

export type DeviceInfo = { ua: string; ip: string | null; country: string | null };

/** The device, coarse: browser and system, never the version or the model (design/07: nothing that identifies a person). */
export function deviceLabel(ua: string): string {
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /CrOS/.test(ua) ? "ChromeOS" : /Mac OS/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "Unknown";
  const br = /Edg[A-Za-z]*\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox\/|FxiOS\//.test(ua) ? "Firefox" : /Chrome\/|CriOS\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  return `${br} on ${os}`;
}

/** Where a session began, coarse enough to tell two devices apart and never enough to find a person (SPEC §Settings · 3, design/07):
 *  an IPv4 address keeps its first two octets ("82.13.x.x"), an IPv6 one its /32 ("2a00:23c5::/32"); anything else is nothing. */
export function coarseNetwork(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const a = ip.trim().replace(/^\[|\](?::\d+)?$/g, "").replace(/^::ffff:(?=\d+\.)/i, "");
  const v4 = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}(?::\d+)?$/.exec(a);
  if (v4) return Number(v4[1]) <= 255 && Number(v4[2]) <= 255 ? `${Number(v4[1])}.${Number(v4[2])}.x.x` : null;
  if (!/^[0-9a-f:]+$/i.test(a) || !a.includes(":") || (a.match(/::/g) ?? []).length > 1) return null;
  const [head = "", tail] = a.split("::");
  const front = head ? head.split(":") : [];
  const back = tail === undefined ? [] : tail ? tail.split(":") : [];
  const groups = tail === undefined ? front : [...front, ...Array(Math.max(0, 8 - front.length - back.length)).fill("0"), ...back];
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/i.test(g))) return null;
  return `${groups.slice(0, 2).map((g) => g.toLowerCase().replace(/^0+(?=.)/, "")).join(":")}::/32`;
}

/** A CDN's two-letter country, or nothing: "XX" is Cloudflare's unknown and "T1" its Tor exit. */
export function countryCode(raw: string | null | undefined): string | null {
  const c = raw?.trim().toUpperCase() ?? "";
  return /^[A-Z]{2}$/.test(c) && c !== "XX" ? c : null;
}

/** "United Kingdom" for "GB"; the code itself when the runtime has no name for it. */
export function countryName(code: string | null | undefined): string | null {
  if (!code) return null;
  try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code; } catch { return code; }
}

const suspendedSays = (reason: string | null) => `This account is suspended: ${(reason ?? "").replace(/[.!?]+$/, "")}. If you think this is wrong, write to support from Help.`;
/** Why this device's session ended, when an operator suspended its person: the sign-in page says so at once (QA 2026-12-11). */
export async function suspendedFor(rawToken: string | undefined | null): Promise<string | null> {
  if (!rawToken) return null;
  const row = await db().selectFrom("sessions as s").innerJoin("persons as p", "p.id", "s.person_id").select("p.suspended_reason")
    .where("s.token_hash", "=", sha256(rawToken)).where("p.suspended_at", "is not", null).executeTakeFirst();
  return row ? suspendedSays(row.suspended_reason) : null;
}
export async function suspendedHere(): Promise<string | null> { return suspendedFor((await cookies()).get(SESSION_COOKIE)?.value); }

/** Open a session row for a person; returns the raw token for the cookie. */
export async function openSession(t: Tx, personId: string, companyId: string | null, device: DeviceInfo): Promise<{ token: string; sessionId: string }> {
  // the one door every sign-in passes: a password, a code, a provider (status report 2026-12-11, B11). The proof was given, so the reason is said
  const stopped = await t.selectFrom("persons").select("suspended_reason").where("id", "=", personId).where("suspended_at", "is not", null).executeTakeFirst();
  if (stopped) throw new Refused(suspendedSays(stopped.suspended_reason), "suspended", { href: "/help#reach" });
  const token = mintToken(32);
  const id = uuidv7();
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await t.insertInto("sessions").values({
    id, person_id: personId, company_id: companyId, token_hash: sha256(token),
    device_label: deviceLabel(device.ua), ua: device.ua.slice(0, 300), ip_hash: ipHash(device.ip), network: coarseNetwork(device.ip), country: countryCode(device.country),
    expires_at: expires,
  }).execute();
  return { token, sessionId: id };
}

export async function revokeSession(t: Tx, sessionId: string, reason: string) {
  await t.updateTable("sessions").set({ revoked_at: new Date(), revoked_reason: reason, place_lat: null, place_lon: null, place_accuracy_m: null, place_at: null })
    .where("id", "=", sessionId).where("revoked_at", "is", null).execute();
}

export async function revokeAllSessions(t: Tx, personId: string, reason: string, except?: string) {
  let q = t.updateTable("sessions").set({ revoked_at: new Date(), revoked_reason: reason, place_lat: null, place_lon: null, place_accuracy_m: null, place_at: null })
    .where("person_id", "=", personId).where("revoked_at", "is", null);
  if (except) q = q.where("id", "<>", except);
  await q.execute();
}

/** A person removed from one company loses that company only (SPEC §People · U4): a device acting as it moves to the next company
 *  they are still on, and is signed out only when nothing is left to act as. A moved device remembers the company, so its next page
 *  says which one it acts as now (27 P-2). `keep`: the person left by choice, so a device with nothing left stays signed in, on no company. */
export async function revokeCompanySessions(t: Tx, personId: string, companyId: string, reason: string, opts: { keep?: boolean } = {}) {
  const next = await t.selectFrom("memberships as m").innerJoin("companies as c", "c.id", "m.company_id").select("m.company_id")
    .where("m.person_id", "=", personId).where("m.company_id", "<>", companyId).where("m.removed_at", "is", null).where("c.state", "in", ["active", "restricted"])
    .orderBy("m.created_at").limit(1).executeTakeFirst();
  const q = t.updateTable("sessions").where("person_id", "=", personId).where("company_id", "=", companyId).where("revoked_at", "is", null);
  if (next) await q.set({ company_id: next.company_id, moved_from_company_id: companyId }).execute();
  else if (opts.keep) await q.set({ company_id: null, moved_from_company_id: companyId }).execute();
  else await q.set({ company_id: null, revoked_at: new Date(), revoked_reason: reason }).execute();
}

/** The cookie goes over plain HTTP only to a local address: judged from APP_URL, not APP_ENV, which defaults to "local" and so left a deploy
 *  that forgot it sending the session without Secure (25 I-7). The name stays (no __Host- prefix): it would need Secure on localhost too. */
export const insecureLocal = (appUrl: string) => /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(appUrl);

export function cookieOptions() {
  return {
    httpOnly: true, sameSite: "lax" as const, path: "/",
    secure: !insecureLocal(env().APP_URL),
    maxAge: SESSION_DAYS * 86400,
  };
}

export async function setSessionCookie(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions());
}

export async function clearSessionCookie() {
  (await cookies()).set(SESSION_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
}

/** The half-signed-in state between the password and the second factor rides in an httpOnly cookie that lives five minutes and is sent
 *  only to /enter: never in the address, where history, logs and the Referer header would keep it (SPEC L555; 25 T-28). */
export const SECOND_COOKIE = "pantara.second";
export const secondCookieOptions = () => ({ ...cookieOptions(), path: "/enter", maxAge: 5 * 60 });
export async function setSecondTicket(ticket: string) { (await cookies()).set(SECOND_COOKIE, ticket, secondCookieOptions()); }
export async function readSecondTicket(): Promise<string | undefined> { return (await cookies()).get(SECOND_COOKIE)?.value || undefined; }
export async function clearSecondTicket() { (await cookies()).set(SECOND_COOKIE, "", { ...secondCookieOptions(), maxAge: 0 }); }

type HeaderBag = { get(name: string): string | null };

// Cloudflare's published edge ranges (cloudflare.com/ips), checked 2026-11-10
const CF_V4 = ["173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18", "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20",
  "197.234.240.0/22", "198.41.128.0/17", "162.158.0.0/15", "104.16.0.0/13", "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22"].map((c) => { const [a, b] = c.split("/"); return [v4(a!)!, Number(b)] as const; });
const CF_V6 = [["2400:cb00", 32], ["2606:4700", 32], ["2803:f800", 32], ["2405:b500", 32], ["2405:8100", 32], ["2a06:98c0", 29], ["2c0f:f248", 32]] as const;
function v4(ip: string): number | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip.replace(/^::ffff:/, ""));
  return m ? m.slice(1).reduce((n, x) => n * 256 + Number(x), 0) : null;
}
/** Whether an address is one of Cloudflare's edges. IPv6 is compared on its first 32 bits (every range above is /32, but 2a06:98c0::/29). */
export function cloudflareEdge(ip: string): boolean {
  const n = v4(ip);
  if (n !== null) return CF_V4.some(([base, bits]) => Math.floor(n / 2 ** (32 - bits)) === Math.floor(base / 2 ** (32 - bits)));
  const parts = ip.toLowerCase().split(":");
  if (parts.length < 3) return false;
  const top = (parseInt(parts[0] || "0", 16) * 65536 + parseInt(parts[1] || "0", 16)) >>> 0;
  return CF_V6.some(([pre, bits]) => { const [a, b] = pre.split(":"); const base = (parseInt(a!, 16) * 65536 + parseInt(b!, 16)) >>> 0; return top >>> (32 - bits) === base >>> (32 - bits); });
}

/** The device and, only from the proxy TRUST_PROXY names, the client address and country; anywhere else those headers could be typed
 *  by the caller, so they are not read at all. */
export function deviceFromHeaders(h: HeaderBag, mode: "off" | "vercel" | "forwarded", countryHeader = env().COUNTRY_HEADER): DeviceInfo {
  const ua = h.get("user-agent") ?? "";
  if (mode === "vercel" && h.get("x-vercel-id")) return { ua, ip: h.get("x-real-ip") ?? null, country: countryFrom(h, mode) };
  if (mode === "forwarded") {
    // the hop our proxy appended is the rightmost; anything left of it was typed by the caller (review 2026-10-17 S6)
    const hops = (h.get("x-forwarded-for") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    // Render's own host sits behind Cloudflare, so its appended hop is a Cloudflare edge (172.68.x, 162.158.x): the hop that edge appended
    // before it is the client. Only Cloudflare's published ranges are skipped, so a caller still cannot pick its own address (audit 2026-11-10, bug 8)
    while (hops.length > 1 && cloudflareEdge(hops.at(-1)!)) hops.pop();
    const ip = hops.at(-1) || h.get("x-real-ip") || null;
    // whichever CDN sits in front names the country; Render itself sends none, so the trusted address is looked up here (core/geo.ts)
    return { ua, ip, country: countryFrom(h, mode, countryHeader) ?? countryOfIp(ip) };
  }
  return { ua, ip: null, country: null };
}

export async function deviceFromRequest(): Promise<DeviceInfo> {
  return deviceFromHeaders(await headers(), env().TRUST_PROXY);
}

/** Who a rate limit counts for a request: the person, else the client address only the trusted proxy may name, else one shared "guest"
 *  bucket. A header the caller types cannot mint a fresh bucket per request (26 Q-19). */
export function rateSubject(personId: string | null | undefined, h: HeaderBag): string {
  return personId || deviceFromHeaders(h, env().TRUST_PROXY).ip || "guest";
}

/** The viewer's country as two letters, from the edge in front of the app, and only when TRUST_PROXY says one is there: Vercel's header,
 *  or behind a forwarding proxy Cloudflare's, CloudFront's or a plain X-Country-Code (Render adds none of its own, so a record read
 *  "country unknown" for every view there, walkthrough B9). A country is all that is kept; never an address. */
export function countryFrom(h: Pick<Headers, "get">, mode = env().TRUST_PROXY, header = env().COUNTRY_HEADER): string | null {
  const raw = mode === "vercel" ? (h.get("x-vercel-id") ? h.get("x-vercel-ip-country") : null)
    : mode === "forwarded" ? (header ? h.get(header) : null) // only the header the host's own edge sets; any other could be typed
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
    .leftJoin("companies as mc", "mc.id", "s.moved_from_company_id")
    .select([
      "s.id as session_id", "s.company_id", "s.last_seen_at", "s.created_at as session_created",
      "p.id as person_id", "p.email", "p.name as person_name", "p.verified_at", "p.is_operator", "p.state as person_state", "p.suspended_at",
      "p.timezone", "p.currency", "p.date_format", "p.best_quality",
      "c.handle as company_handle", "c.name as company_name", "c.kind as company_kind", "c.state as company_state", "c.state_reason as company_state_reason",
      "m.role", "mc.name as moved_from_name",
    ])
    .where("s.token_hash", "=", sha256(rawToken))
    .where("s.revoked_at", "is", null)
    .where("s.expires_at", ">", now)
    .executeTakeFirst();
  if (!row) return null;
  if (row.person_state === "deleted" || row.suspended_at) return null;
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
    settings: { timezone: row.timezone, currency: row.currency, dateFormat: row.date_format, bestQuality: row.best_quality },
    termsAcceptedVersionId: terms?.terms_version_id ?? null,
    movedFrom: row.moved_from_name ?? null,
  };
}

/** A member as a background job acts for them, after they asked for it and left (jobs that wait on Pantara AI, design/35): from their seat on the
 *  company, never a session. Null once the person is gone or suspended, or no longer holds a seat there, so nothing is done in their name. */
export async function actorForSeat(personId: string, companyId: string): Promise<Actor | null> {
  const row = await db().selectFrom("persons as p")
    .innerJoin("memberships as m", (j) => j.onRef("m.person_id", "=", "p.id").on("m.company_id", "=", companyId).on("m.removed_at", "is", null))
    .innerJoin("companies as c", "c.id", "m.company_id")
    .select([
      "p.id as person_id", "p.email", "p.name as person_name", "p.verified_at", "p.is_operator", "p.state as person_state", "p.suspended_at",
      "p.timezone", "p.currency", "p.date_format", "p.best_quality",
      "c.id as company_id", "c.handle as company_handle", "c.name as company_name", "c.kind as company_kind", "c.state as company_state", "c.state_reason as company_state_reason", "m.role",
    ])
    .where("p.id", "=", personId).executeTakeFirst();
  if (!row || row.person_state === "deleted" || row.suspended_at) return null;
  const terms = await db().selectFrom("terms_acceptances").select("terms_version_id").where("person_id", "=", personId).orderBy("at", "desc").limit(1).executeTakeFirst();
  return {
    personId: row.person_id, email: row.email, personName: row.person_name, verified: row.verified_at !== null, operator: row.is_operator, sessionId: "",
    companyId: row.company_id, companyHandle: row.company_handle, companyName: row.company_name, companyKind: row.company_kind, companyState: row.company_state, companyStateReason: row.company_state_reason,
    role: (row.role as Role | null) ?? null,
    settings: { timezone: row.timezone, currency: row.currency, dateFormat: row.date_format, bestQuality: row.best_quality },
    termsAcceptedVersionId: terms?.terms_version_id ?? null,
  };
}

/** The viewer of the current request (server components, actions, route handlers); one lookup per request. */
export const viewer = cache(async (): Promise<Actor | null> => {
  const c = await cookies();
  return actorForToken(c.get(SESSION_COOKIE)?.value);
});
