// The directory: one query with filters, honouring each company's listing choice; ordering from the record, never purchasable (SPEC §Finding a company · 1–7, 9, 10, U1, U2, U4).
import { sql } from "kysely";
import { redactForViewer } from "@/core/visibility";
import type { Actor } from "@/core/session";
import { db } from "@/core/db/client";
import { likeTerm } from "@/core/text";
import type { Components } from "@/modules/records/score";
import { FEW, CAPITAL_FIELD } from "@/modules/jobs/queries";
import { deliverySql, settledSql } from "@/core/settled";
import { faceSql } from "@/core/faces";
import { inIndustrySql } from "@/core/industry-reads";
import { LINE, OPEN_LINE } from "@/modules/network/queries";

export type DirectoryParams = { q?: string; field?: string; /** a sub-bracket or a whole bracket of the industry list (client checklist, item 74.6) */ industry?: string; location?: string; size?: string; scoreMin?: number; available?: boolean; deliveredWithinDays?: number; sort?: "deliveries" | "score" | "recent" | "name"; demo?: boolean; limit?: number;
  /** only these companies (the Shortlist draws its companies as the directory does, user 2026-11-28) */ ids?: string[];
  /** 1-based page of `limit` rows: the directory pages so every company can be reached by browsing (P2-8) */ page?: number };

export const DIRECTORY_PAGE = 60;

/** A score the viewer may not see is no score for ordering: public viewers rank public scores, members public and members-only ones;
 *  counterparty-only scores rank last for everybody but the record itself (SPEC §How a record looks · U2; P1-3, P2-9). Reads `c.score_audience`. */
export function orderableScoreFor(viewer: Pick<Actor, "operator"> | null) {
  const audiences = viewer?.operator ? ["public", "members", "counterparties", "nobody"] : viewer ? ["public", "members"] : ["public"];
  return sql`case when c.score_audience in (${sql.join(audiences.map((a) => sql.lit(a)))}) then c.score else null end`;
}

export async function companies(params: DirectoryParams, viewerCompanyId: string | null, viewer: Actor | null = null) {
  return (await companiesPage(params, viewerCompanyId, viewer)).rows;
}

/** One page of the directory and whether another follows. Offset paging: the order is computed (score audience, delivery counts) and
 *  rows are redacted after the query, so a keyset on the SQL row would not survive the resolver; a page can be shorter than `limit`. */
