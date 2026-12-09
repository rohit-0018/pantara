// What the contacts acts share (design/42): a contact read and checked for the actor, a handle kept without duplicating anyone, and the
// link from an email's domain to the Pantara company whose website it is.
import { sql } from "kysely";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { may } from "@/core/authz";
import { Refused } from "@/core/errors";
import type { Channel } from "../schema";

export type Loaded = { id: string; company_id: string; owner_person_id: string; private: boolean; name: string; linked_company_id: string | null };

/** The contact, locked, after the actor is allowed it (a private one is its owner's alone). */
export async function contactFor(tx: Tx, actor: Actor, contactId: string): Promise<Loaded> {
  const c = await tx.selectFrom("crm_contacts").select(["id", "company_id", "owner_person_id", "private", "name", "linked_company_id"]).where("id", "=", contactId).forUpdate().executeTakeFirst();
  if (!c || c.company_id !== actor.companyId) throw new Refused("No such contact.", "not-found");
  may(actor, "crm.contact", { companyId: c.company_id, ownerId: c.owner_person_id, private: c.private });
  return c;
}

export const scopeOf = (c: { private: boolean; owner_person_id: string }) => (c.private ? c.owner_person_id : "team");

/** The contact already holding this handle in the scope, if any. */
export async function holderOf(tx: Tx, companyId: string, scope: string, channel: Channel, value: string): Promise<string | null> {
  const h = await tx.selectFrom("crm_handles").select("contact_id").where("company_id", "=", companyId).where("scope", "=", scope).where("channel", "=", channel).where("value", "=", value).executeTakeFirst();
  return h?.contact_id ?? null;
}

/** Add a handle to a contact; false when another contact in the scope already has it (nothing written). */
export async function keepHandle(tx: Tx, c: { id: string; company_id: string; private: boolean; owner_person_id: string }, channel: Channel, value: string, source: string): Promise<boolean> {
  const r = await tx.insertInto("crm_handles").values({ contact_id: c.id, company_id: c.company_id, scope: scopeOf(c), channel, value, source })
    .onConflict((oc) => oc.doNothing()).executeTakeFirst();
  return Number(r.numInsertedOrUpdatedRows ?? 0) > 0;
}

// a mailbox at one of these says nothing about where someone works
const FREE_MAIL = new Set(["gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "yahoo.com", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com", "gmx.com", "yandex.com", "mail.com", "hotmail.co.uk", "yahoo.co.uk", "btinternet.com"]);

/** The active Pantara company in the directory whose website is this email's domain (never a free mailbox, never a company that keeps out of
 *  the directory), or null. */
export async function companyByEmail(tx: Tx, email: string | undefined): Promise<string | null> {
  const domain = email?.split("@")[1];
  if (!domain || FREE_MAIL.has(domain)) return null;
  const c = await tx.selectFrom("companies").select("id").where("state", "=", "active").where("in_directory", "=", true)
    .where(sql<boolean>`lower(regexp_replace(regexp_replace(coalesce(website, ''), '^https?://(www\\.)?', ''), '/.*$', '')) = ${domain}`).executeTakeFirst();
  return c?.id ?? null;
}
