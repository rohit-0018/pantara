import { db } from "@/core/db/client";
import type { PlanRow } from "./schema";
import type { Estimate } from "./acts/plan";

export async function planById(id: string, companyId: string) {
  const p = await db().selectFrom("studio_plans").selectAll().where("id", "=", id).where("company_id", "=", companyId).executeTakeFirst();
  if (!p) return null;
  const rows = (p.rows as (Omit<PlanRow, "price"> & { price: string | null })[]).map((r) => ({ ...r, price: r.price ? BigInt(r.price) : null }));
  const worked = new Set((await db().selectFrom("company_fields").select("field_id").where("company_id", "=", companyId).where("kind", "=", "worked").execute()).map((f) => f.field_id));
  return { ...p, rows: rows.map((r) => ({ ...r, couldDoItself: worked.has(r.fieldId) })), estimate: p.estimate as Estimate, project: p.project_id ? await db().selectFrom("projects").select("code").where("id", "=", p.project_id).executeTakeFirst() : null };
}

export async function plansOf(companyId: string) {
  return db().selectFrom("studio_plans").select(["id", "objective", "state", "path", "from_label", "refusal_reason", "created_at", "updated_at", "rows"]).where("company_id", "=", companyId).orderBy("updated_at", "desc").limit(50).execute();
}

export async function creditsOf(companyId: string) {
  const r = await db().selectFrom("credit_ledger").select((eb) => eb.fn.sum<number>("delta").as("bal")).where("company_id", "=", companyId).executeTakeFirst();
  const price = await db().selectFrom("credit_prices").select("credits").where("kind", "=", "decompose").executeTakeFirst();
  return { balance: Number(r?.bal ?? 0), decompose: price?.credits ?? 0 };
}