export async function companiesPage(params: DirectoryParams, viewerCompanyId: string | null, viewer: Actor | null = null) {
  const limit = Math.min(params.limit ?? DIRECTORY_PAGE, 200);
  const page = Math.max(1, Math.min(Math.floor(params.page ?? 1), 1000));
  const since = params.deliveredWithinDays ? new Date(Date.now() - params.deliveredWithinDays * 86400_000) : null;
  let q = db().selectFrom("companies as c")
    // delivered lately / in field / supplier counts credit counter-signed real work only, as the record does (0024, 24 E-8, 26 Q-12)
    .leftJoin(db().selectFrom("jobs").select(["holder_company_id", sql<number>`count(*)`.as("deliveries"), sql<Date | null>`max(confirmed_at)`.as("last_delivered")]).where(deliverySql()).groupBy("holder_company_id").as("d"), (j) => j.onRef("d.holder_company_id", "=", "c.id"))
    .leftJoin("availability as a", "a.company_id", "c.id")
    .select(["c.id", "c.handle", "c.name", "c.kind", "c.trade", "c.location", "c.size", "c.score", "c.headline", "c.description", "c.demo", "c.created_at", "d.deliveries", "d.last_delivered", "a.available", "a.note as availability_note", "a.until as available_until",
      "c.logo_file_id as logo", // the card's mark; named for its record field, so the resolver drops it where the company hid it
      faceSql("c.id").as("face"),
      sql<string[]>`coalesce((select array_agg(field_id order by field_id) from company_fields f where f.company_id = c.id and f.kind = 'worked'), '{}')`.as("fields"), // SPEC §Finding a company · 2: what they have actually worked in
      sql<string[]>`coalesce((select array_agg(field_id order by field_id) from company_fields f where f.company_id = c.id and f.kind = 'wanted'), '{}')`.as("wanted"),
      // what they have actually delivered, not only how many (SPEC §Finding a company · 5): the latest three titles both sides ticked, from
      // public jobs only, so a members', society's or direct job's title never reaches a page that anybody can read
      sql<string[]>`coalesce((select array_agg(x.title) from (select j.title from jobs j where j.holder_company_id = c.id and ${deliverySql("j")} and j.visibility = 'public' and not j.direct and j.field_id <> ${CAPITAL_FIELD} order by j.confirmed_at desc nulls last limit 3) x), '{}')`.as("delivered_titles")])
    .where("c.in_directory", "=", true).where("c.state", "=", "active").limit(limit + 1).offset((page - 1) * limit);
  if (!params.demo) q = q.where("c.demo", "=", false);
  if (params.q) q = q.where((eb) => eb.or([eb("c.name", "ilike", `%${likeTerm(params.q)}%`), eb("c.trade", "ilike", `%${likeTerm(params.q)}%`), eb("c.description", "ilike", `%${likeTerm(params.q)}%`), eb("c.headline", "ilike", `%${likeTerm(params.q)}%`)]));
  // declared, or actually delivered in it (SPEC §Finding a company · 5). Built with eb.or so it is bracketed: a raw `a or b` after the
  // listing, state and demo checks let any company that had delivered in the field skip all three (C.md C8).
  if (params.field) { const field = params.field; q = q.where((eb) => eb.or([
    eb.exists(eb.selectFrom("company_fields as f").select("f.company_id").whereRef("f.company_id", "=", "c.id").where("f.field_id", "=", field)),
    eb.exists(eb.selectFrom("jobs as j").select("j.id").whereRef("j.holder_company_id", "=", "c.id").where("j.field_id", "=", field).where(deliverySql("j"))),
  ])); }
  if (params.industry) q = q.where(inIndustrySql("c.id", params.industry));
  if (params.ids) q = params.ids.length ? q.where("c.id", "in", params.ids) : q.where(sql<boolean>`false`);
  if (params.location) q = q.where("c.location", "ilike", `%${likeTerm(params.location)}%`);
  if (params.size) q = q.where("c.size", "=", params.size);
  if (params.scoreMin !== undefined) q = q.where("c.score", ">=", params.scoreMin);
  if (params.available) q = q.where("a.available", "=", true).where((eb) => eb.or([eb("a.until", "is", null), eb("a.until", ">=", sql<Date>`current_date`)]));
  if (since) q = q.where("d.last_delivered", ">=", since);
  const orderableScore = orderableScoreFor(viewer);
  const sort = params.sort ?? "deliveries";
  if (sort === "score") q = q.orderBy(sql`${orderableScore} desc nulls last`).orderBy("c.name");
  else if (sort === "recent") q = q.orderBy(sql`d.last_delivered desc nulls last`).orderBy("c.name");
  else if (sort === "name") q = q.orderBy("c.name");
  else q = q.orderBy(sql`coalesce(d.deliveries, 0) desc`).orderBy(sql`${orderableScore} desc nulls last`).orderBy("c.name");
  q = q.orderBy("c.id"); // a total order, so a page boundary never repeats or skips a company (P2-8)
  // the resolver decides what each row shows this viewer; a row that matched only on a field it hides from them is dropped, or the filter itself would leak it
  const needle = params.q?.toLowerCase();
  const raw = await q.execute();
  const more = raw.length > limit;
  const rows = (await redactForViewer(db(), viewer, raw.slice(0, limit)))
    .filter((r) => !((params.location && r.hidden.includes("location")) || (params.size && r.hidden.includes("size")) || (params.scoreMin !== undefined && r.hidden.includes("score")) || (params.field && r.hidden.includes("fields"))))
    .map((r) => (r.hidden.includes("fields") ? { ...r, wanted: [] as string[] } : r)) // what they want to be found for follows the same audience as their fields
    // a word that matched only in a field the viewer may not see is no match at all
    .filter((r) => !needle || [r.name, r.trade, r.description, r.headline].some((v) => typeof v === "string" && v.toLowerCase().includes(needle)));
  if (sort === "score") rows.sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.name.localeCompare(b.name)); // self and counterparty views may see more than the SQL order assumed
  // mutuals: companies the viewer has worked with that have also worked with this result (SPEC §Finding a company · 7)
  // the same rule as the pair page's mutualsWith: the viewer's own lines, the result's open lines only (QA W3-1)
  const ids = rows.map((r) => r.id);
  const mutuals = viewerCompanyId && ids.length ? (await sql<{ result_id: string; n: string }>`
    with partners as (
      select holder_company_id as p from jobs where ${LINE} and company_id = ${viewerCompanyId}
      union select company_id as p from jobs where ${LINE} and holder_company_id = ${viewerCompanyId}
    ),
    links as (
      select company_id as r, holder_company_id as p from jobs where ${OPEN_LINE} and company_id = any(${ids}::uuid[]) and holder_company_id in (select p from partners)
      union select holder_company_id as r, company_id as p from jobs where ${OPEN_LINE} and holder_company_id = any(${ids}::uuid[]) and company_id in (select p from partners)
    )
    select r as result_id, count(distinct p)::text as n from links where p <> ${viewerCompanyId} and p <> r group by r`.execute(db())).rows : [];
  return { rows: rows.map((r) => ({ ...r, deliveries: Number(r.deliveries ?? 0), mutuals: Number(mutuals.find((m) => m.result_id === r.id)?.n ?? 0) })), page, more };
}

/** The shortlist, side by side. The GBP volume sums only public, open-market jobs, and only from FEW of them: a members', room's or direct
 *  job's price never reaches another company's page (24 E-9). A demo job counts toward no real company, and a demo company is marked (24 E-16).
 *  The account state stays out: a restriction is between the company and Pantara. */
