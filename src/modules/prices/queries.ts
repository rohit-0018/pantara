// What a kind of work settles at, from the record and nothing else (SPEC §The Studio · 3, U3; §The market · 5).
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { visibleTo, realJob, FEW, viewerClass, beyondCommon, ANY_MEMBER, type Viewer } from "@/modules/jobs/queries";
import { ttlCache } from "@/core/ttl-cache";
import { quantile, settledSince } from "@/core/stats";
import { themed } from "@/ui/themed";

/** The sample codes this viewer may open, in their order: a society-room or direct job is never named to a non-party (P4-3; SPEC §Prices · 3,
 *  §Societies · U5). Every figure here now reads only the jobs its viewer may see (24 E-6), so this is a second fence, not the only one. */
export async function seenCodes(codes: string[], viewer: Viewer): Promise<string[]> {
  if (codes.length === 0) return [];
  const seen = new Set((await db().selectFrom("jobs").select("jobs.code").where("jobs.code", "in", codes).where(visibleTo(viewer)).execute()).map((r) => r.code));
  return codes.filter((c) => seen.has(c));
}

export type Typical = { currency: string; p25: bigint | null; p50: bigint | null; p75: bigint | null; n: number; thin: boolean; sample: string[]; weeks: number | null };

/** Median of settled (confirmed or paid) prices for a field, or a job type inside it; thin under three (design/08, legacy making.ts). */
export async function typicalPrice(fieldId: string, jobTypeCode?: string | null, currency = "GBP", viewer: Viewer = null): Promise<Typical> {
  let q = db().selectFrom("jobs").select(["code", "price", sql<number | null>`extract(epoch from (coalesce(confirmed_at, paid_at) - accepted_at)) / 604800`.as("weeks")])
    .where("state", "in", ["confirmed", "paid"]).where("field_id", "=", fieldId).where("currency", "=", currency).where(realJob)
    .where(visibleTo(viewer)) // only jobs this viewer may see: a direct or room job's price never moves the figure (24 E-6)
    .where("decided_by_operator", "=", false) // a split's or forced release's figure is not a price both sides settled at (0024)
    .where("confirmed_at", ">=", settledSince()).orderBy("confirmed_at", "desc");
  if (jobTypeCode) q = q.where("job_type_code", "=", jobTypeCode);
  const rows = await q.execute();
  const thin = rows.length < FEW;
  return typicalOf(rows, currency, thin ? await seenCodes(rows.map((r) => r.code), viewer) : [], thin ? [] : (await seenCodes(rows.slice(0, 24).map((r) => r.code), viewer)).slice(0, 8));
}

/** The typical price of every field and currency, as typicalPrice(field, null, currency) with no viewer reads it, in one grouped read kept
 *  for a minute: the market shows one per field:currency on a page, and asked for them one after another (25 F-7). The same rows and the
 *  same quantiles as typicalPrice: every settled public job of each pair in the last year, as /prices reads it (QA row 38). No viewer, so no viewer's jobs are in it. */
export function typicalPrices(): Promise<Map<string, Typical>> {
  return ttlCache("typical:anon", async () => {
    const rows = await db().selectFrom((eb) => eb.selectFrom("jobs").select(["field_id", "currency", "code", "price", "confirmed_at",
      sql<number | null>`extract(epoch from (coalesce(confirmed_at, paid_at) - accepted_at)) / 604800`.as("weeks"),
      sql<number>`row_number() over (partition by field_id, currency order by confirmed_at desc)`.as("rn")])
      .where("state", "in", ["confirmed", "paid"]).where(realJob).where(visibleTo(null)).where("decided_by_operator", "=", false).where("confirmed_at", ">=", settledSince()).as("x"))
      .selectAll("x").orderBy("x.field_id").orderBy("x.currency").orderBy("x.rn").execute();
    const by = new Map<string, typeof rows>();
    for (const r of rows) { const k = `${r.field_id}:${r.currency}`; const l = by.get(k) ?? []; l.push(r); by.set(k, l); }
    return new Map([...by].map(([k, rs]) => [k, typicalOf(rs, rs[0]!.currency, rs.map((r) => r.code), rs.slice(0, 24).map((r) => r.code).slice(0, 8))]));
  });
}
/** A pair with no settled job at all reads as typicalPrice does: thin, nothing to name. */
export const noTypical = (currency: string): Typical => ({ currency, p25: null, p50: null, p75: null, n: 0, thin: true, sample: [], weeks: null });
function typicalOf(rows: { price: string | number | bigint; weeks: number | null }[], currency: string, thinSample: string[], sample: string[]): Typical {
  const n = rows.length;
  if (n < FEW) return { currency, p25: null, p50: null, p75: null, n, thin: true, sample: thinSample, weeks: null };
  const vals = rows.map((r) => BigInt(r.price)).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const q_ = (p: number) => quantile(vals, p);
  const weeks = rows.map((r) => Number(r.weeks ?? 0)).filter((w) => w > 0).sort((a, b) => a - b);
  return { currency, p25: q_(0.25), p50: q_(0.5), p75: q_(0.75), n, thin: false, sample, weeks: weeks.length ? weeks[Math.floor(weeks.length / 2)]! : null };
}

