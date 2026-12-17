// Reads for the market, a job, drafts and templates. Visibility is SQL (SPEC §The market · U1).
import { inIndustrySql } from "@/core/industry-reads";
import { cache } from "react";
import { sql, type Kysely, type RawBuilder, type Expression, type ExpressionBuilder, type SqlBool } from "kysely";
import { db } from "@/core/db/client";
import { fmt } from "@/core/money";
import { trustOf, accreditedRaiserSql, raiseInPlanSql, waitsOnPoster, type Trust } from "@/core/trust";
import { allowed, jobNeeds } from "@/core/authz";
import type { DB } from "@/core/db/types";
import type { Actor } from "@/core/session";
import { redactForViewer } from "@/core/visibility";
import { likeTerm } from "@/core/text";
import { ttlCache } from "@/core/ttl-cache";
import { quantile, settledSince } from "@/core/stats";
import { handOnLapsed, HAND_ON_DAYS, type PaymentTerms } from "./schema";
import { pastDeadline, PAST_DEADLINE } from "./reach";
import { fieldsOf, type SavedSearchParams } from "./search-href";
import { dayEdge } from "@/core/params";
import { DEFAULT_FMT } from "@/core/when";
import { faceSql } from "@/core/faces";
import { planFor, type Plan } from "@/core/plans";

export type Viewer = Pick<Actor, "personId" | "companyId" | "operator"> | null;

/** What a viewer may see: public to anyone; members-only to the signed-in; a society's jobs to that room's members or the parties (SPEC §Societies · U5).
 *  A direct job (offered to one company instead of posted openly, SPEC §Posting · 5) is seen only by its parties and the companies it was
 *  offered to, whatever its visibility says (C.md C6: a direct offer was members-only, so every member could see and take it). */
export function visibleTo(viewer: Viewer) {
  return (eb: ExpressionBuilder<DB, "jobs">) => {
    if (viewer?.operator) return eb.lit(true);
    if (!viewer?.personId) return eb.and([eb("jobs.visibility", "=", "public"), eb("jobs.direct", "=", false), eb("jobs.field_id", "<>", CAPITAL_FIELD)]);
    const c = viewer.companyId;
    const scope = eb.or([
      eb("jobs.visibility", "=", "public"),
      eb("jobs.visibility", "=", "members"),
      ...(c ? [
        eb("jobs.company_id", "=", c), eb("jobs.holder_company_id", "=", c),
        eb.and([eb("jobs.visibility", "=", "society"), eb.exists(eb.selectFrom("society_members as sm").select("sm.society_id").whereRef("sm.society_id", "=", "jobs.society_id").where("sm.company_id", "=", c).where("sm.left_at", "is", null))]),
      ] : []),
    ]);
    const offered = eb.or([
      eb("jobs.direct", "=", false),
      ...(c ? [
        eb("jobs.company_id", "=", c), eb("jobs.holder_company_id", "=", c),
        eb.exists(eb.selectFrom("job_invitations as ji").select("ji.id").whereRef("ji.job_id", "=", "jobs.id").where("ji.company_id", "=", c).where("ji.state", "in", ["sent", "accepted"])),
      ] : []),
    ]);
    // a capital job (a raise) is read only inside the Capital tab, by a company that passed the investor check, and by its own parties
    // (Pantara-Capital-Tab.pdf "only accepted members see the tab"; client call 2026-11-07, 21:29)
    // and only within the investor's plan: Investor sees raises of 50,000 or below, Pro every raise (Capital Tab "two plans"; 0091)
    const capital = eb.or([eb("jobs.field_id", "<>", CAPITAL_FIELD), ...(c ? [eb("jobs.company_id", "=", c), eb("jobs.holder_company_id", "=", c), eb.and([investorSql(c), raiseInPlanSql(c, sql.ref("jobs.price")) as never])] : [])]);
    return eb.and([scope, offered, capital]);
  };
}

/** The field a raise is posted in, read only by checked investors (see visibleTo). */
export const CAPITAL_FIELD = "CP";
/** The company holds a passed investor check that has not lapsed: what reads other companies' raises in the Capital tab (0090). */
export const investorSql = (companyId: string) => sql<SqlBool>`exists (select 1 from identity_checks ic where ic.kind = 'investor' and ic.state = 'passed' and ic.company_id = ${companyId} and (ic.expires_at is null or ic.expires_at > now()))`;

export type ViewerClass = "operator" | "anon" | "member";
/** The classes of viewer whose shared part of visibleTo is the same for every one of them: the key a shared figure is cached under. */
export const viewerClass = (v: Viewer): ViewerClass => (v?.operator ? "operator" : v?.personId ? "member" : "anon");
/** The part of visibleTo every viewer of the class sees: public (and members-only once signed in), never direct or a room's (25 F-6). */
export function commonTo(cls: ViewerClass) {
  return (eb: ExpressionBuilder<DB, "jobs">) => cls === "operator" ? eb.lit(true)
    : eb.and([cls === "anon" ? eb("jobs.visibility", "=", "public") : eb("jobs.visibility", "in", ["public", "members"]), eb("jobs.direct", "=", false), eb("jobs.field_id", "<>", CAPITAL_FIELD)]);
}
/** What this viewer sees beyond its class's common part (its own room and direct jobs, its rooms', those offered to it): visibleTo minus
 *  commonTo, found through the company's own rows by index, never by scanning every job. Null when there is nothing beyond (25 F-6). */
export function beyondCommon(viewer: Viewer) {
  const c = viewer?.companyId;
  if (!c || viewer?.operator || !viewer?.personId) return null; // a member with no company sees exactly the common part
  return (eb: ExpressionBuilder<DB, "jobs">) => eb.and([visibleTo(viewer)(eb), eb.not(commonTo("member")(eb)),
    sql<SqlBool>`jobs.id in (select j.id from jobs j where j.company_id = ${c} union all select j.id from jobs j where j.holder_company_id = ${c}
      union all select j.id from jobs j join society_members sm on sm.society_id = j.society_id where sm.company_id = ${c} and sm.left_at is null
      union all select ji.job_id from job_invitations ji where ji.company_id = ${c} and ji.state in ('sent', 'accepted')
      union all select j.id from jobs j where j.field_id = ${CAPITAL_FIELD} and ${investorSql(c)})`]);
}
/** The same common part for another row alias (`j2`), to tell whether a pair or a holder is already counted there. */
const COMMON_J2 = sql<SqlBool>`(j2.visibility in ('public', 'members') and not j2.direct and not j2.demo and j2.field_id <> 'CP')`;

/** A real job (core/settled): re-exported so the modules that read it here keep one definition (26 Q-12). */
import { realJob, realSql, SETTLED_STATES, countsForSql } from "@/core/settled";
export { realJob };

/** Any signed-in member with no company of its own: what a figure shown to every member may read (public and members-only, never direct
 *  or a room's). For jobs that run with no viewer, such as the nightly price snapshot (24 E-6). */
export const ANY_MEMBER: Viewer = { personId: "any-member", companyId: null, operator: false };

/** Below this many jobs a figure is not shown: one or two jobs would give away a price (k-anonymity, 24 E-5/E-6/E-9/E-11/E-12). */
export const FEW = 3;

export type MarketParams = {
  /** the poster's industry: a sub-bracket or a whole bracket of the one list (client checklist, item 74.6) */ industry?: string;
  q?: string; field?: string; /** several fields at once (?field=PR,SC): the onboarding count and its "Take me to them" */ fields?: string[]; state?: string; priceMin?: bigint; priceMax?: bigint; dueBefore?: Date; paymentKind?: string; societyId?: string;
  /** one currency; a price range is always read in one (see priceCurrency) */ currency?: string;
  /** under a price sort, this currency's jobs come first; each currency is ordered on its own */ preferCurrency?: string;
  sort?: "newest" | "price_asc" | "price_desc" | "deadline" | "oldest" | "rated"; cursor?: string; limit?: number;
  /** Figure 9 lenses: jobs in a field the viewer has worked in; jobs re-cut from an earlier one. */
  fits?: boolean; recut?: boolean;
  /** the whole job paid in and held by Pantara: the Funded reading (Take-Rate §6) */ funded?: boolean;
  /** the Capital tab's list: raises only (everywhere else they are left out) */ capital?: boolean;
  /** the door's other readings: due within seven days; opened by nobody but the poster; hot right now (hotSql) */ soon?: boolean; quiet?: boolean; hot?: boolean;
  /** only the jobs the viewer's company saved: Saved, read on the Market itself */ saved?: boolean;
  /** the shape of the work: a step of a project, a job on its own, or one nothing unconfirmed holds back */ shape?: "project" | "solo" | "ready";
  /** Operator and House (Plans p2 "Market filters"): the poster's score at least this, posters who pay on time, posters new to Pantara */ posterScore?: number; paysOnTime?: boolean; newPosters?: boolean;
};