export async function shortlistOf(companyId: string, personId: string, viewer: Actor | null = null) {
  const list = await db().selectFrom("shortlists").select("id").where("company_id", "=", companyId).where("person_id", "=", personId).executeTakeFirst(); // one member's own list (SPEC l.234)
  if (!list) return [];
  const real = sql`not j.demo and not p.demo`;
  const open = sql`j.visibility = 'public' and not j.direct and j.currency = 'GBP' and ${real}`;
  const rows = await db().selectFrom("shortlist_items as s").innerJoin("companies as c", "c.id", "s.company_id").leftJoin("availability as a", "a.company_id", "c.id")
    .leftJoin(db().selectFrom("jobs as j").innerJoin("companies as p", "p.id", "j.company_id").select(["j.holder_company_id", sql<number>`count(*)`.as("all_deliveries"), sql<number>`count(*) filter (where ${real})`.as("real_deliveries"),
      sql<string>`coalesce(sum(j.price) filter (where ${open}), 0)::text`.as("volume"), sql<number>`count(*) filter (where ${open})`.as("volume_n"), sql<number>`count(*) filter (where j.currency <> 'GBP')`.as("other_currency"), sql<Date | null>`max(j.confirmed_at)`.as("last_delivered")])
      .where(settledSql("j")).groupBy("j.holder_company_id").as("d"), (j) => j.onRef("d.holder_company_id", "=", "c.id"))
    .select(["c.id", "c.handle", "c.name", faceSql("c.id").as("face"), "c.trade", "c.location", "c.size", "c.score", "c.score_components", "c.score_detail", "c.demo", "s.note", "s.added_at", "d.all_deliveries", "d.real_deliveries", "d.volume", "d.volume_n", "d.other_currency", "d.last_delivered", "a.available",
      sql<string[]>`coalesce((select array_agg(f.name order by f.position) from company_fields cf join fields f on f.id = cf.field_id where cf.company_id = c.id and cf.kind = 'worked'), '{}')`.as("fields")])
    .where("s.shortlist_id", "=", list.id).orderBy("s.added_at", "desc").execute();
  return (await redactForViewer(db(), viewer, rows)).map(({ all_deliveries, real_deliveries, volume, volume_n, ...r }) => ({ ...r,
    deliveries: Number((r.demo ? all_deliveries : real_deliveries) ?? 0),
    volume: Number(volume_n ?? 0) >= FEW ? BigInt(volume ?? "0") : null, // fewer than three: the sum would be their prices
    // the parts go only where the company shows how its score is made (0047), or to the company itself
    otherCurrency: Number(r.other_currency ?? 0), components: r.score === null || (r.score_detail !== "full" && r.id !== viewer?.companyId) ? null : (r.score_components as Components) }));
}

/** Suppliers for a posted job: who has delivered confirmed work in that field, most first; nothing when nobody has (SPEC §Finding a company · 10, U4). */
export async function suppliersFor(jobId: string, limit = 10, viewer: Actor | null = null) {
  const job = await db().selectFrom("jobs").select(["field_id", "company_id", "job_type_code"]).where("id", "=", jobId).executeTakeFirst();
  if (!job) return [];
  return suppliersInField(job.field_id, { exclude: job.company_id, typeCode: job.job_type_code, limit }, viewer);
}

/** Who has delivered confirmed work in a field, most first: only companies still listed in the directory (P1-3, P2-9; SPEC §Finding a company · U1),
 *  ranked by what they delivered and then by a score this viewer may see, never by one hidden from them; each row redacted by the resolver. */
export async function suppliersInField(fieldId: string, o: { exclude?: string | null; typeCode?: string | null; limit?: number }, viewer: Actor | null = null) {
  let q = db().selectFrom("jobs as j").innerJoin("companies as c", "c.id", "j.holder_company_id").leftJoin("availability as a", "a.company_id", "c.id")
    .select(["c.id", "c.handle", "c.name", "c.score", "a.available", sql<number>`count(*)`.as("n"), sql<number>`count(*) filter (where j.job_type_code = ${o.typeCode ?? ""})`.as("same_type"), sql<Date>`max(j.confirmed_at)`.as("last")])
    .where(deliverySql("j")).where("j.field_id", "=", fieldId).where("c.state", "=", "active").where("c.demo", "=", false).where("c.in_directory", "=", true);
  if (o.exclude) q = q.where("j.holder_company_id", "<>", o.exclude);
  const rows = await q.groupBy(["c.id", "c.handle", "c.name", "c.score", "c.score_audience", "a.available"]).orderBy(sql`count(*) filter (where j.job_type_code = ${o.typeCode ?? ""}) desc`).orderBy(sql`count(*) desc`)
    .orderBy(sql`${orderableScoreFor(viewer)} desc nulls last`).orderBy("c.name").limit(o.limit ?? 10).execute();
  return (await redactForViewer(db(), viewer, rows)).map((r) => ({ ...r, n: Number(r.n), same_type: Number(r.same_type) }));
}
