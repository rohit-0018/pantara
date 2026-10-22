import { cache } from "react";
import { db } from "@/core/db/client";
import { handleVerdict, handleSuggestions } from "./names";

export async function membersOf(companyId: string) {
  return db().selectFrom("memberships").innerJoin("persons", "persons.id", "memberships.person_id")
    .select(["memberships.id", "memberships.person_id", "memberships.role", "memberships.created_at", "persons.email", "persons.name"])
    .where("memberships.company_id", "=", companyId).where("memberships.removed_at", "is", null).orderBy("memberships.created_at").execute();
}

export async function openInvitesOf(companyId: string) {
  return db().selectFrom("member_invites").select(["id", "email", "role", "expires_at", "created_at"])
    .where("company_id", "=", companyId).where("accepted_at", "is", null).where("withdrawn_at", "is", null).where("expires_at", ">", new Date()).execute();
}

export async function companyById(id: string) {
  return db().selectFrom("companies").selectAll().where("id", "=", id).executeTakeFirst();
}

/** A company by its handle, or by one it used to have. Kept for the request (React cache) (25 F-11). */
export const companyByHandle = cache(async (handle: string) => {
  const c = await db().selectFrom("companies").selectAll().where("handle", "=", handle).executeTakeFirst();
  if (c) return { company: c, redirectedFrom: null };
  const h = await db().selectFrom("handle_history").select("company_id").where("old_handle", "=", handle).executeTakeFirst();
  if (!h) return null;
  const company = await db().selectFrom("companies").selectAll().where("id", "=", h.company_id).executeTakeFirstOrThrow();
  return { company, redirectedFrom: handle };
});

export async function fieldsOf(companyId: string) {
  const rows = await db().selectFrom("company_fields").select(["field_id", "kind"]).where("company_id", "=", companyId).execute();
  return { worked: rows.filter((r) => r.kind === "worked").map((r) => r.field_id), wanted: rows.filter((r) => r.kind === "wanted").map((r) => r.field_id) };
}

export async function allFields() {
  return db().selectFrom("fields").selectAll().orderBy("position").execute();
}

/** Who did what on this company, from the event log (SPEC §People · 5). */
export async function whoDid(companyId: string, limit = 50) {
  return db().selectFrom("events").leftJoin("persons", "persons.id", "events.actor_person_id")
    .select(["events.id", "events.at", "events.name", "events.data", "persons.email as actor_email", "persons.name as actor_name"])
    .where("events.actor_company_id", "=", companyId).orderBy("events.at", "desc").limit(limit).execute();
}

/** A form names a company by handle (as on its record) or by id; the acts take the id. Null when nothing answers to it. */
export async function companyIdFromHandleOrId(v: string | undefined): Promise<string | null> {
  if (!v) return null;
  const t = v.trim().replace(/^@/, "").toLowerCase();
  if (/^[0-9a-f-]{36}$/.test(t)) return t;
  return (await companyByHandle(t))?.company.id ?? null;
}

export async function handleCheck(handle: string, selfCompanyId: string | null = null, selfPersonId: string | null = null): Promise<{ ok: true } | { ok: false; why: string; try: string[] }> {
  const why = await handleVerdict(db(), handle, selfCompanyId, selfPersonId);
  if (!why) return { ok: true };
  return { ok: false, why, try: /taken|too close/.test(why) ? await handleSuggestions(db(), handle, selfCompanyId, selfPersonId) : [] };
}

import { sql } from "kysely";

export async function joinRequestsFor(companyId: string) {
  return db()
    .selectFrom("join_requests as jr")
    .innerJoin("persons as p", "p.id", "jr.person_id")
    .select([
      "jr.id",
      "jr.person_id",
      "jr.company_id",
      "jr.role",
      "jr.state",
      "jr.created_at",
      "p.name as person_name",
      "p.handle as person_handle",
      "p.email as person_email",
    ])
    .where("jr.company_id", "=", companyId)
    .where("jr.state", "=", "pending")
    .orderBy("jr.created_at", "desc")
    .execute();
}

export async function myJoinRequests(personId: string) {
  return db()
    .selectFrom("join_requests as jr")
    .leftJoin("companies as c", "c.id", "jr.company_id")
    .select([
      "jr.id",
      "jr.company_id",
      "jr.role",
      "jr.state",
      "jr.created_at",
      "jr.company_website",
      sql<string>`coalesce(c.name, jr.company_name, 'Company')`.as("company_name"),
      sql<string | null>`c.handle`.as("company_handle"),
    ])
    .where("jr.person_id", "=", personId)
    .orderBy("jr.created_at", "desc")
    .execute();
}

export async function searchCompanies(q: string, limit = 10) {
  if (!q.trim()) return [];
  const term = `%${q.trim().toLowerCase()}%`;
  return db()
    .selectFrom("companies")
    .select((eb) => [
      "id",
      "name",
      "handle",
      "trade",
      "location",
      eb
        .selectFrom("memberships")
        .select(eb.fn.count("id").as("count"))
        .whereRef("company_id", "=", "companies.id")
        .where("removed_at", "is", null)
        .as("member_count"),
    ])
    .where("state", "in", ["active", "restricted"])
    .where("kind", "=", "company")
    .where((eb) => eb.or([
      eb("name", "ilike", term),
      eb("handle", "ilike", term),
    ]))
    .limit(limit)
    .execute();
}
