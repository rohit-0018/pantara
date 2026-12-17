// Reads for the accounts module.
import { cache } from "react";
import { db } from "@/core/db/client";
import { hasPassword } from "@/core/secret";
import { currentMaterialTerms } from "@/core/act";
import { termsNow } from "@/core/terms";
import { planFor } from "@/core/plans";
import { cookies } from "next/headers";
import { env } from "@/core/env";
import { TOUR_COOKIE, TOUR_SEEN } from "./tour-cookie";
import { tourIsDue } from "./ui/tour/steps";

export async function sessionsFor(personId: string, currentSessionId: string) {
  const rows = await db().selectFrom("sessions").select(["id", "device_label", "network", "country", "created_at", "last_seen_at", "company_id", "place_lat", "place_lon", "place_accuracy_m", "place_at"])
    .where("person_id", "=", personId).where("revoked_at", "is", null).where("expires_at", ">", new Date())
    .orderBy("last_seen_at", "desc").execute();
  return rows.map((r) => ({ ...r, current: r.id === currentSessionId }));
}

/** One page of a person's live sessions, this device first and then by last seen: every session is listed somewhere and can be ended
 *  alone, not only the newest six (27 P-4). `page` is 1-based and clamped to the pages there are. */
export function sessionPage<T extends { current: boolean; last_seen_at: Date | string }>(rows: T[], page: number | undefined, size = 10) {
  const sorted = [...rows].sort((a, z) => Number(z.current) - Number(a.current) || +new Date(z.last_seen_at) - +new Date(a.last_seen_at));
  const pages = Math.max(1, Math.ceil(sorted.length / size));
  const at = Math.min(pages, Math.max(1, Math.floor(page ?? 1)));
  return { rows: sorted.slice((at - 1) * size, at * size), page: at, pages, total: sorted.length, from: sorted.length ? (at - 1) * size + 1 : 0, to: Math.min(at * size, sorted.length) };
}

/** The plan the person acts under, for "Browse privately" (Plans p2 "BEING SEEN"): its name and whether it includes it. */
export async function browsePlanOf(companyId: string | null) {
  if (!companyId) return null;
  const p = await planFor(db(), companyId);
  return { name: p.name, allowed: p.features.browse_private, whileSeen: p.features.views_while_private };
}

export async function settingsFor(personId: string) {
  const { password_hash, ...p } = await db().selectFrom("persons").select(["email", "email_pending", "name", "headline", "bio", "picture", "timezone", "currency", "date_format", "contact_rule", "browse_mode", "country", "contract_law", "totp_enabled_at", "state", "verified_at", "password_hash"])
    .where("id", "=", personId).executeTakeFirstOrThrow();
  const has_password = hasPassword(password_hash); // the hash itself never leaves this function
  const consents = await db().selectFrom("consents").select(["key", "allowed"]).where("person_id", "=", personId).execute();
  const links = await db().selectFrom("social_links").select(["id", "kind", "url", "company_id"]).where("person_id", "=", personId).execute();
  return { ...p, has_password, consents: Object.fromEntries(consents.map((c) => [c.key, c.allowed])), links };
}

/** The provider accounts that sign this person in (design/07 §Sign-in with a provider): their own, so no visibility rule beyond the id. */
export async function loginLinksOf(personId: string) {
  return db().selectFrom("login_links").select(["provider", "email", "created_at", "last_used_at"]).where("person_id", "=", personId).orderBy("created_at").execute();
}

/** How many recovery codes are still unused (25 T-29). */
export async function recoveryCodesLeft(personId: string): Promise<number> {
  const r = await db().selectFrom("recovery_codes").select((eb) => eb.fn.countAll<number>().as("n")).where("person_id", "=", personId).where("used_at", "is", null).executeTakeFirstOrThrow();
  return Number(r.n);
}

/** When the questions after joining were finished or skipped; null while they are still waiting (0049). */
export async function onboardedAt(personId: string): Promise<Date | null> {
  return (await db().selectFrom("persons").select("onboarded_at").where("id", "=", personId).executeTakeFirst())?.onboarded_at ?? null;
}

/** The person's own social card, whole (Settings): every item, its audience and whether it is posted. null when never saved. */
export async function socialCardOf(personId: string) {
  return (await db().selectFrom("social_cards").select(["line", "hobbies", "causes", "charities", "goals", "place", "shown", "posted_at", "updated_at"]).where("person_id", "=", personId).executeTakeFirst()) ?? null;
}

export async function socialLinksOf(companyId: string | null, personId: string) {
  return db().selectFrom("social_links").select(["id", "kind", "url", "company_id", "person_id"])
    .where((eb) => eb.or([...(companyId ? [eb("company_id", "=", companyId)] : []), eb("person_id", "=", personId)])).orderBy("created_at").execute();
}

/** Kept for the request (React cache): the frame and /settings ask the same (25 F-12). */
export const companiesOf = cache(async (personId: string) => {
  return db().selectFrom("memberships").innerJoin("companies", "companies.id", "memberships.company_id")
    .select(["companies.id", "companies.handle", "companies.name", "companies.state", "companies.state_reason", "companies.kind", "memberships.role"])
    .where("memberships.person_id", "=", personId).where("memberships.removed_at", "is", null).orderBy("memberships.created_at").execute();
});

/** The newest published version of a kind, from the act gate's own cached read so the two never disagree (25 F-12, 26 Q-14). */
export async function termsCurrent(kind: "terms" | "data_policy" = "terms") {
  return (await termsNow())[kind] ?? undefined;
}

