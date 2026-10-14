import { db } from "@/core/db/client";
import { CATEGORIES } from "./schema";

export async function inbox(personId: string, opts: { before?: Date; limit?: number } = {}) {
  let q = db().selectFrom("notifications").select(["id", "category", "kind", "title", "body", "href", "read_at", "created_at"])
    .where("person_id", "=", personId).where("in_product", "=", true).orderBy("created_at", "desc").limit(opts.limit ?? 50);
  if (opts.before) q = q.where("created_at", "<", opts.before);
  return q.execute();
}

export async function prefsOf(personId: string) {
  const rows = await db().selectFrom("notification_prefs").selectAll().where("person_id", "=", personId).execute();
  return CATEGORIES.map((category) => {
    const r = rows.find((x) => x.category === category);
    return { category, product: r?.product ?? true, email: (r?.email ?? "each") as "each" | "digest" | "off" };
  });
}