/** Pays on time: 16 of the score's 20 paying points, earned from the third confirmed job posted (records/score). */
export const PAYS_ON_TIME_POINTS = 16; // 80% of paying on time (20 under the four parts, Checklist 69; it was 20 of 25)
/** A new poster: a company that joined in the last 30 days. */
export const NEW_POSTER_DAYS = 30;

export const MARKET_STATES = new Set(["open", "accepted", "delivered", "confirmed", "paid", "disputed"]); // Figure 9 lists a Disputed row
export const marketState = (s: string | undefined) => (s && MARKET_STATES.has(s) ? s : "open");

/** The currency a price range is read in: the one chosen, else pounds. 80,000 minor units are £800 or $800, never both
 *  (C.md C7: $800 sat between £700 and £1,100), so a range never runs across currencies. */
export const priceCurrency = (p: Pick<MarketParams, "currency" | "priceMin" | "priceMax">) => p.currency ?? (p.priceMin !== undefined || p.priceMax !== undefined ? "GBP" : undefined);

/** Open and not yet past its deadline: what can still be taken. The hourly expiry catches up later; the market does not wait for it. */
export function takeable(now = new Date()) {
  return (eb: ExpressionBuilder<DB, "jobs">) => eb.and([eb("jobs.state", "=", "open"), eb.or([eb("jobs.deadline", "is", null), eb("jobs.deadline", ">", now)])]);
}

/** THE definition of an open job, for every figure that counts them (26 C-4: the landing page, home, the market's door and Prices read
 *  13, 15, 20 and 25): takeable now, on the open market (not direct, not a room's), real (no demo job or company: SPEC L625, L470), and
 *  posted by an active company. The caller adds the viewer's visibility; that, and only that, is why a stranger and a member differ. */
export function openJob(now = new Date()) {
  return (eb: ExpressionBuilder<DB, "jobs">) => eb.and([takeable(now)(eb), eb("jobs.direct", "=", false), eb("jobs.visibility", "<>", "society"), realJob(eb),
    eb.exists(eb.selectFrom("companies as op").select("op.id").whereRef("op.id", "=", "jobs.company_id").where("op.state", "=", "active"))]);
}
/** The settled states (26 C-4), defined once beside settledSql in core/settled and re-exported here for the figures that filter by state. */
export { SETTLED_STATES };
/** The one sentence that names those figures' source wherever they are shown (SPEC L637 "name every figure's source"). */
export const FIGURES_SOURCE = "Real jobs only. Open can still be taken; settled means both sides confirmed it.";

