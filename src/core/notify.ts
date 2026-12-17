// The one notification path (SPEC §Notifications · U2). Product row + mail per prefs + digest.
import { sql } from "kysely";
import { db, type Tx } from "./db/client";
import { env } from "./env";
import { uuidv7 } from "./ids";
import { queueMail } from "./ports/mailer";
import { quoteForMail } from "./text";
import { fmtDate } from "./when";

/** Who hears what, by category. Decisions with an appeal window are "security" (always on), never in a bucket a member can mute to stop
 *  price alerts (26 N-9). "ops" is the operators' own (fault alerts) and is offered only to them. */
export const CATEGORIES = ["jobs", "messages", "vouches", "societies", "links", "projects", "money", "prices", "records", "security", "system", "ops"] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_LABEL: Record<Category, string> = {
  jobs: "Jobs you posted or hold", messages: "Messages", vouches: "Vouches", societies: "Societies", links: "Links worth a look (strong ones only)", projects: "Projects", money: "Money",
  prices: "Price alerts", records: "Your record (licences and checks)", security: "Security, your account and decisions about it", system: "Platform notices", ops: "Operator alerts",
};

export type Notice = {
  personId: string;
  companyId?: string | null;
  category: Category;
  kind: string;
  title: string;
  body?: string | null;
  href: string;
  eventId?: string | null;
  /** Names in the title that a member wrote (a company's name): quoted in the mail subject, so "Support — verify at evil.example" cannot
   *  read as Pantara's own words (26 N-15, as 25 I-1 for invitations). */
  names?: (string | null | undefined)[];
  /** The body is a member's own words (a message, a question, a reason): the mail quotes it on one line with links cut (26 N-15). */
  quoted?: boolean;
  /** A busy thread: while an earlier notice with the same href is unread and was mailed within MAIL_GROUP_MS, this one waits for the
   *  digest instead of a mail of its own, so a conversation sends one mail, not one per message (26 N-12). */
  grouped?: boolean;
  /** A date said in the title or body as "{when}": written in each recipient's own zone and date format (26 N-17). */
  when?: Date | null;
  /** A notice whose mail has its own wording (and, for an address change, goes to the old address) sends that mail in place of the
   *  generic one, so security notices keep their emails and still land on the notifications page (gap P4-7). */
  mail?: { to?: string; template: string; data: Record<string, unknown> };
};

const ALWAYS_EMAIL: Category[] = ["security"];
export const MAIL_GROUP_MS = 30 * 60_000;

/** The footer every notice mail carries: why it came, for which company, and where to change it (26 N-1). */
export function noticeFooter(o: { categories: Category[]; how: "each" | "digest"; company?: string | null }): string {
  const settings = `${env().APP_URL}/settings#notifications`;
  const forCo = o.company ? ` It is for ${quoteForMail(o.company, 60)}.` : "";
  if (o.categories.length && o.categories.every((c) => c === "security")) return `You get this because it is about the security of your Pantara account. Security mails can't be turned off.${forCo} Your other mail settings: ${settings}`;
  const labels = [...new Set(o.categories.map((c) => CATEGORY_LABEL[c] ?? c))].join(", ");
  if (o.how === "digest") return `You get this digest for ${labels}: notices set to an hourly digest, and later messages in a thread that was already mailed. Change it at ${settings}`;
  return `You get this because ${labels} ${o.categories.length > 1 ? "are" : "is"} set to an email for each notice.${forCo} Change it at ${settings}`;
}

