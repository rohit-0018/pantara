import { sql } from "kysely";
import { db } from "@/core/db/client";
import { CATEGORIES } from "./schema";

export async function inbox(personId: string, opts: { before?: Date; limit?: number; category?: string } = {}) {
  let q = db().selectFrom("notifications").select(["id", "category", "kind", "title", "body", "href", "read_at", "created_at"])
    .where("person_id", "=", personId).where("in_product", "=", true).orderBy("created_at", "desc").limit(opts.limit ?? 50);
  if (opts.before) q = q.where("created_at", "<", opts.before);
  if (opts.category) q = q.where("category", "=", opts.category);
  return q.execute();
}

/** Per category, how many a person has and how many of them are unread: the chips on the page count these. */
export async function countsOf(personId: string) {
  const rows = await db().selectFrom("notifications").select(["category", sql<number>`count(*)::int`.as("n"), sql<number>`(count(*) filter (where read_at is null))::int`.as("unread")])
    .where("person_id", "=", personId).where("in_product", "=", true).groupBy("category").execute();
  return rows.map((r) => ({ category: r.category, n: Number(r.n), unread: Number(r.unread) }));
}

export async function prefsOf(personId: string) {
  const rows = await db().selectFrom("notification_prefs").selectAll().where("person_id", "=", personId).execute();
  return CATEGORIES.map((category) => {
    const r = rows.find((x) => x.category === category);
    return { category, product: r?.product ?? true, email: (r?.email ?? "each") as "each" | "digest" | "off" };
  });
}
