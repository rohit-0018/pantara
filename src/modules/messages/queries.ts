// Requests are rows with a state, shown as one inbox (SPEC §Messages · 4; §Vouches · 3).
import { db } from "@/core/db/client";

export async function requestsFor(companyId: string) {
  return db().selectFrom("requests as r").innerJoin("companies as f", "f.id", "r.from_company_id")
    .select(["r.id", "r.kind", "r.subject_type", "r.subject_id", "r.body", "r.state", "r.created_at", "f.name as from_name", "f.handle as from_handle"])
    .where("r.to_company_id", "=", companyId).orderBy("r.created_at", "desc").limit(100).execute();
}

export async function openRequestCount(companyId: string): Promise<number> {
  const r = await db().selectFrom("requests").select((eb) => eb.fn.countAll<number>().as("n")).where("to_company_id", "=", companyId).where("state", "=", "open").executeTakeFirst();
  return Number(r?.n ?? 0);
}

/** The detail a vouch request shows: field and year, nothing else (SPEC §Vouches · 1). */
export async function vouchDetails(ids: string[]) {
  if (!ids.length) return new Map<string, { field_name: string; year: number }>();
  const rows = await db().selectFrom("vouches as v").innerJoin("fields as f", "f.id", "v.field_id").select(["v.id", "f.name as field_name", "v.year"]).where("v.id", "in", ids).execute();
  return new Map(rows.map((r) => [r.id, { field_name: r.field_name, year: r.year }]));
}
