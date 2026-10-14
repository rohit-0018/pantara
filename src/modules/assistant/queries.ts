import { db } from "@/core/db/client";
import type { Source } from "@/core/ports/engine";

/** Each person's conversation, inside their company, readable by nobody else (SPEC §The assistant · 10, U4). */
export async function threads(companyId: string, personId: string) {
  return db().selectFrom("assistant_threads").select(["id", "title", "created_at"]).where("company_id", "=", companyId).where("person_id", "=", personId).orderBy("created_at", "desc").limit(50).execute();
}
export async function thread(id: string, companyId: string, personId: string) {
  const t = await db().selectFrom("assistant_threads").selectAll().where("id", "=", id).where("company_id", "=", companyId).where("person_id", "=", personId).executeTakeFirst();
  if (!t) return null;
  const turns = await db().selectFrom("assistant_turns").selectAll().where("thread_id", "=", id).orderBy("created_at").execute();
  return { ...t, turns: turns.map((u) => ({ ...u, sources: (u.sources ?? []) as Source[] })) };
}
export async function quote(companyId: string) {
  const [price, bal] = await Promise.all([db().selectFrom("credit_prices").select("credits").where("kind", "=", "answer").executeTakeFirst(), db().selectFrom("credit_ledger").select((eb) => eb.fn.sum<number>("delta").as("bal")).where("company_id", "=", companyId).executeTakeFirst()]);
  return { credits: price?.credits ?? 0, balance: Number(bal?.bal ?? 0) };
}
