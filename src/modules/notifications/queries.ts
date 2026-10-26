import { sql } from "kysely";
import { db } from "@/core/db/client";
import { CATEGORIES } from "./schema";
import { faceSql } from "@/core/faces";

/** A notice sent on behalf of a company is listed only while the person is still a member of it: a removed member no longer reads
 *  that company's message bodies, offers and money notices (24 E-2). Personal notices (no company) always stay. */
export const stillMember = sql<boolean>`(notifications.company_id is null or exists (select 1 from memberships m where m.person_id = notifications.person_id and m.company_id = notifications.company_id and m.removed_at is null))`;

export async function inbox(personId: string, opts: { before?: Date; limit?: number; category?: string; /** only these kinds (the Wire reads its own) */ kinds?: string[]; /** only notices for this company */ companyId?: string } = {}) {
  // the company a notice is for, named on its row (26 N-2)
  let q = db().selectFrom("notifications").leftJoin("companies", "companies.id", "notifications.company_id")
    .select(["notifications.id", "notifications.category", "notifications.kind", "notifications.title", "notifications.body", "notifications.href", "notifications.read_at", "notifications.created_at", "notifications.company_id", "companies.name as company", faceSql("companies.id").as("company_face")])
    .where("notifications.person_id", "=", personId).where("notifications.in_product", "=", true).where(stillMember).orderBy("notifications.created_at", "desc").limit(opts.limit ?? 50);
  if (opts.before) q = q.where("notifications.created_at", "<", opts.before);
  if (opts.category) q = q.where("notifications.category", "=", opts.category);
  if (opts.kinds) q = opts.kinds.length ? q.where("notifications.kind", "in", opts.kinds) : q.where(sql<boolean>`false`);
  if (opts.companyId) q = q.where("notifications.company_id", "=", opts.companyId);
  return q.execute();
}

/** How many notices the chips count back through, and how many unread at most: notices are never pruned, so a count over every row
 *  grew with them (25 F-10). Past the cap a figure reads as "this many or more". */
export const COUNT_CAP = 1000;
export type Counts = { category: string; n: number; unread: number }[] & { /** the newest COUNT_CAP were counted, not all */ capped: boolean; /** unread reached COUNT_CAP */ unreadCapped: boolean };

/** Per category, how many a person has and how many of them are unread: the chips on the page count these. Both read by index
 *  (notifications_feed_idx, notifications_inbox_idx) and stop at COUNT_CAP. */
export async function countsOf(personId: string): Promise<Counts> {
  const recent = (unread: boolean) => db().selectFrom((eb) => eb.selectFrom("notifications").select("category").where("person_id", "=", personId).where("in_product", "=", true)
    .$if(unread, (q) => q.where("read_at", "is", null)).where(stillMember).orderBy("created_at", "desc").limit(COUNT_CAP).as("x"))
    .select(["x.category", sql<number>`count(*)::int`.as("n")]).groupBy("x.category").execute();
  const [all, unread] = await Promise.all([recent(false), recent(true)]);
  const by = new Map<string, { category: string; n: number; unread: number }>();
  for (const r of all) by.set(r.category, { category: r.category, n: Number(r.n), unread: 0 });
  for (const r of unread) { const x = by.get(r.category); if (x) x.unread = Number(r.n); else by.set(r.category, { category: r.category, n: Number(r.n), unread: Number(r.n) }); } // an unread one older than the newest COUNT_CAP
  const sum = (rows: { n: number }[]) => rows.reduce((t, r) => t + Number(r.n), 0);
  return Object.assign([...by.values()], { capped: sum(all) >= COUNT_CAP, unreadCapped: sum(unread) >= COUNT_CAP });
}

/** The person's choice per category; "ops" (fault alerts) is offered to operators only (26 N-9). */
export async function prefsOf(personId: string) {
  const [rows, me] = await Promise.all([db().selectFrom("notification_prefs").selectAll().where("person_id", "=", personId).execute(),
    db().selectFrom("persons").select("is_operator").where("id", "=", personId).executeTakeFirst()]);
  return CATEGORIES.filter((c) => c !== "ops" || me?.is_operator).map((category) => {
    const r = rows.find((x) => x.category === category);
    return { category, product: r?.product ?? true, email: (r?.email ?? "each") as "each" | "digest" | "off" };
  });
}
