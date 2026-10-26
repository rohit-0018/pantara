// One box, one index, visibility at query time (SPEC §Search · 1–4, U1–U4). Every predicate mirrors the owning module's query; a test asserts parity.
import { sql } from "kysely";
import { redactForViewer } from "@/core/visibility";
import { db } from "@/core/db/client";
import { clip } from "@/core/text";
import { STATE_LABEL } from "@/modules/jobs/schema";
import type { Actor } from "@/core/session";
import { visibleTo } from "@/modules/jobs/queries";
import { faceSql } from "@/core/faces";

export type SearchFilters = { kinds?: ("companies" | "jobs" | "societies" | "messages" | "posts")[]; field?: string; since?: Date; state?: string; societyId?: string };
export type Hit = { kind: "company" | "job" | "society" | "message" | "post"; id: string; title: string; snippet: string; href: string; rank: number; /** the company a company, message or post hit names: its earned face */ face?: string | null;
  /** a job that is a demonstration, or posted or held by a demo company: shown with the demo mark (24 E-16); a demo company, its rooms and posts too (25 T-20) */ demo?: boolean;
  /** the box named this hit: a company's name begins with it or it is the handle, a job's code, a society's name. Its group comes first (25 T-21, T-23) */ exact?: boolean };
export type SearchResult = { companies: Hit[]; jobs: Hit[]; societies: Hit[]; messages: Hit[]; posts: Hit[]; total: number;
  /** "only inside a society" named a room the viewer is not in, or none: nothing is searched, and the page says why (25 T-22) */ scope?: "not-member" };
/** A job code as people type it: J- and seven letters or digits, any case (25 T-21). */
const JOB_CODE = /^J-[A-Z0-9]{2,8}$/i;

/** A hit on text the viewer may not read is not a hit: Postgres re-runs the same query over the visible columns only,
 *  so stemming and operators behave exactly as the first match did; a field filter is not answered by a hidden field list. */
async function visibleHits<T extends { name: string; handle: string; trade: string | null; headline: string | null; description: string | null; hidden: string[] }>(rows: T[], tsq: ReturnType<typeof sql>, field?: string, handle?: string): Promise<T[]> {
  const out: T[] = [];
  for (const c of rows) {
    if (field && c.hidden.includes("fields")) continue;
    if (handle && c.handle === handle) { out.push(c); continue; } // the handle is on every record: typing it finds the company
    const text = [c.name, c.trade, c.headline, c.description].filter((v): v is string => typeof v === "string").join(" ");
    const r = await sql<{ ok: boolean }>`select to_tsvector('english', ${text}) @@ ${tsq} as ok`.execute(db());
    if (r.rows[0]?.ok) out.push(c);
  }
  return out;
}