/** Every condition of the market's one query, shared by the list and its count so the heading and the list agree (SPEC §The market · U1). */
export function marketWhere(params: Omit<MarketParams, "sort" | "cursor" | "limit" | "preferCurrency">, viewer: Viewer) {
  return (eb: ExpressionBuilder<DB, "jobs">) => {
    const state = marketState(params.state);
    const cur = priceCurrency(params);
    const c: Expression<SqlBool>[] = [visibleTo(viewer)(eb), state === "open" ? takeable()(eb) : eb("jobs.state", "=", state),
      // a direct job is not on the market for anybody, the invitee and the poster included: the invitee reaches it from Requests or its
      // link, the poster from Work; its page says "not on the market", and the list must agree (verify-CD COULD-3)
      eb("jobs.direct", "=", false)];
    // raises are listed only in the Capital tab (Pantara-Capital-Tab.pdf "capital bricks only inside the tab"), never on the market
    c.push(params.capital ? eb("jobs.field_id", "=", CAPITAL_FIELD) : eb("jobs.field_id", "<>", CAPITAL_FIELD));
    if (params.field) c.push(eb("jobs.field_id", "=", params.field));
    if (params.fields?.length) c.push(eb("jobs.field_id", "in", params.fields));
    if (params.industry) c.push(inIndustrySql("jobs.company_id", params.industry));
    if (cur) c.push(eb("jobs.currency", "=", cur));
    if (params.priceMin !== undefined) c.push(eb("jobs.price", ">=", params.priceMin.toString()));
    if (params.priceMax !== undefined) c.push(eb("jobs.price", "<=", params.priceMax.toString()));
    if (params.dueBefore) c.push(eb("jobs.deadline", "<=", params.dueBefore));
    if (params.paymentKind) c.push(sql<boolean>`jobs.payment_terms->'kinds' ? ${params.paymentKind}`);
    // a room's job is the room's, not the open market's: it shows only when the room is chosen, and its card says so (25 T-4; SPEC L318)
    if (params.societyId) c.push(eb("jobs.society_id", "=", params.societyId)); else c.push(eb("jobs.visibility", "<>", "society"));
    if (params.q) c.push(sql<boolean>`jobs.search @@ websearch_to_tsquery('english', ${params.q})`);
    if (params.fits && viewer?.companyId) c.push(sql<boolean>`(exists (select 1 from company_fields cf where cf.company_id = ${viewer.companyId} and cf.field_id = jobs.field_id and cf.kind = 'worked') and jobs.company_id <> ${viewer.companyId})`);
    if (params.recut) c.push(eb("jobs.reposted_from", "is not", null));
    if (params.funded) c.push(sql<boolean>`exists (select 1 from holds fh where fh.job_id = jobs.id and fh.state = 'held')`); // paid in whole, held (Take-Rate §6)
    // the same windows the door counts (market-queries · doorOf), so a reading and the list it opens agree
    if (params.soon) c.push(sql<boolean>`(jobs.deadline > now() and jobs.deadline <= now() + interval '7 days')`);
    if (params.quiet) c.push(sql<boolean>`not exists (select 1 from job_looks lk where lk.job_id = jobs.id and lk.company_id <> jobs.company_id)`);
    if (params.hot) c.push(hotSql);
    if (params.saved) c.push(viewer?.companyId ? sql<boolean>`exists (select 1 from saved_jobs sv where sv.job_id = jobs.id and sv.company_id = ${viewer.companyId})` : sql<boolean>`false`);
    if (params.shape === "project") c.push(sql<boolean>`exists (select 1 from project_jobs pj where pj.job_id = jobs.id)`);
    if (params.shape === "solo") c.push(sql<boolean>`not exists (select 1 from project_jobs pj where pj.job_id = jobs.id)`);
    // a filter on the score reads only scores this viewer may see, as the directory orders (orderableScoreFor): else trying thresholds read
    // off a members-only or counterparty-only score from which jobs stayed (review W3-close). Paying on time is a part of the score: the same
    const seenScore = viewer?.operator ? sql<boolean>`true` : sql<boolean>`(pc.score_audience in (${sql.join((viewer ? ["public", "members"] : ["public"]).map((a) => sql.lit(a)))})${viewer?.companyId ? sql` or pc.id = ${viewer.companyId}` : sql``})`;
    if (params.posterScore) c.push(sql<boolean>`exists (select 1 from companies pc where pc.id = jobs.company_id and ${seenScore} and pc.score >= ${params.posterScore})`);
    if (params.paysOnTime) c.push(sql<boolean>`exists (select 1 from companies pc where pc.id = jobs.company_id and ${seenScore} and coalesce((pc.score_components->'paying'->>'points')::int, 0) >= ${PAYS_ON_TIME_POINTS})`);
    if (params.newPosters) c.push(sql<boolean>`exists (select 1 from companies pc where pc.id = jobs.company_id and pc.created_at > now() - make_interval(days => ${NEW_POSTER_DAYS}))`);
    if (params.shape === "ready") c.push(sql<boolean>`not exists (select 1 from project_dependencies d join jobs x on x.id = d.depends_on_job_id where d.job_id = jobs.id and x.state not in ('confirmed', 'paid'))`);
    return eb.and(c);
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Lexicographic "after the cursor row" over mixed directions: (k1 beyond c1) or (k1 = c1 and k2 beyond c2) or … Each cursor key is read
 *  from the cursor's own row by primary key; an unknown cursor reads nulls, so nothing follows it. */
function afterCursor(keys: [(t: string) => RawBuilder<unknown>, "asc" | "desc"][], cursor: string) {
  const cur = (k: (t: string) => RawBuilder<unknown>) => sql`(select ${k("c")} from jobs c where c.id = ${cursor}::uuid)`;
  const ors = keys.map(([k, d], i) => sql.join([...keys.slice(0, i).map(([e]) => sql`${e("jobs")} = ${cur(e)}`), d === "asc" ? sql`${k("jobs")} > ${cur(k)}` : sql`${k("jobs")} < ${cur(k)}`], sql` and `));
  return sql<boolean>`(${sql.join(ors.map((o) => sql`(${o})`), sql` or `)})`;
}

/** ONE query serves the market: filters, search, sort, paging, visibility (SPEC §The market · 1–4, 8, U1, U2, U5). */
/** A saved search run as its saver, read the way the Market reads the same address: "due by" a day takes in that whole day, a price range
 *  is in one currency, several fields match any of them. The count Saved shows and the alert a new match sends both come from here. */
/** `on`: the transaction to read in, when the caller holds one (jobs.saveSearch): a second connection taken while a transaction waits on
 *  a lock starved the pool when saves queued (review W3-close). */
export async function searchMatches(p: SavedSearchParams, viewer: Viewer, on: Kysely<DB> = db()) {
  // a search for raises reads Capital, where raises live (the Market leaves them out): raise alerts (Capital Tab)
  const { rows } = await market({ q: p.q, ...fieldsOf(p.field), ...(p.field === CAPITAL_FIELD ? { capital: true } : {}), priceMin: p.priceMin ? BigInt(p.priceMin) : undefined, priceMax: p.priceMax ? BigInt(p.priceMax) : undefined, currency: p.currency, paymentKind: p.paymentKind, state: p.state, dueBefore: dayEdge(p.dueBefore, DEFAULT_FMT.timezone, "end"), limit: 100 }, viewer, on);
  return rows;
}

/** "Hot right now": an open job that at least two other companies opened or saved in the last two days (a look is counted per company
 *  per day, so yesterday and today; a save by its hour). The door counts it and the reading filters by it, so the two agree. */
export const hotSql = sql<boolean>`((select count(distinct lk.company_id) from job_looks lk where lk.job_id = jobs.id and lk.company_id <> jobs.company_id and lk.day >= current_date - 1)
  + (select count(*) from saved_jobs sj where sj.job_id = jobs.id and sj.company_id <> jobs.company_id and sj.at > now() - interval '48 hours')) >= 2`;

export async function market(params: MarketParams, viewer: Viewer, on: Kysely<DB> = db()) {
  const limit = Math.min(params.limit ?? 30, 100);
  let q = on.selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id").innerJoin("fields as f", "f.id", "jobs.field_id")
    .select(["jobs.id", "jobs.code", "jobs.company_id", "jobs.title", "jobs.description", "jobs.field_id", "jobs.price", "jobs.currency", "jobs.deadline", "jobs.state", "jobs.visibility", "jobs.direct", "jobs.posted_at", "jobs.payment_terms", "jobs.kind", "jobs.holder_company_id", "jobs.company_id as poster_company_id", "jobs.card_bg", "jobs.criteria",
      sql<boolean>`(jobs.demo or poster.demo)`.as("demo"), // a demo company's job is a demonstration row too (26 C-2; SPEC L577)
      accreditedRaiserSql(sql.ref("poster.id")).as("poster_accredited"), // the accredited raiser badge on every raise it posts (Capital Tab "Badges")
      "poster.handle as poster_handle", "poster.name as poster_name", "poster.score as poster_score", "poster.logo_file_id as poster_logo", faceSql("poster.id").as("poster_face"), "f.name as field_name", "f.hue_room", "f.hue_deep", "f.requires_licence_kind"])
    .where(marketWhere(params, viewer)).where("poster.state", "=", "active");
  const sort = params.sort ?? "newest";
  // each sort is a list of keys over the job row; the cursor row's own keys bound the next page (keyset, P2-7)
  const ref = (t: string, c: string) => sql.ref(`${t}.${c}`);
  type Key = [(t: string) => RawBuilder<unknown>, "asc" | "desc"];
  const id = (d: "asc" | "desc"): Key => [(t) => sql`${ref(t, "id")}`, d];
  // a price sort ranks within a currency: the preferred one first, then the rest by code, each in price order
  const byCurrency: Key[] = [...(params.preferCurrency ? [[(t: string) => sql`(${ref(t, "currency")} = ${params.preferCurrency})`, "desc"] as Key] : []), [(t) => sql`${ref(t, "currency")}`, "asc"]];
  const keys: Key[] = sort === "price_asc" ? [...byCurrency, [(t) => sql`${ref(t, "price")}`, "asc"], id("asc")]
    : sort === "price_desc" ? [...byCurrency, [(t) => sql`${ref(t, "price")}`, "desc"], id("desc")]
    : sort === "deadline" ? [[(t) => sql`coalesce(${ref(t, "deadline")}, 'infinity'::timestamptz)`, "asc"], id("asc")] // nulls last
    : sort === "oldest" ? [[(t) => sql`${ref(t, "posted_at")}`, "asc"], id("asc")]
    // Capital: what checked investors said, recommendations less rejections, then the newest; never what anybody paid (Capital Tab "Ratings")
    : sort === "rated" ? [[(t) => sql`(select coalesce(sum(case rr.verdict when 'recommend' then 1 when 'reject' then -1 else 0 end), 0) from raise_ratings rr where rr.job_id = ${ref(t, "id")})`, "desc"], [(t) => sql`${ref(t, "posted_at")}`, "desc"], id("desc")]
    : [[(t) => sql`${ref(t, "posted_at")}`, "desc"], id("desc")];
  for (const [k, d] of keys) q = q.orderBy(k("jobs"), d);
  // cursor = the last row's id: rows strictly after it in this order, read from its own keys, never by reloading every id before it
  if (params.cursor && UUID.test(params.cursor)) q = q.where(afterCursor(keys, params.cursor));
  const rows = await q.limit(limit + 1).execute();
  // the poster's score follows its audience, the same rule as their record (SPEC §How a record looks · 5)
  const seen = new Map((await redactForViewer(on, viewer, [...new Map(rows.map((r) => [r.company_id, { id: r.company_id, score: r.poster_score }])).values()])).map((c) => [c.id, c.score]));
  const page = rows.slice(0, limit).map((r) => ({ ...r, poster_score: seen.get(r.company_id) ?? null, price: BigInt(r.price), paymentTerms: r.payment_terms as PaymentTerms }));
  return { rows: page, nextCursor: rows.length > limit ? page[page.length - 1]!.id : null };
}

/** One job as this viewer may see it. Kept for the request (React cache): the page and its metadata read it once (25 F-11). */
export const jobByCode = cache(async (code: string, viewer: Viewer) => {
  const job = await db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id").leftJoin("companies as holder", "holder.id", "jobs.holder_company_id").innerJoin("fields as f", "f.id", "jobs.field_id")
    .leftJoin("job_types as jt", "jt.code", "jobs.job_type_code")
    .leftJoin("conversations as room", (jn) => jn.onRef("room.job_id", "=", "jobs.id").on("room.kind", "=", "job")) // the room that opened on acceptance (Figure 6)
    .leftJoin("societies as soc", "soc.id", "jobs.society_id") // a room-only job names its room: whoever reads it is in that room (visibleTo)
    .selectAll("jobs")
    .select(accreditedRaiserSql(sql.ref("poster.id")).as("poster_accredited"))
    .select(["poster.handle as poster_handle", "poster.name as poster_name", "poster.score as poster_score", "holder.handle as holder_handle", "holder.name as holder_name", "holder.state as holder_state", "f.name as field_name", "f.hue_room", "f.hue_deep", "f.requires_licence_kind", "jt.name as job_type_name", "room.id as room_id", "poster.demo as poster_demo", "soc.name as society_name", "soc.slug as society_slug"])
    .where("jobs.code", "=", code.toUpperCase()).where(visibleTo(viewer)).executeTakeFirst();
  if (!job) return null;
  return { ...job, demo: job.demo || job.poster_demo /* a demo company's job is marked too (26 C-2) */, price: BigInt(job.price), criteria: job.criteria as { text: string }[], paymentTerms: job.payment_terms as PaymentTerms, viewerIsPoster: !!viewer?.companyId && viewer.companyId === job.company_id, viewerIsHolder: !!viewer?.companyId && viewer.companyId === job.holder_company_id };
});

/** Whether a viewer reads the names of the people on a job: its two parties and operators; anyone else reads companies only (24 E-7). */
export function namesPeopleOn(viewer: Viewer, job: { company_id: string; holder_company_id: string | null }): boolean {
  return !!viewer?.operator || (!!viewer?.companyId && (viewer.companyId === job.company_id || viewer.companyId === job.holder_company_id));
}

/** Everything that happened to a job, with dates and actors (SPEC §A job · 2, U6). `who` is what the page shows: the company; an operator's
 *  act reads "Pantara"; a person's name (`actor_name`) only to the two parties and operators; never an email (24 E-7). */
export async function historyOf(jobId: string, viewer: Viewer = null) {
  const job = await db().selectFrom("jobs").select(["company_id", "holder_company_id"]).where("id", "=", jobId).executeTakeFirst();
  const named = !!job && namesPeopleOn(viewer, job);
  const rows = await db().selectFrom("events").leftJoin("persons as p", "p.id", "events.actor_person_id").leftJoin("companies as c", "c.id", "events.actor_company_id")
    .select(["events.id", "events.at", "events.name", "events.data", "events.actor_person_id", "p.name as person_name", "p.is_operator", "c.name as company_name", "c.handle as actor_handle"])
    .where("events.subject_type", "=", "job").where("events.subject_id", "=", jobId).orderBy("events.at", "asc").execute();
  return rows.map(({ actor_person_id, person_name, is_operator, company_name, ...e }) => {
    const staff = !company_name && !!is_operator; // an operator's act carries no company
    const actor_name = named && (!staff || !!viewer?.operator) ? person_name : null;
    const actor_company = company_name ?? (staff ? "Pantara" : null);
    return { ...e, actor_company, actor_name, who: actor_company ?? actor_name ?? (actor_person_id ? "A member" : "Pantara") };
  });
}

export async function draftsOf(companyId: string) {
  return db().selectFrom("job_drafts").select(["id", "body", "updated_at", "person_id"]).where("company_id", "=", companyId).orderBy("updated_at", "desc").limit(20).execute();
}
export async function draftById(id: string, companyId: string) {
  return db().selectFrom("job_drafts").select(["id", "body"]).where("id", "=", id).where("company_id", "=", companyId).executeTakeFirst();
}
export async function templatesOf(companyId: string) {
  return db().selectFrom("job_templates").select(["id", "name", "body", "created_at"]).where("company_id", "=", companyId).orderBy("created_at", "desc").execute();
}
export async function jobTypes() {
  return db().selectFrom("job_types").select(["code", "field_id", "name"]).where("active", "=", true).orderBy("position").execute();
}
/** What settled work of each field, and each type inside it, went for: the median and the middle half, per currency, for the price
 *  line on Post a job. The same rule as prices.typicalPrice: confirmed or paid, real jobs any member may see (never a direct or room job,
 *  24 E-6, E-16), thin under three. */
export type TypicalRow = { fieldId: string; typeCode: string | null; currency: string; n: number; p25: string | null; p50: string | null; p75: string | null };
export async function typicalPrices(): Promise<TypicalRow[]> {
  const rows = await db().selectFrom("jobs").select(["field_id", "job_type_code", "currency", sql<string[]>`array_agg(price::text order by price)`.as("prices"), sql<number>`grouping(job_type_code)`.as("whole")])
    .where("state", "in", ["confirmed", "paid"]).where(realJob).where(visibleTo(ANY_MEMBER)).where("decided_by_operator", "=", false).where("confirmed_at", ">=", settledSince()) // prices.typicalPrice's rule (0024)
    .groupBy(sql`grouping sets ((field_id, currency), (field_id, job_type_code, currency))`).execute();
  return rows.flatMap((r) => {
    const vals = (r.prices ?? []).map(BigInt); const n = vals.length;
    if (Number(r.whole) === 0 && r.job_type_code === null) return []; // jobs posted with no type: already in the field's own row
    const at = (p: number) => (n < FEW ? null : quantile(vals, p).toString());
    return [{ fieldId: r.field_id, typeCode: r.job_type_code, currency: r.currency, n, p25: at(0.25), p50: at(0.5), p75: at(0.75) }];
  });
}
export async function postedBy(companyId: string, limit = 50) {
  return db().selectFrom("jobs").select(["id", "code", "title", "state", "visibility", "direct", "price", "currency", "deadline", "posted_at"]).where("company_id", "=", companyId).orderBy("posted_at", "desc").limit(limit).execute();
}

export async function questionsOf(jobId: string) {
  return db().selectFrom("job_questions as q").innerJoin("companies as c", "c.id", "q.asked_by_company_id").leftJoin("persons as p", "p.id", "q.answered_by_person_id")
    .select(["q.id", "q.body", "q.answer", "q.answered_at", "q.created_at", "c.name as asked_by", "c.handle as asked_by_handle", faceSql("c.id").as("asked_by_face"), "p.name as answered_by"]).where("q.job_id", "=", jobId).orderBy("q.created_at").execute();
}
export async function offersOf(jobId: string, viewer: Viewer) {
  // the poster sees every proposed offer; an offerer sees their own
  let q = db().selectFrom("counter_offers as o").innerJoin("companies as c", "c.id", "o.by_company_id").innerJoin("jobs", "jobs.id", "o.job_id")
    .select(["o.id", "o.price", "o.currency", "o.deadline", "o.note", "o.state", "o.created_at", "o.by_company_id", "c.name as by_name", "c.handle as by_handle", faceSql("c.id").as("by_face")]).where("o.job_id", "=", jobId).orderBy("o.created_at", "desc");
  if (!viewer?.operator) q = q.where((eb) => viewer?.companyId ? eb.or([eb("jobs.company_id", "=", viewer.companyId), eb("o.by_company_id", "=", viewer.companyId)]) : eb.lit(false));
  return (await q.execute()).map((o) => ({ ...o, price: o.price === null ? null : BigInt(o.price) }));
}
export async function invitationsOf(jobId: string) {
  return db().selectFrom("job_invitations as i").innerJoin("companies as c", "c.id", "i.company_id").select(["i.id", "i.state", "i.created_at", "i.company_id", "c.name", "c.handle", faceSql("c.id").as("face")]).where("i.job_id", "=", jobId).orderBy("i.created_at", "desc").execute();
}
export async function invitationFor(jobId: string, companyId: string) {
  return db().selectFrom("job_invitations").select(["id", "state"]).where("job_id", "=", jobId).where("company_id", "=", companyId).executeTakeFirst();
}
/** Hand-ons of a job, for the poster, the two companies of each one and operators only (review 23 R-8). `live` is false once the job moved
 *  on from that holder or the agreement lapsed, so no stale Accept is offered (R-3). */
export async function handOnsOf(jobId: string, viewer: Pick<Actor, "companyId" | "operator"> | null) {
  let q = db().selectFrom("hand_ons as h").innerJoin("jobs as j", "j.id", "h.job_id").innerJoin("companies as f", "f.id", "h.from_company_id").innerJoin("companies as t", "t.id", "h.to_company_id")
    .select(["h.id", "h.state", "h.reason", "h.created_at", "h.decided_at", "h.from_company_id", "h.to_company_id", "f.name as from_name", faceSql("f.id").as("from_face"), "t.name as to_name", faceSql("t.id").as("to_face"), "j.state as job_state", "j.holder_company_id"]).where("h.job_id", "=", jobId).orderBy("h.created_at", "desc");
  if (!viewer?.operator) q = q.where((eb) => viewer?.companyId ? eb.or([eb("j.company_id", "=", viewer.companyId), eb("h.from_company_id", "=", viewer.companyId), eb("h.to_company_id", "=", viewer.companyId)]) : eb.lit(false));
  return (await q.execute()).map((h) => ({ ...h, live: h.job_state === "accepted" && h.holder_company_id === h.from_company_id && !(h.state === "poster_agreed" && handOnLapsed(h.decided_at)) }));
}
/** Each side's tick on each criterion, with who ticked it. */
/** Each side's ticks; who ticked is named only to the two parties and operators (24 E-7). */
export async function criterionTicksOf(jobId: string, viewer: Viewer = null) {
  const job = await db().selectFrom("jobs").select(["company_id", "holder_company_id"]).where("id", "=", jobId).executeTakeFirst();
  const named = !!job && namesPeopleOn(viewer, job);
  const rows = await db().selectFrom("criterion_ticks as t").innerJoin("persons as p", "p.id", "t.by_person_id").select(["t.criterion", "t.by_company_id", "t.at", "p.name as person"]).where("t.job_id", "=", jobId).orderBy("t.criterion").execute();
  return rows.map((r) => ({ ...r, person: named ? r.person : null }));
}

export async function confirmationsOf(jobId: string) {
  return db().selectFrom("confirmations as c").innerJoin("companies", "companies.id", "c.by_company_id").select(["c.by_company_id", "c.at", "c.note", "companies.name"]).where("c.job_id", "=", jobId).execute();
}
export type Delivery = { id: string; note: string | null; link: string | null; fileId: string | null; at: Date };
/** What came with the job's deliveries, newest first: for its two sides and an operator only, anyone else reads none (0133). */
export async function deliveriesOf(jobId: string, actor: { companyId: string | null; operator: boolean } | null): Promise<Delivery[]> {
  if (!actor?.companyId && !actor?.operator) return [];
  const rows = await db().selectFrom("job_deliveries as d").innerJoin("jobs as j", "j.id", "d.job_id").select(["d.id", "d.note", "d.link", "d.file_id", "d.created_at"]).where("d.job_id", "=", jobId)
    .$if(!actor.operator, (q) => q.where((eb) => eb.or([eb("j.company_id", "=", actor.companyId!), eb("j.holder_company_id", "=", actor.companyId!)]))).orderBy("d.created_at", "desc").execute();
  return rows.map((r) => ({ id: r.id, note: r.note, link: r.link, fileId: r.file_id, at: r.created_at }));
}
export async function isSaved(jobId: string, companyId: string | null) {
  if (!companyId) return false;
  return !!(await db().selectFrom("saved_jobs").select("job_id").where("job_id", "=", jobId).where("company_id", "=", companyId).executeTakeFirst());
}
/** A saved job is read through the visibility rule as it stands now: one the poster since moved into a room the saver is not in drops off (P2-5). */
export async function savedOf(companyId: string, viewer: Viewer) {
  return db().selectFrom("saved_jobs as s").innerJoin("jobs", "jobs.id", "s.job_id").innerJoin("fields as f", "f.id", "jobs.field_id").innerJoin("companies as poster", "poster.id", "jobs.company_id")
    .select(["jobs.id", "jobs.code", "jobs.title", "jobs.price", "jobs.currency", "jobs.deadline", "jobs.state", "f.name as field_name", "f.hue_room", "f.hue_deep", "poster.name as poster_name", "s.at"]).where("s.company_id", "=", companyId).where(visibleTo(viewer)).orderBy("s.at", "desc").execute();
}
export async function searchesOf(companyId: string) {
  return db().selectFrom("saved_searches").selectAll().where("company_id", "=", companyId).orderBy("created_at", "desc").execute();
}

export type WorkRow = Awaited<ReturnType<typeof workList>>["rows"][number];
/** `from` and `to` are instants, both inclusive: a page turns a typed day into its first and last moment in the member's zone (params.dayEdge). */
export type WorkFilters = { state?: string; field?: string; counterparty?: string; from?: Date; to?: Date };

/** One page of My Work: soonest deadline first, so the rows past it are mostly old finished jobs (P2-15). */
export const WORK_PAGE = 500;

/** The company's work, both sides, under the page's filters: every column a work card reads. The per-job counts are correlated on
 *  jobs.id, so they scale with the company's rows rather than grouping every confirmation, offer, question and hand-on (25 F-13). */
export function workBase(companyId: string, filters: WorkFilters = {}, offered = true) {
  // a hand-on the poster agreed and this company has yet to answer: the job is not its own yet, but accepting it is its move (review 23 R-7)
  const offeredTo = sql<boolean>`(jobs.state = 'accepted' and exists (select 1 from hand_ons hx where hx.job_id = jobs.id and hx.state = 'poster_agreed' and hx.to_company_id = ${companyId} and hx.from_company_id = jobs.holder_company_id and hx.decided_at >= ${new Date(Date.now() - HAND_ON_DAYS * 86400_000)}))`;
  let q = db().selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id").innerJoin("companies as poster", "poster.id", "jobs.company_id").leftJoin("companies as holder", "holder.id", "jobs.holder_company_id")
    .leftJoin("holds as hp", (j) => j.onRef("hp.job_id", "=", "jobs.id").on("hp.state", "=", "pending"))
    .select(["jobs.id", "jobs.code", "jobs.title", "jobs.state", "jobs.price", "jobs.currency", "jobs.deadline", "jobs.posted_at", "jobs.accepted_at", "jobs.handed_on_at", "jobs.delivered_at", "jobs.company_id", "jobs.holder_company_id", "jobs.route", "jobs.field_id", "jobs.demo",
      "f.name as field_name", "f.hue_solid", "f.hue_room", "f.hue_deep", "poster.name as poster_name", "poster.handle as poster_handle", faceSql("poster.id").as("poster_face"), "holder.name as holder_name", "holder.handle as holder_handle", faceSql("holder.id").as("holder_face"),
      // the card's picture and the two sides' logos: a work card wears the Market's face, so a job reads as the same card in both (2026-11-25)
      "jobs.card_bg", "poster.logo_file_id as poster_logo", "holder.logo_file_id as holder_logo",
      sql<string[] | null>`(select array_agg(c.by_company_id::text) from confirmations c where c.job_id = jobs.id)`.as("confirmed_by"),
      // when this company ticked, and the room the two sides share: a card says "waiting on them since" and links where to ask
      sql<Date | null>`(select c.at from confirmations c where c.job_id = jobs.id and c.by_company_id = ${companyId})`.as("my_confirmed_at"),
      sql<string | null>`(select r.id from conversations r where r.job_id = jobs.id and r.kind = 'job' limit 1)`.as("room_id"),
      sql<number>`(select count(*) from counter_offers x where x.job_id = jobs.id and x.state = 'proposed')`.as("offers"),
      sql<number>`(select count(*) from job_questions x where x.job_id = jobs.id and x.answered_at is null)`.as("questions"),
      sql<number>`(select count(*) from hand_ons x where x.job_id = jobs.id and x.state = 'proposed')`.as("hand_ons"),
      "hp.amount as hold_amount", "hp.currency as hold_currency", "hp.payer_sent_at as hold_sent_at", offeredTo.as("offered"), sql<boolean>`jsonb_array_length(jobs.criteria) = 0`.as("no_criteria")])
    // a handed-back job keeps its last holder in the row (records and the pair page count it from there), but it is no longer theirs:
    // it leaves the holder's list and export and stays on the poster's (C.md C11 counted it under "You are doing")
    .where((eb) => eb.or([eb("jobs.company_id", "=", companyId), eb.and([eb("jobs.holder_company_id", "=", companyId), eb("jobs.state", "<>", "handed_back")]), ...(offered ? [offeredTo] : [])]))
    .where("jobs.state", "<>", "draft");
  if (filters.state) q = q.where("jobs.state", "=", filters.state);
  if (filters.field) q = q.where("jobs.field_id", "=", filters.field);
  if (filters.counterparty) { // the other side by handle or by name, in part ("TC Poster" finds TC Poster Works); this company never matches itself
    const like = `%${likeTerm(filters.counterparty.replace(/^@/, ""))}%`;
    q = q.where((eb) => eb.or([
      eb.and([eb("jobs.company_id", "<>", companyId), eb.or([eb("poster.handle", "ilike", like), eb("poster.name", "ilike", like)])]),
      eb.and([eb("jobs.company_id", "=", companyId), eb.or([eb("holder.handle", "ilike", like), eb("holder.name", "ilike", like)])]),
    ]));
  }
  if (filters.from) q = q.where("jobs.posted_at", ">=", filters.from);
  if (filters.to) q = q.where("jobs.posted_at", "<=", filters.to);
  return q;
}
type WorkBaseRow = Awaited<ReturnType<ReturnType<typeof workBase>["execute"]>>[number];

/** The work list's own order: soonest deadline first, then the newest posted (P2-15). */
export const WORK_ORDER = sql`deadline asc nulls last, posted_at desc, id`;

/** The same rules as workRow, said in SQL over workBase as `w`, so My Work and Home count and band every row without reading them (25 F-2, F-13). */
export function workSql(companyId: string, now: number) {
  const me = companyId;
  const mine = sql<boolean>`coalesce(w.holder_company_id = ${me} and w.state <> 'handed_back', false)`; // an open job has no holder: never null, so "not mine" holds
  const overdue = sql<boolean>`coalesce(w.deadline < ${new Date(now)} and w.state in ('open', 'accepted', 'delivered'), false)`;
  const offered = sql<boolean>`(w.offered and not ${mine} and w.company_id <> ${me})`;
  const unfunded = sql<boolean>`(w.hold_amount is not null)`;
  // a transfer the poster said is sent is no longer their move: it waits on an operator to see it arrive (0055)
  const move = sql<boolean>`(${offered} or (w.state = 'open' and not ${mine} and (w.offers > 0 or w.questions > 0)) or (w.state = 'accepted' and not ${mine} and (w.hand_ons > 0 or (${unfunded} and w.hold_sent_at is null)))
    or (w.state = 'accepted' and ${mine}) or (w.state = 'delivered' and not (${me}::text = any(coalesce(w.confirmed_by, '{}')))))`;
  const fundWait = sql<boolean>`(${unfunded} and ${mine} and w.state = 'accepted')`;
  return {
    mine, overdue, offered, move, fundWait, ready: sql<boolean>`(${move} and not ${fundWait})`,
    side: sql<"held" | "issued" | null>`(case when ${mine} or ${offered} then 'held' when w.company_id = ${me} then 'issued' end)`,
    // bandOf in SQL: first match wins
    band: sql<string>`(case when w.state = 'disputed' then 'frozen' when w.state = 'confirmed' then 'owed' when ${overdue} then 'overdue'
      when w.state in ('open', 'accepted', 'delivered') and w.deadline is not null then (case when w.deadline < ${new Date(now + 7 * 86400_000)} then 'week' else 'later' end)
      when w.state in ('open', 'accepted', 'delivered') then (case when ${move} and not ${fundWait} then 'move' else 'undated' end) else 'rest' end)`, // 26 V-2
  };
}

/** One work row with its move, who it waits on and the funding note: the sentences the job page says (SPEC §The work list · 3, U3). */
export function workRow(companyId: string, now = new Date()) {
  return <R extends WorkBaseRow>(r: R) => {
    const mine = r.holder_company_id === companyId && r.state !== "handed_back";
    const confirmedBy = r.confirmed_by ?? [];
    const iConfirmed = confirmedBy.includes(companyId);
    // what is this company's move right now (SPEC §The work list · 3, U3)
    let move: string | null = null;
    const unfunded = r.hold_amount !== null && r.hold_amount !== undefined; // a pending hold: the poster pays before the holder is owed anything
    const sent = unfunded && !!r.hold_sent_at; // the poster said the transfer is on its way; an operator has not seen it arrive yet
    const fund = unfunded && !sent ? `fund ${fmt(BigInt(r.hold_amount!), r.hold_currency ?? r.currency)}` : null; // the poster's move: the price and the fee on top
    // what the holder waits on is the price, as the job page and the note say (2026-11-23): the fee on top is the poster's to pay, not theirs
    const holderFund = unfunded && !sent ? `fund ${fmt(BigInt(r.price), r.currency)}` : null;
    const offered = !!r.offered && !mine && r.company_id !== companyId;
    if (offered) move = "accept a hand-on";
    else if (r.state === "open" && !mine && (Number(r.offers ?? 0) > 0 || Number(r.questions ?? 0) > 0)) move = Number(r.offers ?? 0) > 0 ? "decide an offer" : "answer a question";
    else if (r.state === "accepted" && !mine && Number(r.hand_ons ?? 0) > 0) move = "decide a hand-on"; // a decision somebody waits on comes before paying in
    else if (r.state === "accepted" && !mine && fund) move = fund;
    else if (r.state === "accepted" && mine) move = "deliver";
    else if (r.state === "delivered" && !iConfirmed) move = "confirm";
    // who the row waits on when it is not this company's move (clarity review, 2026-10-15)
    const other = mine ? r.poster_name : r.holder_name ?? "a company";
    const fundingNote = unfunded && mine ? (sent ? `${r.poster_name} says ${fmt(BigInt(r.price), r.currency)} is sent; nothing is held until an operator sees it arrive, and you are told when it does` : `${r.poster_name} has not funded ${fmt(BigInt(r.price), r.currency)} yet; you are told when it is in` /* the holder's price; the take rate on top is the payer's */) : null;
    const waitsOn = move ? null
      : r.state === "open" ? "a company to accept"
      : r.state === "accepted" ? (sent && !mine ? "an operator to see your transfer arrive" : holderFund && mine ? `${r.poster_name} to ${holderFund}` : `${other} to deliver`)
      : r.state === "delivered" ? `${other} to confirm`
      : r.state === "disputed" ? "an operator to decide the dispute"
      : null;
    const overdue = !!r.deadline && new Date(r.deadline) < now && ["open", "accepted", "delivered"].includes(r.state);
    // the holder may deliver before the money is in, but nothing tells them to: the card and the door wait on the funding
    const fundWait = unfunded && mine && r.state === "accepted" ? (sent ? `an operator to see the transfer from ${r.poster_name} arrive` : `${r.poster_name} to ${holderFund}`) : null;
    return { ...r, price: BigInt(r.price), mine, confirmedBy, iConfirmed, move, waitsOn, fundingNote, fundWait, overdue, offered, offers: Number(r.offers ?? 0), questions: Number(r.questions ?? 0), handOns: Number(r.hand_ons ?? 0) };
  };
}

/** Both sides of a company's work, split into what is theirs to move and what waits on somebody else (SPEC §The work list · 1–4, U1, U3).
 *  `limit`/`offset` page it; `more` says rows follow, so nothing past the page drops silently (P2-15). */
export async function workList(companyId: string, filters: WorkFilters = {}, page: { limit?: number; offset?: number; /** false leaves out jobs only offered by a hand-on (the export) */ offered?: boolean } = {}) {
  const limit = Math.max(1, Math.min(page.limit ?? WORK_PAGE, 5000)); const offset = Math.max(0, page.offset ?? 0);
  const got = await workBase(companyId, filters, page.offered !== false).orderBy(sql`jobs.deadline asc nulls last`).orderBy("jobs.posted_at", "desc").orderBy("jobs.id").limit(limit + 1).offset(offset).execute();
  const more = got.length > limit;
  const rows = got.slice(0, limit).map(workRow(companyId));
  return {
    rows, more, offset, limit,
    toMove: rows.filter((r) => r.move),
    waiting: rows.filter((r) => !r.move && ["open", "accepted", "delivered", "disputed"].includes(r.state)),
    overdue: rows.filter((r) => r.overdue),
    next: rows.filter((r) => !r.overdue && r.deadline && ["open", "accepted", "delivered"].includes(r.state)).slice(0, 5),
    done: rows.filter((r) => ["confirmed", "paid"].includes(r.state)),
    ended: rows.filter((r) => ["withdrawn", "expired", "handed_back"].includes(r.state)),
  };
}

/** Home's line and its "waiting on you": counts and sums in SQL over every row, plus the first few moves, never the whole list (25 F-13). */
export async function workFigures(companyId: string, moves = 6, waiting = 6) {
  const now = Date.now(); const w = workSql(companyId, now); const base = workBase(companyId).as("w");
  const counts = countsForSql(companyId, "w"); // a real company's figures count no demo row; a demo company's own rows are its own (core/settled)
  const [fig, owed, top, rest] = await Promise.all([
    db().selectFrom(base).select([
      sql<number>`count(*) filter (where ${counts})`.as("total"),
      sql<number>`count(*) filter (where ${counts} and ${w.mine} and w.state in ('accepted', 'delivered', 'disputed'))`.as("held"),
      sql<number>`count(*) filter (where ${counts} and ${w.overdue})`.as("overdue"),
      sql<number>`count(*) filter (where ${counts} and w.state in ('open', 'accepted', 'delivered', 'disputed'))`.as("active"),
      sql<number>`count(*) filter (where ${counts} and ${w.move})`.as("to_move"),
      sql<number>`count(*) filter (where ${counts} and ${w.ready})`.as("ready"),
      sql<number>`count(*) filter (where not ${counts} and ${w.move})`.as("uncounted"),
    ]).executeTakeFirst(),
    db().selectFrom(base).select(["w.currency", sql<string>`sum(w.price)::text`.as("minor")]).where(sql<boolean>`${counts} and ${w.mine} and w.state in ('delivered', 'confirmed')`).groupBy("w.currency").execute(),
    db().selectFrom(base).selectAll("w").where(w.move).orderBy(WORK_ORDER).limit(moves).execute(),
    // the rest of what is in play, waiting on the other side: the prototype's shelf shows these after the moves, each saying who it waits on
    db().selectFrom(base).selectAll("w").where(sql<boolean>`not ${w.move} and w.state in ('accepted', 'delivered', 'disputed') and ${counts}`).orderBy(WORK_ORDER).limit(waiting).execute(),
  ]);
  return {
    total: Number(fig?.total ?? 0), held: Number(fig?.held ?? 0), overdue: Number(fig?.overdue ?? 0), active: Number(fig?.active ?? 0),
    toMove: Number(fig?.to_move ?? 0), ready: Number(fig?.ready ?? 0), /** moves drawn from demo rows this company's figures do not count */ uncounted: Number(fig?.uncounted ?? 0),
    owed: Object.fromEntries(owed.map((o) => [o.currency, BigInt(o.minor)])) as Record<string, bigint>,
    moves: top.map(workRow(companyId, new Date(now))),
    /** in play and not this company's move, soonest deadline first: counted rows only */ waiting: rest.map(workRow(companyId, new Date(now))),
  };
}

/** How many companies opened this job in the last seven days, other than its two parties: a number, never a list (SPEC §A job · 8). */
export async function lookingNow(jobId: string): Promise<number> {
  const r = await db().selectFrom("job_looks").select((eb) => eb.fn.count<number>("company_id").distinct().as("n")).where("job_id", "=", jobId).where("day", ">=", sql<Date>`current_date - 7`).executeTakeFirst();
  return Number(r?.n ?? 0);
}

export type AcceptGate = { ok: true } | { ok: false; why: string; /** the identity check is all that stands between this member and Accept */ identityOnly?: boolean };

/** The accept rule on known trust; identityOnly when the same rule passes once the identity check does, so the screen can send
 *  the member to the check instead of drawing a button that refuses after the press. */
export function acceptVerdict(actor: Actor, job: { company_id: string; field_id: string; requires_licence_kind: string | null; deadline?: Date | null }, t: Trust): AcceptGate {
  if (job.company_id !== actor.companyId && pastDeadline(job.deadline)) return { ok: false, why: PAST_DEADLINE }; // the act refuses it too, swept or not
  const subject = { companyId: job.company_id, fieldId: job.field_id, identityPassed: t.identityPassed, investorPassed: t.investorPassed, requiresLicence: job.requires_licence_kind, hasLicence: job.requires_licence_kind ? t.licences.includes(job.requires_licence_kind) : true };
  const v = allowed(actor, "job.accept", subject);
  if (v.ok || t.identityPassed) return v;
  return { ...v, identityOnly: allowed(actor, "job.accept", { ...subject, identityPassed: true }).ok };
}

/** The reasons Accept would refuse this member, judged before the button is drawn (SPEC §Every screen · 7): the same rule the act applies. */
export async function acceptGateFor(actor: Actor, job: { company_id: string; field_id: string; requires_licence_kind: string | null; deadline?: Date | null }): Promise<AcceptGate> {
  return acceptVerdict(actor, job, await trustOf(db(), actor.personId, actor.companyId));
}
/** The open jobs on a page that ask more of this member than they have (core/authz jobNeeds: a licence, an investor check), on one read of
 *  their trust: the Market locks these cards for them. Their own jobs and anything not open are never in it; a signed-out viewer gets none. */
export async function jobLocksFor(actor: Actor | null, jobs: { id: string; company_id: string; field_id: string; state: string; requires_licence_kind?: string | null }[]) {
  const locks = new Map<string, { label: string; why: string }>();
  if (!actor?.companyId || !jobs.length) return locks;
  const t = await trustOf(db(), actor.personId, actor.companyId);
  for (const j of jobs) {
    if (j.state !== "open" || j.company_id === actor.companyId) continue;
    const need = jobNeeds({ fieldId: j.field_id, investorPassed: t.investorPassed, requiresLicence: j.requires_licence_kind ?? null, hasLicence: j.requires_licence_kind ? t.licences.includes(j.requires_licence_kind) : true });
    if (need) locks.set(j.id, need);
  }
  return locks;
}
/** The accept gate for several jobs on one read of the member's trust: the same for every one of them (25 F-14). */
export async function acceptGatesFor<J extends { company_id: string; field_id: string; requires_licence_kind: string | null; deadline?: Date | null }>(actor: Actor, jobs: J[]): Promise<AcceptGate[]> {
  if (!jobs.length) return [];
  const t = await trustOf(db(), actor.personId, actor.companyId);
  return jobs.map((j) => acceptVerdict(actor, j, t));
}

/** What the situation sentence on a job page needs beyond the job: its re-post, who disputed it, whether the poster took it back (27 S-2). */
export async function situationFacts(jobId: string) {
  const [repost, disputed, back] = await Promise.all([
    db().selectFrom("jobs").select("code").where("reposted_from", "=", jobId).orderBy("posted_at", "desc").executeTakeFirst(),
    db().selectFrom("events").leftJoin("companies as c", "c.id", "events.actor_company_id").select(["c.name", "events.at"]).where("events.subject_type", "=", "job").where("events.subject_id", "=", jobId).where("events.name", "=", "job.disputed").orderBy("events.at", "desc").executeTakeFirst(),
    db().selectFrom("events").select(sql<boolean>`coalesce((data->>'takenBack')::boolean, false)`.as("taken")).where("subject_type", "=", "job").where("subject_id", "=", jobId).where("name", "=", "job.handed_back").orderBy("at", "desc").executeTakeFirst(),
  ]);
  return { repostCode: repost?.code ?? null, disputedBy: disputed?.name ?? null, disputedAt: disputed?.at ?? null, takenBack: !!back?.taken };
}

/** The figures Home opens on: what the viewer may see, counted by state and by field; what the whole record holds, settled (SPEC §Every screen · 1).
 *  Demonstration rows never count: every figure shown to a stranger is real (SPEC §Signed out · U4, P5-1), the rule prices/queries.ts keeps. */
export async function pulse(viewer: Viewer) {
  // the class's common part is the same for every viewer of it, so it is read once a minute; this viewer's own room and direct jobs
  // are added on top from its own rows. The two sets never overlap, so counts and sums add; a pair or a holder counts once (25 F-6)
  const cls = viewerClass(viewer); const extra = beyondCommon(viewer);
  const [common, mine] = await Promise.all([ttlCache(`pulse:${cls}`, () => pulseOf(commonTo(cls), false)), extra ? pulseOf(extra, true) : null]);
  const add = (a: Record<string, number>, b: Record<string, number> = {}) => { const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = (o[k] ?? 0) + v; return o; };
  const byState = add(common.byState, mine?.byState);
  const settled = new Map(common.settled.map((r) => [r.currency, { ...r }]));
  for (const r of mine?.settled ?? []) { const x = settled.get(r.currency); if (x) { x.total += r.total; x.n += r.n; } else settled.set(r.currency, { ...r }); }
  return {
    byState,
    byField: add(common.byField, mine?.byField),
    openValue: add(common.openValue, mine?.openValue),
    open: byState.open ?? 0,
    relationships: common.pairs + (mine?.pairs ?? 0),
    withRecord: common.withRecord + (mine?.withRecord ?? 0),
    settled: [...settled.values()].sort((a, b) => b.n - a.n).filter((r) => r.n >= FEW), // one or two jobs' total is their price (24 E-12)
  };
}
/** pulse's five figures over the jobs `where` admits; `beyond` counts only pairs and holders the common part has not already counted. */
async function pulseOf(where: (eb: ExpressionBuilder<DB, "jobs">) => Expression<SqlBool>, beyond: boolean) {
  const real = realJob;
  const notCommon = (on: string) => beyond ? sql`not exists (select 1 from jobs j2 where ${sql.raw(on)} and j2.state in ('confirmed', 'paid') and not j2.decided_by_operator and ${COMMON_J2})` : sql`true`;
  const [byState, byField, pairs, withRecord, settled] = await Promise.all([
    db().selectFrom("jobs").select(["jobs.state", sql<number>`count(*)`.as("n")]).where(where).where(real).where("jobs.state", "not in", ["draft", "open"]).groupBy("jobs.state")
      .unionAll(db().selectFrom("jobs").select([sql<string>`'open'`.as("state"), sql<number>`count(*)`.as("n")]).where(where).where(openJob())).execute(), // "open" is openJob(), as the market's door counts it (26 C-4)
    db().selectFrom("jobs").select(["jobs.field_id", "jobs.currency", sql<number>`count(*)`.as("n"), sql<string>`sum(price)::text`.as("total")]).where(where).where(openJob()).groupBy(["jobs.field_id", "jobs.currency"]).execute(),
    // a working relationship is confirmed when both sides ticked at least one job between them; an operator's decision is not that (0024)
    // every figure reads only jobs the viewer may see: a direct or room job's price never moves a total a stranger reads (24 E-12)
    // each pair of companies once, whichever side posted, as the network draws one line (QA row 55)
    db().selectFrom("jobs").select(sql<number>`count(distinct (least(company_id, holder_company_id), greatest(company_id, holder_company_id))) filter (where ${notCommon("((j2.company_id = jobs.company_id and j2.holder_company_id = jobs.holder_company_id) or (j2.company_id = jobs.holder_company_id and j2.holder_company_id = jobs.company_id))")})`.as("n")).where(where).where(real).where("state", "in", ["confirmed", "paid"]).where("decided_by_operator", "=", false).executeTakeFirst(),
    db().selectFrom("jobs").select(sql<number>`count(distinct holder_company_id) filter (where ${notCommon("j2.holder_company_id = jobs.holder_company_id")})`.as("n")).where(where).where(real).where("state", "in", ["confirmed", "paid"]).where("decided_by_operator", "=", false).executeTakeFirst(),
    db().selectFrom("jobs").select(["currency", sql<string>`sum(price)::text`.as("total"), sql<number>`count(*)`.as("n")]).where(where).where(real).where("state", "in", SETTLED_STATES).where("decided_by_operator", "=", false).groupBy("currency").execute(), // settled as Prices reads it (26 C-4)
  ]);
  return {
    byState: Object.fromEntries(byState.map((r) => [r.state, Number(r.n)])) as Record<string, number>,
    byField: byField.reduce<Record<string, number>>((o, r) => ({ ...o, [r.field_id]: (o[r.field_id] ?? 0) + Number(r.n) }), {}),
    // what is open in each field, in minor units of each currency, keyed "field|currency"
    openValue: Object.fromEntries(byField.map((r) => [`${r.field_id}|${r.currency}`, Number(r.total ?? 0)])) as Record<string, number>,
    pairs: Number(pairs?.n ?? 0), withRecord: Number(withRecord?.n ?? 0),
    settled: settled.map((r) => ({ currency: r.currency, total: BigInt(r.total ?? "0"), n: Number(r.n) })),
  };
}

/** The viewer's company's plan, for what the market shows by plan (Plans p2); a stranger or a person with no company has none and reads as Free. */
export const viewerPlan = cache(async (companyId: string | null | undefined): Promise<Plan | null> => (companyId ? planFor(db(), companyId) : null));

/** Open jobs the viewer may see, the most looked at this week first; newest breaks the tie (SPEC §A job · 8 keeps it a number). */
export async function openNow(viewer: Viewer, limit = 6) {
  const rows = await db().selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id").innerJoin("companies as poster", "poster.id", "jobs.company_id")
    .leftJoin(db().selectFrom("job_looks").select(["job_id", sql<number>`count(distinct company_id)`.as("looks")]).where("day", ">=", sql<Date>`current_date - 7`).groupBy("job_id").as("lk"), (j) => j.onRef("lk.job_id", "=", "jobs.id"))
    .select(["jobs.id", "jobs.code", "jobs.title", "jobs.state", "jobs.price", "jobs.currency", "jobs.deadline", "jobs.posted_at", "jobs.field_id", "f.name as field_name", "f.hue_solid", "f.hue_room", "f.hue_deep", "poster.name as poster_name", "poster.handle as poster_handle", "lk.looks", sql<boolean>`not ${realSql("jobs")}`.as("demo")])
    .where(visibleTo(viewer)).where(takeable()).where("poster.state", "=", "active").where("jobs.direct", "=", false).where("jobs.visibility", "<>", "society") // what the Market lists, so "See all N" opens these
    .orderBy(sql`coalesce(lk.looks, 0) desc`).orderBy("jobs.posted_at", "desc").limit(limit).execute();
  return rows.map((r) => ({ ...r, price: BigInt(r.price), looks: Number(r.looks ?? 0) }));
}

/** The last jobs both sides ticked, newest first: who delivered, how long the poster took to tick it, what it paid. */
/** `real`: no demonstration rows, for the front door, whose figures say so (FIGURES_SOURCE). */
export async function lastSettled(viewer: Viewer, limit = 6, real = false) {
  const rows = await db().selectFrom("jobs").innerJoin("fields as f", "f.id", "jobs.field_id").innerJoin("companies as holder", "holder.id", "jobs.holder_company_id").innerJoin("companies as poster", "poster.id", "jobs.company_id")
    .select(["jobs.id", "jobs.code", "jobs.title", "jobs.state", "jobs.price", "jobs.currency", "jobs.delivered_at", "jobs.confirmed_at", "jobs.paid_at", "jobs.field_id", "f.name as field_name", "f.hue_solid", "f.hue_room", "f.hue_deep", "holder.name as holder_name", "holder.handle as holder_handle", "poster.name as poster_name", "poster.handle as poster_handle",
      sql<boolean>`not ${realSql("jobs")}`.as("demo"),
      sql<number | null>`extract(epoch from (jobs.confirmed_at - jobs.delivered_at)) / 3600`.as("hours_to_tick")])
    .where(visibleTo(viewer)).where("jobs.state", "in", ["confirmed", "paid"]).where("jobs.decided_by_operator", "=", false) // both ticked, not an operator's decision (0024)
    .$if(real, (q) => q.where(realJob))
    .orderBy(sql`coalesce(jobs.paid_at, jobs.confirmed_at) desc nulls last`).orderBy("jobs.id", "desc").limit(limit).execute();
  return rows.map((r) => ({ ...r, price: BigInt(r.price), hoursToTick: r.hours_to_tick === null ? null : Math.max(0, Math.round(Number(r.hours_to_tick))) }));
}

/** Offers to fill a job made from the Wire and still open: the poster's job page names who offered and points to the request (25 T-10, SPEC L376). */
export async function wireOffersOn(jobId: string, posterCompanyId: string) {
  return db().selectFrom("requests as r").innerJoin("companies as c", "c.id", "r.from_company_id").select(["r.id", "r.created_at", "c.name", "c.handle"])
    .where("r.kind", "=", "offer").where("r.subject_type", "=", "job").where("r.subject_id", "=", jobId).where("r.to_company_id", "=", posterCompanyId).where("r.state", "=", "open").orderBy("r.created_at").execute();
}

/** Whether the company's plan posts many jobs from a spreadsheet (House; Plans doc). */
export async function bulkPostAllowed(companyId: string): Promise<boolean> {
  return (await planFor(db(), companyId)).features.bulk_post;
}

export type RaiseDoc = { id: string; kind: string; title: string; fileId: string; at: Date };
/** A raise's documents, for its page (the file itself is served by core/files to those who may read it). */
export async function raiseDocumentsOf(jobId: string): Promise<RaiseDoc[]> {
  return (await db().selectFrom("raise_documents").select(["id", "kind", "title", "file_id", "created_at"]).where("job_id", "=", jobId).orderBy("created_at").execute())
    .map((d) => ({ id: d.id, kind: d.kind, title: d.title, fileId: d.file_id, at: d.created_at }));
}
/** How many of the three needed documents each raise has (pitch, financials, cap table), for its card (Capital Tab). */
export async function raiseCompleteness(jobIds: string[]): Promise<Map<string, number>> {
  if (!jobIds.length) return new Map();
  const rows = await db().selectFrom("raise_documents").select(["job_id", sql<number>`count(distinct kind)::int`.as("n")]).where("job_id", "in", jobIds).where("kind", "<>", "other").groupBy("job_id").execute();
  return new Map(rows.map((r) => [r.job_id, r.n]));
}


/** Whether its builder's score leaves this confirmed job out until the poster is verified; the page asks it for the builder only. */
export const unscoredJob = (jobId: string) => waitsOnPoster(db(), jobId);