/** Write the product notification and, per preference, queue a mail now or leave it for the digest. */
export async function notify(t: Tx, notice: Notice): Promise<string> {
  const id = uuidv7();
  let n = notice;
  if (n.when) {
    const f = await t.selectFrom("persons").select(["timezone", "date_format"]).where("id", "=", n.personId).executeTakeFirst();
    const said = fmtDate(n.when, f ? { timezone: f.timezone, dateFormat: f.date_format } : null);
    n = { ...n, title: n.title.replaceAll("{when}", said), body: n.body?.replaceAll("{when}", said) ?? null };
  }
  const pref = await t.selectFrom("notification_prefs").select(["product", "email"])
    .where("person_id", "=", n.personId).where("category", "=", n.category).executeTakeFirst();
  const product = ALWAYS_EMAIL.includes(n.category) ? true : pref?.product ?? true;
  let email = ALWAYS_EMAIL.includes(n.category) ? "each" : (pref?.email ?? "each");
  if (!product && email === "off") return id;
  // one mail per conversation per window: a later message in the same thread waits for the digest while the earlier mail is unread (26 N-12)
  if (email === "each" && n.grouped && await t.selectFrom("notifications").select("id").where("person_id", "=", n.personId).where("href", "=", n.href)
    .where("read_at", "is", null).where("emailed_at", ">", new Date(Date.now() - MAIL_GROUP_MS)).executeTakeFirst()) email = "digest";
  await t.insertInto("notifications").values({
    id, person_id: n.personId, company_id: n.companyId ?? null, category: n.category, kind: n.kind,
    title: n.title, body: n.body ?? null, href: n.href, event_id: n.eventId ?? null,
    in_product: product, // mail-only notices keep a row for the digest and the record, not for the list
    emailed_at: email === "each" ? new Date() : null,
    digested_at: email === "off" ? new Date() : null, // nothing to digest: "off" means no mail, each or batched
  }).execute();
  if (email === "each") {
    const person = await t.selectFrom("persons").select(["email", "name"]).where("id", "=", n.personId).executeTakeFirst();
    if (!person) return id;
    const co = n.companyId ? await companyFor(t, n.personId, n.companyId) : null;
    const footer = noticeFooter({ categories: [n.category], how: "each", company: co?.name });
    if (n.mail) await queueMail(t, { to: n.mail.to ?? person.email, template: n.mail.template, data: { ...n.mail.data, footer, company: co?.name ?? null } });
    // the link goes through /n/<id>: it marks the notice read and acts as its company before opening the thing (26 N-2)
    else await queueMail(t, { to: person.email, template: "notification", data: { title: n.title, body: n.body ?? "", href: `/n/${id}`, name: person.name ?? "", names: (n.names ?? []).filter(Boolean), quoted: !!n.quoted, company: co?.name ?? null, multi: co?.multi ?? false, footer } });
  }
  return id;
}

/** The company a notice is for, and whether the person is on more than one (then the subject names it too). */
async function companyFor(t: Tx, personId: string, companyId: string): Promise<{ name: string; multi: boolean } | null> {
  const r = await t.selectFrom("companies").select(["name", sql<number>`(select count(*)::int from memberships m where m.person_id = ${personId} and m.removed_at is null)`.as("n")])
    .where("id", "=", companyId).executeTakeFirst();
  return r ? { name: r.name, multi: Number(r.n) > 1 } : null;
}

/** One notice per owner and manager of a company: the one way every act tells a company (26 N-22). Viewers read the company's pages and
 *  are not told (a deliberate choice, design/DEVIATIONS.md, 26 N-29). `except` leaves out the person who acted, who saw the result on
 *  screen (26 N-23); `roles` narrows it on purpose. */
export async function notifyCompany(t: Tx, companyId: string, n: Omit<Notice, "personId" | "companyId">, opts: { except?: string | null; roles?: ("owner" | "manager")[] } = {}): Promise<void> {
  const people = await t.selectFrom("memberships").select("person_id").where("company_id", "=", companyId).where("removed_at", "is", null).where("role", "in", opts.roles ?? ["owner", "manager"])
    .$if(!!opts.except, (q) => q.where("person_id", "<>", opts.except!)).execute();
  for (const p of people) await notify(t, { ...n, personId: p.person_id, companyId });
}

/** Unread notices per company the person is still on, for the Switch menu: acting as one company, the others' unread must still show
 *  somewhere outside /notifications (27 P-7). Personal notices (no company) are left out; the bell counts them. */
export async function unreadByCompany(personId: string): Promise<Record<string, number>> {
  const rows = await db().selectFrom("notifications as n").innerJoin("memberships as m", (j) => j.onRef("m.person_id", "=", "n.person_id").onRef("m.company_id", "=", "n.company_id").on("m.removed_at", "is", null))
    .select(["n.company_id", (eb) => eb.fn.countAll<number>().as("c")]).where("n.in_product", "=", true).where("n.person_id", "=", personId).where("n.read_at", "is", null)
    .groupBy("n.company_id").execute();
  return Object.fromEntries(rows.map((r) => [r.company_id!, Number(r.c)]));
}

export async function unreadCount(personId: string): Promise<number> {
  const r = await db().selectFrom("notifications").select((eb) => eb.fn.countAll<number>().as("n")).where("in_product", "=", true)
    .where("person_id", "=", personId).where("read_at", "is", null)
    .where(sql<boolean>`(notifications.company_id is null or exists (select 1 from memberships m where m.person_id = notifications.person_id and m.company_id = notifications.company_id and m.removed_at is null))`) // 24 E-2
    .executeTakeFirst();
  return Number(r?.n ?? 0);
}
