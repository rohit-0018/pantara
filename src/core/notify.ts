// The one notification path (SPEC §Notifications · U2). Product row + mail per prefs + digest.
import { sql } from "kysely";
import { db, type Tx } from "./db/client";
import { uuidv7 } from "./ids";
import { queueMail } from "./ports/mailer";

export type Category = "jobs" | "messages" | "vouches" | "societies" | "projects" | "money" | "security" | "system";

export type Notice = {
  personId: string;
  companyId?: string | null;
  category: Category;
  kind: string;
  title: string;
  body?: string | null;
  href: string;
  eventId?: string | null;
  /** A notice whose mail has its own wording (and, for an address change, goes to the old address) sends that mail in place of the
   *  generic one, so security notices keep their emails and still land on the notifications page (gap P4-7). */
  mail?: { to?: string; template: string; data: Record<string, unknown> };
};

const ALWAYS_EMAIL: Category[] = ["security"];

/** Write the product notification and, per preference, queue a mail now or leave it for the digest. */
export async function notify(t: Tx, n: Notice): Promise<string> {
  const id = uuidv7();
  const pref = await t.selectFrom("notification_prefs").select(["product", "email"])
    .where("person_id", "=", n.personId).where("category", "=", n.category).executeTakeFirst();
  const product = pref?.product ?? true;
  const email = ALWAYS_EMAIL.includes(n.category) ? "each" : (pref?.email ?? "each");
  if (!product && email === "off") return id;
  await t.insertInto("notifications").values({
    id, person_id: n.personId, company_id: n.companyId ?? null, category: n.category, kind: n.kind,
    title: n.title, body: n.body ?? null, href: n.href, event_id: n.eventId ?? null,
    in_product: product, // mail-only notices keep a row for the digest and the record, not for the list
    emailed_at: email === "each" ? new Date() : null,
    digested_at: email === "off" ? new Date() : null, // nothing to digest: "off" means no mail, each or batched
  }).execute();
  if (email === "each") {
    const person = await t.selectFrom("persons").select(["email", "name"]).where("id", "=", n.personId).executeTakeFirst();
    if (person && n.mail) await queueMail(t, { to: n.mail.to ?? person.email, template: n.mail.template, data: n.mail.data });
    else if (person) await queueMail(t, { to: person.email, template: "notification", data: { title: n.title, body: n.body ?? "", href: n.href, name: person.name ?? "" } });
  }
  return id;
}

/** One notice per owner and manager of a company (viewers are not told of decisions against it). */
export async function notifyCompany(t: Tx, companyId: string, n: Omit<Notice, "personId" | "companyId">): Promise<void> {
  const people = await t.selectFrom("memberships").select("person_id").where("company_id", "=", companyId).where("removed_at", "is", null).where("role", "in", ["owner", "manager"]).execute();
  for (const p of people) await notify(t, { ...n, personId: p.person_id, companyId });
}

export async function unreadCount(personId: string): Promise<number> {
  const r = await db().selectFrom("notifications").select((eb) => eb.fn.countAll<number>().as("n")).where("in_product", "=", true)
    .where("person_id", "=", personId).where("read_at", "is", null)
    .where(sql<boolean>`(notifications.company_id is null or exists (select 1 from memberships m where m.person_id = notifications.person_id and m.company_id = notifications.company_id and m.removed_at is null))`) // 24 E-2
    .executeTakeFirst();
  return Number(r?.n ?? 0);
}