export type StatsParams = { field?: string; days?: number; sizeMin?: bigint; sizeMax?: bigint; currency?: string };

/** Every figure from real settled jobs: the middle, the spread, how fast jobs are taken; each names its sample (SPEC §Prices · 1–3, U1, U2, U5).
 *  Only jobs this viewer may see are counted, so narrowing the size, period and field can never pin down a direct or room job (24 E-6). */
export async function stats(p: StatsParams = {}, viewer: Viewer = null) {
  // every viewer of a class reads the same figures unless its own room or direct jobs fall inside them; then they are read for it alone.
  // Quantiles do not add, so the shared answer is used only when this viewer has none of its own in the sample (25 F-6)
  const cls = viewerClass(viewer); const extra = beyondCommon(viewer);
  if (extra && Number((await statsBase(p, extra).select(sql<number>`count(*)`.as("n")).executeTakeFirst())?.n ?? 0) > 0) return statsOf(p, viewer);
  const key = `stats:${cls}:${JSON.stringify(p, (_k, v) => (typeof v === "bigint" ? v.toString() : v))}`;
  return ttlCache(key, () => statsOf(p, cls === "operator" ? viewer : cls === "member" ? ANY_MEMBER : null));
}
/** The settled jobs stats() reads, under its params, for the rows `where` admits. */
function statsBase(p: StatsParams, where: NonNullable<ReturnType<typeof beyondCommon>>) {
  const since = settledSince(p.days);
  let q = db().selectFrom("jobs").where("jobs.state", "in", ["confirmed", "paid"]).where("jobs.currency", "=", p.currency ?? "GBP").where(realJob).where(where).where("jobs.confirmed_at", ">=", since).where("jobs.decided_by_operator", "=", false);
  if (p.field) q = q.where("jobs.field_id", "=", p.field);
  if (p.sizeMin !== undefined) q = q.where("jobs.price", ">=", p.sizeMin.toString());
  if (p.sizeMax !== undefined) q = q.where("jobs.price", "<=", p.sizeMax.toString());
  return q;
}
async function statsOf(p: StatsParams, viewer: Viewer) {
  const currency = p.currency ?? "GBP";
  const since = settledSince(p.days);
  let q = db().selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id")
    .select(["jobs.field_id", "f.name as field_name", "f.hue_room", "f.hue_deep", sql<number>`count(*)`.as("n"),
      sql<string | null>`percentile_cont(0.25) within group (order by jobs.price)::bigint::text`.as("p25"), sql<string | null>`percentile_cont(0.5) within group (order by jobs.price)::bigint::text`.as("p50"), sql<string | null>`percentile_cont(0.75) within group (order by jobs.price)::bigint::text`.as("p75"),
      sql<number | null>`percentile_cont(0.5) within group (order by extract(epoch from (jobs.accepted_at - jobs.posted_at)) / 3600)`.as("hours_to_accept"),
      sql<string[]>`(array_agg(jobs.code order by jobs.confirmed_at desc))[1:24]`.as("sample")])
    .where("jobs.state", "in", ["confirmed", "paid"]).where("jobs.currency", "=", currency).where(realJob).where(visibleTo(viewer)).where("jobs.confirmed_at", ">=", since)
    .where("jobs.decided_by_operator", "=", false); // not settled by both sides (0024)
  if (p.field) q = q.where("jobs.field_id", "=", p.field);
  if (p.sizeMin !== undefined) q = q.where("jobs.price", ">=", p.sizeMin.toString());
  if (p.sizeMax !== undefined) q = q.where("jobs.price", "<=", p.sizeMax.toString());
  const rows = await q.groupBy(["jobs.field_id", "f.name", "f.hue_room", "f.hue_deep", "f.position"]).orderBy("f.position").execute();
  const seen = new Set(await seenCodes(rows.flatMap((r) => r.sample ?? []), viewer));
  return rows.map((r) => {
    const n = Number(r.n); const thin = n < FEW;
    return { fieldId: r.field_id, fieldName: r.field_name, hue: { room: themed(r.hue_room), deep: themed(r.hue_deep) }, currency, n, thin, p25: thin ? null : BigInt(r.p25 ?? "0"), p50: thin ? null : BigInt(r.p50 ?? "0"), p75: thin ? null : BigInt(r.p75 ?? "0"), hoursToAccept: thin || r.hours_to_accept === null ? null : Math.round(Number(r.hours_to_accept)), sample: (r.sample ?? []).filter((c) => seen.has(c)).slice(0, 8) };
  });
}

/** The actual jobs behind a figure (SPEC §Prices · 3): the same jobs stats() counted, all of which this viewer may open. A society-room or
 *  direct job it is no party to is neither listed nor counted: a "hidden" count that moved from 0 to 1 under a narrow filter gave away
 *  that job's price and date (24 E-6, was P4-3). */
