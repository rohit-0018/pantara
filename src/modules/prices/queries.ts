// What a kind of work settles at, from the record and nothing else (SPEC §The Studio · 3, U3; §The market · 5).
import { sql } from "kysely";
import { db } from "@/core/db/client";

export type Typical = { currency: string; p25: bigint | null; p50: bigint | null; p75: bigint | null; n: number; thin: boolean; sample: string[]; weeks: number | null };

/** Median of settled (confirmed or paid) prices for a field, or a job type inside it; thin under three (design/08, legacy making.ts). */
export async function typicalPrice(fieldId: string, jobTypeCode?: string | null, currency = "GBP"): Promise<Typical> {
  let q = db().selectFrom("jobs").select(["code", "price", sql<number | null>`extract(epoch from (coalesce(confirmed_at, paid_at) - accepted_at)) / 604800`.as("weeks")])
    .where("state", "in", ["confirmed", "paid"]).where("field_id", "=", fieldId).where("currency", "=", currency).where("demo", "=", false).orderBy("confirmed_at", "desc").limit(200);
  if (jobTypeCode) q = q.where("job_type_code", "=", jobTypeCode);
  const rows = await q.execute();
  const n = rows.length;
  if (n < 3) return { currency, p25: null, p50: null, p75: null, n, thin: true, sample: rows.map((r) => r.code), weeks: null };
  const vals = rows.map((r) => BigInt(r.price)).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const q_ = (p: number) => vals[Math.min(vals.length - 1, Math.floor(vals.length * p))]!;
  const weeks = rows.map((r) => Number(r.weeks ?? 0)).filter((w) => w > 0).sort((a, b) => a - b);
  return { currency, p25: q_(0.25), p50: q_(0.5), p75: q_(0.75), n, thin: false, sample: rows.slice(0, 8).map((r) => r.code), weeks: weeks.length ? weeks[Math.floor(weeks.length / 2)]! : null };
}