/** Kept for the request (React cache): the frame and /settings ask the same (25 F-12). */
export const termsStatus = cache(async (personId: string) => {
  const [current, accepted, gate] = await Promise.all([termsCurrent("terms"),
    db().selectFrom("terms_acceptances").innerJoin("terms_versions", "terms_versions.id", "terms_acceptances.terms_version_id")
      .select(["terms_versions.id", "terms_versions.version", "terms_versions.published_at", "terms_acceptances.at"]).where("person_id", "=", personId).where("terms_versions.kind", "=", "terms")
      .orderBy("terms_acceptances.at", "desc").limit(1).executeTakeFirst(),
    // the same rule as the act gate (core/act.ts), from the act gate's own 30 s read: the latest material version, satisfied by any version published at or after it
    currentMaterialTerms()]);
  const mustReaccept = !!current && !!gate && !(accepted && (accepted.id === gate.id || accepted.published_at >= gate.at));
  return { current, accepted, mustReaccept };
});

export async function exportStatus(personId: string) {
  return db().selectFrom("data_exports").select(["id", "state", "file_id", "requested_at", "done_at", "error"]).where("person_id", "=", personId).orderBy("requested_at", "desc").limit(1).executeTakeFirst();
}

export async function deletionStatus(personId: string) {
  return db().selectFrom("deletion_requests").select(["id", "state", "scheduled_for"]).where("person_id", "=", personId).where("state", "=", "scheduled").executeTakeFirst();
}

/** The last verification code queued for this address, for a test host that sends no mail (the verify page shows it). Production never asks. */
export async function latestCodeFor(email: string, personId: string): Promise<string | null> {
  const row = await db().selectFrom("mail_outbox").select("data").where("to_email", "=", email).where("template", "=", "verify-code").orderBy("created_at", "desc").executeTakeFirst();
  const d = row?.data as { code?: unknown; personId?: unknown } | null;
  return typeof d?.code === "string" && d.personId === personId ? d.code : null; // never another account's code for the same address
}

/** The newest confirmation code's id: a new code starts the code form afresh. */
export async function latestVerifyCodeId(personId: string): Promise<string> {
  const row = await db().selectFrom("email_codes").select("id").where("person_id", "=", personId).where("purpose", "=", "verify").orderBy("created_at", "desc").limit(1).executeTakeFirst();
  return row?.id ?? "none";
}

/** The address the person's newest confirmation code went to: their own, or the one they corrected it to on the verify page. */
export async function verifyTargetFor(personId: string, email: string): Promise<string> {
  const row = await db().selectFrom("email_codes").select("target_email").where("person_id", "=", personId).where("purpose", "=", "verify").orderBy("created_at", "desc").limit(1).executeTakeFirst();
  return row?.target_email ?? email;
}

/** What the person said they came for at sign-up (0054), or nothing yet. */
export async function preferencesOf(personId: string) {
  const r = await db().selectFrom("onboarding_preferences").selectAll().where("person_id", "=", personId).executeTakeFirst();
  return r ? { ...r, min_job_minor: r.min_job_minor === null ? null : BigInt(r.min_job_minor), monthly_budget_minor: r.monthly_budget_minor === null ? null : BigInt(r.monthly_budget_minor) } : null;
}

/** A person's own links and what Pantara AI drafted from them (client checklist, items 80.5 and 81): for their own sign-up and Settings. */
export async function linksOf(personId: string) {
  const [links, lines] = await Promise.all([
    db().selectFrom("person_links").select(["kind", "url", "read_at", "read_problem"]).where("person_id", "=", personId).execute(),
    db().selectFrom("imported_lines").select(["id", "part", "body", "source_kind", "source_url", "said_by_them", "confirm_hint", "state"]).where("person_id", "=", personId).where("state", "!=", "dropped").orderBy("created_at", "desc").limit(20).execute(),
  ]);
  return { links, lines };
}

/** Whether the person has asked to join a company (0053): with no company of their own, that counts as answering "who". */
export async function askedToJoin(personId: string) {
  return !!(await db().selectFrom("join_requests").select("id").where("person_id", "=", personId).executeTakeFirst());
}

/** What onboarding asked a person about themselves (Kirill 2026-10-21, stage 3); their own row only. */
export async function detailsOf(personId: string) {
  return db().selectFrom("persons").select(["country", "contract_law", "currency", "timezone", "headline", "handle"]).where("id", "=", personId).executeTakeFirstOrThrow();
}

/** The tour has been offered to this person once (acts/tour seeTour), on any device. */
export async function tourSeen(personId: string): Promise<boolean> {
  return !!(await db().selectFrom("events").select("id").where("subject_type", "=", "person").where("subject_id", "=", personId).where("name", "=", TOUR_SEEN).executeTakeFirst());
}

/** Whether the tour offers itself on this visit (./ui/tour): once, to a member who has just finished joining, and never again after it was
 *  offered (the user, 2026-12-15: "only for first time users just after login ... it shouldn't pop up for that user again"). The cookie
 *  is read first and the join date next, so a member who is done or who joined long ago costs no event read. */
export async function tourDue(personId: string): Promise<boolean> {
  // the journeys walk the pages as members who have just joined: the tour offering itself would cover what they press (?tour=1 still runs it)
  if (env().APP_ENV === "test") return false;
  const seen = (await cookies()).get(TOUR_COOKIE)?.value;
  if (!tourIsDue(await onboardedAt(personId), seen)) return false;
  return !(await tourSeen(personId));
}