export async function jobsBehind(fieldId: string, p: StatsParams = {}, viewer: Viewer = null) {
  const since = settledSince(p.days);
  let q = db().selectFrom("jobs").innerJoin("companies as h", "h.id", "jobs.holder_company_id").innerJoin("companies as c", "c.id", "jobs.company_id")
    .select(["jobs.id", "jobs.code", "jobs.title", "jobs.price", "jobs.currency", "jobs.confirmed_at", "jobs.posted_at", "jobs.accepted_at", "h.name as holder_name", "h.handle as holder_handle", "c.name as poster_name"])
    .where("jobs.state", "in", ["confirmed", "paid"]).where("jobs.field_id", "=", fieldId).where("jobs.currency", "=", p.currency ?? "GBP").where(realJob).where(visibleTo(viewer)).where("jobs.confirmed_at", ">=", since)
    .where("jobs.decided_by_operator", "=", false) // the same sample stats() counted (0024)
    .orderBy("jobs.confirmed_at", "desc").limit(100);
  if (p.sizeMin !== undefined) q = q.where("jobs.price", ">=", p.sizeMin.toString());
  if (p.sizeMax !== undefined) q = q.where("jobs.price", "<=", p.sizeMax.toString());
  const rows = await q.execute();
  return { jobs: rows.map((j) => ({ ...j, price: BigInt(j.price) })) };
}

/** Movement: the last 30 daily snapshots for a field (written by prices.snapshot on settlement). */
export async function movement(fieldId: string, currency = "GBP") {
  // a date column arrives as midnight on the host's clock; on a host east of London that instant is the day before there (17 Oct read
  // as 16 Oct). The calendar day is kept at noon UTC, which is the same day in every zone a member can pick within ±11 hours
  const day = (d: Date | string) => { const x = new Date(d); return typeof d === "string" ? new Date(`${d.slice(0, 10)}T12:00:00Z`) : new Date(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate(), 12)); };
  return (await db().selectFrom("price_stats_daily").selectAll().where("field_id", "=", fieldId).where("currency", "=", currency).orderBy("day", "desc").limit(30).execute()).map((r) => ({ ...r, day: day(r.day), p50: r.p50 === null ? null : BigInt(r.p50) })).reverse();
}

export async function viewsOf(companyId: string) {
  return db().selectFrom("price_views").select(["id", "name", "params", "created_at"]).where("company_id", "=", companyId).orderBy("created_at", "desc").execute();
}
export async function alertsOf(companyId: string) {
  return (await db().selectFrom("price_alerts as a").innerJoin("fields as f", "f.id", "a.field_id").select(["a.id", "a.field_id", "a.metric", "a.direction", "a.threshold", "a.currency", "a.last_fired_at", "a.last_value", "f.name as field_name"]).where("a.company_id", "=", companyId).orderBy("a.created_at", "desc").execute()).map((a) => ({ ...a, threshold: BigInt(a.threshold), last_value: a.last_value === null ? null : BigInt(a.last_value) }));
}

/** What settled each week over the last `weeks`, one point per week with zero where nothing did; demo jobs excluded like every price here.
 *  Only jobs the viewer may see are summed: a week with one hidden settled job showed its exact price (24 E-5). */
export async function settledByWeek(weeks = 26, currency = "GBP", viewer: Viewer = null) {
  const since = new Date(Date.now() - weeks * 7 * 86400_000);
  const rows = await db().selectFrom("jobs")
    .select([sql<string>`(date_trunc('week', coalesce(confirmed_at, paid_at) at time zone 'UTC'))::date::text`.as("week"), sql<string>`sum(price)::text`.as("total"), sql<number>`count(*)`.as("n")])
    .where("state", "in", ["confirmed", "paid"]).where("currency", "=", currency).where(realJob).where(visibleTo(viewer)).where(sql<boolean>`coalesce(confirmed_at, paid_at) >= ${since}`)
    .where("decided_by_operator", "=", false) // not settled by both sides (0024)
    .groupBy(sql`1`).orderBy(sql`1`).execute();
  const got = new Map(rows.map((r) => [r.week, { total: BigInt(r.total ?? "0"), n: Number(r.n) }]));
  // the same Monday-based weeks Postgres cut, walked in UTC so the keys match
  const monday = new Date(Date.UTC(since.getUTCFullYear(), since.getUTCMonth(), since.getUTCDate() - ((since.getUTCDay() + 6) % 7)));
  const out: { week: string; total: bigint; n: number }[] = [];
  for (let d = monday; d.getTime() <= Date.now(); d = new Date(d.getTime() + 7 * 86400_000)) {
    const key = d.toISOString().slice(0, 10);
    out.push({ week: key, ...(got.get(key) ?? { total: 0n, n: 0 }) });
  }
  return { currency, weeks: out, settledWeeks: out.filter((w) => w.n > 0).length };
}
