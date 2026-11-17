import { cache } from "react";
import { ownKeyPays } from "@/core/ports/engine";
import { db } from "@/core/db/client";
import { handleVerdict, handleSuggestions } from "./names";
import type { Actor } from "@/core/session";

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

/** The company's own model key as it may be shown: provider, last four characters and default model, never the key (0085). */
/** Whether this company's own model key is in use now, as billing reads it: the Studio hides its picker only then (review 2026-11-18). */
export const ownKeyInUse = (companyId: string) => ownKeyPays(db(), companyId);

export async function modelKeyOf(companyId: string) {
  return (await db().selectFrom("company_model_keys").select(["provider", "hint", "model", "updated_at"]).where("company_id", "=", companyId).executeTakeFirst()) ?? null;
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

/** The live "is this handle free?" (client call 2026-10-19, item 23): the verdict Join and a handle change give, and free ones near it. */
export async function handleCheck(handle: string, selfCompanyId: string | null, selfPersonId: string | null = null): Promise<{ ok: true } | { ok: false; why: string; try: string[] }> {
  const why = await handleVerdict(db(), handle, selfCompanyId, selfPersonId); // a person's own @tag is free for their own company
  if (!why) return { ok: true };
  return { ok: false, why, try: /taken|too close/.test(why) ? await handleSuggestions(db(), handle, selfCompanyId) : [] };
}

/** Open asks to join this company, for its owners only (Kirill 2026-10-21, stage 3): nobody else is shown who asked. */
export async function joinRequestsFor(actor: Actor) {
  if (!actor.companyId || actor.role !== "owner") return [];
  return db().selectFrom("join_requests").innerJoin("persons", "persons.id", "join_requests.person_id")
    .select(["join_requests.id", "join_requests.created_at", "persons.name", "persons.handle", "persons.email"])
    .where("join_requests.company_id", "=", actor.companyId).where("join_requests.state", "=", "open").where("persons.state", "=", "active").orderBy("join_requests.created_at", "desc").limit(100).execute();
}