export async function search(q: string, viewer: Actor | null, f: SearchFilters = {}): Promise<SearchResult> {
  const term = q.trim().slice(0, 120);
  const empty = { companies: [], jobs: [], societies: [], messages: [], posts: [], total: 0 };
  if (term.length < 2) return empty;
  // "only inside a society" is for a room the viewer is in: any other id narrows to nothing and says so, never silently to everything (25 T-22)
  if (f.societyId) {
    const inRoom = viewer?.companyId ? await db().selectFrom("society_members").select("society_id").where("society_id", "=", f.societyId).where("company_id", "=", viewer.companyId).where("left_at", "is", null).executeTakeFirst() : null;
    if (!inRoom) return { ...empty, scope: "not-member" };
  }
  const lower = term.toLowerCase();
  const code = JOB_CODE.test(term) ? term.toUpperCase() : null;
  const kinds = new Set(f.kinds ?? ["companies", "jobs", "societies", "messages", "posts"]);
  // an unreadable date narrows nothing: Postgres refuses an Invalid Date ("0NaN-NaN-…") and the page fell over (fault PT-N6WWHA)
  if (f.since && Number.isNaN(f.since.getTime())) f = { ...f, since: undefined };
  const tsq = sql`websearch_to_tsquery('english', ${term})`;
  const companies: Hit[] = kinds.has("companies") ? (await db().selectFrom("companies as c")
    .select(["c.id", "c.name", "c.handle", faceSql("c.id").as("face"), "c.trade", "c.headline", "c.description", "c.demo", sql<string[]>`coalesce((select array_agg(field_id) from company_fields cf where cf.company_id = c.id), '{}')`.as("fields"), sql<number>`ts_rank(to_tsvector('english', coalesce(c.name, '') || ' ' || coalesce(c.trade, '') || ' ' || coalesce(c.description, '') || ' ' || coalesce(c.headline, '')), ${tsq})`.as("rank"),
      sql<boolean>`(starts_with(lower(c.name), ${lower}) or c.handle = ${lower.replace(/^@/, "")})`.as("exact")]) // named by what was typed: "Kestrel" → Kestrel Audits
    // a demo company is found, marked, as the directory lists it (25 T-20)
    .where("c.in_directory", "=", true).where("c.state", "=", "active")
    .where(sql<boolean>`(to_tsvector('english', coalesce(c.name, '') || ' ' || coalesce(c.trade, '') || ' ' || coalesce(c.description, '') || ' ' || coalesce(c.headline, '')) @@ ${tsq} or c.handle = ${lower.replace(/^@/, "")})`)
    .where(f.field ? sql<boolean>`exists (select 1 from company_fields cf where cf.company_id = c.id and cf.field_id = ${f.field})` : sql<boolean>`true`)
    .where(f.since ? sql<boolean>`c.created_at >= ${f.since}` : sql<boolean>`true`) // the date narrows every kind: a company by when it joined (25 T-23)
    .where(f.societyId ? sql<boolean>`exists (select 1 from society_members sm where sm.society_id = ${f.societyId} and sm.company_id = c.id and sm.left_at is null)` : sql<boolean>`true`) // inside the room: its members (25 T-22)
    .orderBy(sql`(lower(c.name) = ${lower} or c.handle = ${lower.replace(/^@/, "")})`, "desc").orderBy(sql`starts_with(lower(c.name), ${lower})`, "desc").orderBy("c.demo").orderBy("rank", "desc").limit(10).execute().then((rows) => redactForViewer(db(), viewer, rows)).then((rows) => visibleHits(rows, tsq, f.field, lower.replace(/^@/, ""))))
    .map((c) => ({ kind: "company" as const, id: c.id, title: c.name, snippet: [c.trade, c.headline].filter(Boolean).join(" · "), href: `/record/${c.handle}`, rank: Number(c.rank), face: c.face, demo: !!c.demo, exact: !!c.exact })) : [];
  let jq = db().selectFrom("jobs").innerJoin("companies as poster", "poster.id", "jobs.company_id").leftJoin("companies as holder", "holder.id", "jobs.holder_company_id")
    .select(["jobs.id", "jobs.code", "jobs.title", "jobs.state", "jobs.description", sql<number>`ts_rank(jobs.search, ${tsq})`.as("rank"), sql<boolean>`jobs.demo or poster.demo or coalesce(holder.demo, false)`.as("demo"), sql<boolean>`jobs.code = ${code ?? ""}`.as("exact")])
    // a job is found by its code as well as its words (25 T-21): the code is not in the text index
    .where(visibleTo(viewer)).where("poster.state", "=", "active").where(code ? sql<boolean>`(jobs.search @@ ${tsq} or jobs.code = ${code})` : sql<boolean>`jobs.search @@ ${tsq}`).where("jobs.state", "<>", "draft");
  if (f.field) jq = jq.where("jobs.field_id", "=", f.field);
  if (f.state) jq = jq.where("jobs.state", "=", f.state);
  if (f.since) jq = jq.where("jobs.posted_at", ">=", f.since);
  if (f.societyId) jq = jq.where("jobs.society_id", "=", f.societyId);
  const jobs: Hit[] = kinds.has("jobs") ? (await jq.orderBy(sql`jobs.code = ${code ?? ""}`, "desc").orderBy("rank", "desc").limit(10).execute()).map((j) => ({ kind: "job" as const, id: j.id, title: `${j.code} · ${j.title}`, snippet: `${STATE_LABEL[j.state] ?? j.state} · ${clip(j.description, 120)}`, href: `/jobs/${j.code}`, rank: Number(j.rank), demo: !!j.demo, exact: !!j.exact })) : [];
  // inside a room, the room itself is the one society; the date narrows rooms by when they opened (25 T-22, T-23)
  const societies: Hit[] = kinds.has("societies") ? (await db().selectFrom("societies as s").innerJoin("companies as o", "o.id", "s.owner_company_id").select(["s.id", "s.slug", "s.name", "s.purpose", "s.member_count", sql<boolean>`s.demo or o.demo`.as("demo"), sql<boolean>`lower(s.name) = ${lower}`.as("exact"), sql<number>`ts_rank(to_tsvector('english', s.name || ' ' || s.purpose), ${tsq})`.as("rank")])
    .where(sql<boolean>`to_tsvector('english', s.name || ' ' || s.purpose) @@ ${tsq}`).where(f.societyId ? sql<boolean>`s.id = ${f.societyId}` : sql<boolean>`true`).where(f.since ? sql<boolean>`s.created_at >= ${f.since}` : sql<boolean>`true`)
    .orderBy(sql`lower(s.name) = ${lower}`, "desc").orderBy("rank", "desc").limit(10).execute()).map((s) => ({ kind: "society" as const, id: s.id, title: s.name, snippet: `${s.member_count === 1 ? "1 company" : `${s.member_count} companies`} in it · ${clip(s.purpose, 120)}`, href: `/societies/${s.slug}`, rank: Number(s.rank), demo: !!s.demo, exact: !!s.exact })) : [];
  // messages: the searcher's own rooms only, never held ones (mirrors messages.searchMessages)
  const messages: Hit[] = kinds.has("messages") && viewer?.companyId ? (await db().selectFrom("messages as m").innerJoin("conversation_members as me", (j) => j.onRef("me.conversation_id", "=", "m.conversation_id").on("me.company_id", "=", viewer.companyId!).on("me.left_at", "is", null)).innerJoin("companies as co", "co.id", "m.company_id").leftJoin("conversations as c", "c.id", "m.conversation_id").leftJoin("societies as so", "so.id", "c.society_id")
    .select(["m.id", "m.conversation_id", "m.body", "co.name", faceSql("co.id").as("face"), "c.society_id", "so.slug as society_slug", sql<number>`ts_rank(m.search, ${tsq})`.as("rank")]).where(sql<boolean>`m.search @@ ${tsq}`).where("m.state", "<>", "held").where("m.deleted_at", "is", null).where(sql<boolean>`(me.joined_at is null or m.created_at >= me.joined_at)`) // 24 E-4
    .where(f.societyId ? sql<boolean>`c.society_id = ${f.societyId}` : sql<boolean>`true`).where(f.since ? sql<boolean>`m.created_at >= ${f.since}` : sql<boolean>`true`).orderBy("rank", "desc").limit(10).execute())
    .map((m) => ({ kind: "message" as const, id: m.id, title: m.name, snippet: clip(m.body, 140), href: m.society_slug ? `/societies/${m.society_slug}#room` : `/inbox/${m.conversation_id}`, rank: Number(m.rank), face: m.face })) : [];
  // posts: the Wire is for members (mirrors feed.feed: no removed posts)
  // the Wire is not inside any room: a search held to one finds no posts (25 T-22)
  const posts: Hit[] = kinds.has("posts") && viewer && !f.societyId ? (await db().selectFrom("posts as p").innerJoin("companies as c", "c.id", "p.company_id")
    .select(["p.id", "p.body", "p.topic", "c.name", faceSql("c.id").as("face"), sql<boolean>`p.demo or c.demo`.as("demo"), sql<number>`ts_rank(to_tsvector('english', p.body), ${tsq})`.as("rank")])
    .where(sql<boolean>`to_tsvector('english', p.body) @@ ${tsq}`).where("p.deleted_at", "is", null).where("c.state", "=", "active")
    .where(f.field ? sql<boolean>`p.field_id = ${f.field}` : sql<boolean>`true`).where(f.since ? sql<boolean>`p.created_at >= ${f.since}` : sql<boolean>`true`).orderBy("rank", "desc").limit(10).execute())
    .map((p) => ({ kind: "post" as const, id: p.id, title: `${p.name}${p.topic ? ` · #${p.topic}` : ""}`, snippet: clip(p.body, 140), href: `/wire/${p.id}`, rank: Number(p.rank), face: p.face, demo: !!p.demo })) : [];
  return { companies, jobs, societies, messages, posts, total: companies.length + jobs.length + societies.length + messages.length + posts.length };
}
