// Synergy's reads for its pages (design/59): the Links list, the links between you and one company (every profile), what you could do
// together after adding someone, the people you added, your add-me code, investors' matches in the Capital tab, Pantara Life's people
// matches, the plan and brick panels, and the operator's tables. Every read of a link goes through `linkSeen` (core/synergy) in SQL.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { env } from "@/core/env";
import { qrSvg } from "@/core/qr";
import type { Actor } from "@/core/session";
import { linkSeen, acceptedInvestor, knownHelpers, firstLooksOf, type LinkReason } from "@/core/synergy";
import { KIND_WORDS, ROLE_WORDS, LINK_KINDS, type LinkKind, type PeopleRole } from "./factors";

type Viewer = Pick<Actor, "personId" | "companyId"> | null;
const PAGE = 30;

export type LinkView = {
  id: string; key: string; kind: LinkKind; role: PeopleRole | null; strength: number; reasons: LinkReason[]; mutual: boolean; known: boolean;
  /** which way it runs, from the reader's side */ way: "you_help" | "they_help" | "both" | "intro" | "via";
  /** the other side (for an introduction, the one introduced to the other) */ other: { id: string; name: string; handle: string };
  /** an introduction's second company, or the company that can introduce you */ third: { id: string; name: string; handle: string } | null;
  people: { from: string | null; to: string | null };
  fieldId: string | null; industryId: string | null; privateMine: boolean; revealed: boolean; ledTo: string[]; firstSeen: Date; mark: "useful" | "not_useful" | null;
  title: string; says: string;
};

type Row = {
  id: string; key: string; kind: string; role: string | null; strength: number; reasons: unknown; mutual: boolean; known: boolean; from_company_id: string; to_company_id: string;
  via_company_id: string | null; for_company_id: string | null; field_id: string | null; industry_id: string | null; private_to_company_id: string | null; revealed_at: Date | null; led_to: string[]; first_seen_at: Date;
  from_name: string; from_handle: string; to_name: string; to_handle: string; via_name: string | null; via_handle: string | null; from_person: string | null; to_person: string | null; mark: string | null;
};

const base = (viewer: string, investor: boolean) => db().selectFrom("synergy_links as l")
  .innerJoin("companies as f", "f.id", "l.from_company_id").innerJoin("companies as o", "o.id", "l.to_company_id")
  .leftJoin("companies as v", "v.id", "l.via_company_id").leftJoin("persons as fp", "fp.id", "l.from_person_id").leftJoin("persons as tp", "tp.id", "l.to_person_id")
  .leftJoin("synergy_feedback as fb", (j) => j.onRef("fb.link_key", "=", "l.key").on("fb.company_id", "=", viewer))
  .select(["l.id", "l.key", "l.kind", "l.role", "l.strength", "l.reasons", "l.mutual", "l.known", "l.from_company_id", "l.to_company_id", "l.via_company_id", "l.for_company_id", "l.field_id",
    "l.industry_id", "l.private_to_company_id", "l.revealed_at", "l.led_to", "l.first_seen_at", "f.name as from_name", "f.handle as from_handle", "o.name as to_name", "o.handle as to_handle",
    "v.name as via_name", "v.handle as via_handle", "fp.name as from_person", "tp.name as to_person", "fb.verdict as mark"])
  .where(linkSeen(viewer, investor)).where("f.state", "=", "active").where("o.state", "=", "active");

/** A stored link as the reader sees it: its direction from their side, the other company, and a title in plain words. */
export function viewOf(r: Row, viewer: string): LinkView {
  const kind = r.kind as LinkKind, role = r.role as PeopleRole | null;
  const from = { id: r.from_company_id, name: r.from_name, handle: r.from_handle }, to = { id: r.to_company_id, name: r.to_name, handle: r.to_handle };
  const reasons = (Array.isArray(r.reasons) ? r.reasons : []) as LinkReason[];
  let way: LinkView["way"], other = to, third: LinkView["third"] = null, title: string;
  if (kind === "intro" && r.via_company_id) { way = "via"; other = from; third = { id: r.via_company_id, name: r.via_name ?? "someone you know", handle: r.via_handle ?? "" }; title = `${r.via_name ?? "Someone you know"} can introduce you to ${r.from_name}`; }
  else if (kind === "intro") { way = "intro"; other = from; third = to; title = `${r.from_name} and ${r.to_name} should meet`; }
  else if (r.mutual) { way = "both"; other = r.from_company_id === viewer ? to : from; title = kind === "people" && role ? `${ROLE_WORDS[role]}: ${r.from_person ?? other.name} and ${r.to_person ?? ""}`.trim() : `${KIND_WORDS[kind].title} with ${other.name}`; }
  else if (r.from_company_id === viewer) { way = "you_help"; other = to; title = kind === "money" ? `You could back ${to.name}` : kind === "people" && role ? `${r.to_person ?? to.name} is looking for ${role === "cofounder" ? "a co-founder" : role === "mentor" ? "a mentor" : "collaborators"}` : `You could help ${to.name}`; }
  else { way = "they_help"; other = from; title = kind === "people" && role ? `${ROLE_WORDS[role]}: ${r.from_person ?? from.name}` : `${from.name} could help you`; }
  return {
    id: r.id, key: r.key, kind, role, strength: r.strength, reasons, mutual: r.mutual, known: r.known, way, other, third, people: { from: r.from_person, to: r.to_person },
    fieldId: r.field_id, industryId: r.industry_id, privateMine: r.private_to_company_id === viewer && !r.revealed_at, revealed: !!r.revealed_at, ledTo: r.led_to, firstSeen: r.first_seen_at,
    mark: (r.mark as LinkView["mark"]) ?? null, title, says: reasons[0]?.says ?? KIND_WORDS[kind].one,
  };
}

/** The Links list: every link the reader's company may see, strongest first, by kind, paged by cursor (strength and id). Money links are
 *  in the Capital tab, not here. */
export async function linksList(viewer: Viewer, opts: { kind?: string; after?: string | null } = {}): Promise<{ links: LinkView[]; next: string | null; counts: Record<string, number> }> {
  const co = viewer?.companyId;
  if (!co) return { links: [], next: null, counts: {} };
  const kind = (LINK_KINDS as readonly string[]).includes(opts.kind ?? "") && opts.kind !== "money" ? opts.kind : null;
  const [s, id] = (opts.after ?? "").split("_");
  const rows = await base(co, false).where("l.kind", "<>", "money").$if(!!kind, (q) => q.where("l.kind", "=", kind!))
    .$if(!!s && !!id && /^\d+$/.test(s!) && /^[0-9a-f-]{36}$/i.test(id!), (q) => q.where(sql<boolean>`(l.strength, l.id) < (${Number(s)}, ${id}::uuid)`))
    .orderBy("l.strength", "desc").orderBy("l.id", "desc").limit(PAGE + 1).execute();
  const counted = await db().selectFrom("synergy_links as l").select(["l.kind", sql<number>`count(*)::int`.as("n")]).where(linkSeen(co, false)).where("l.kind", "<>", "money").groupBy("l.kind").execute();
  const page = rows.slice(0, PAGE), last = page.at(-1);
  return { links: page.map((r) => viewOf(r as Row, co)), next: rows.length > PAGE && last ? `${last.strength}_${last.id}` : null, counts: Object.fromEntries(counted.map((c) => [c.kind, Number(c.n)])) };
}

/** One link, by id, if the reader may see it. */
export async function linkById(viewer: Viewer, id: string): Promise<LinkView | null> {
  const co = viewer?.companyId;
  if (!co || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const investor = await acceptedInvestor(db(), viewer!.personId, co);
  const r = await base(co, investor).where("l.id", "=", id).executeTakeFirst();
  return r ? viewOf(r as Row, co) : null;
}

export type Connection = { worked: number; vouched: boolean; recommended: boolean; societies: { name: string; slug: string }[]; added: { metAt: string | null; at: Date } | null; theyAdded: boolean; mutual: number; hidden: boolean };
/** How the reader's company is connected to another: work, vouches and recommendations, societies, who added whom, and how many companies
 *  both have worked with, unless the other hid its connections (then only what is between the two of them). */
export async function connectionWith(viewer: Viewer, other: string): Promise<Connection | null> {
  const co = viewer?.companyId;
  if (!co || co === other) return null;
  const pair = (a: string, b: string) => sql<boolean>`((company_id = ${a} and holder_company_id = ${b}) or (company_id = ${b} and holder_company_id = ${a}))`;
  const [worked, vouches, rooms, added, theirs, hid] = await Promise.all([
    db().selectFrom("jobs").select(sql<number>`count(*)::int`.as("n")).where("state", "in", ["confirmed", "paid"]).where(pair(co, other)).executeTakeFirst(),
    db().selectFrom("vouches").select(["kind"]).where("state", "=", "confirmed").where("ended_at", "is", null).where((eb) => eb.or([eb.and([eb("from_company_id", "=", co), eb("to_company_id", "=", other)]), eb.and([eb("from_company_id", "=", other), eb("to_company_id", "=", co)])])).execute(),
    db().selectFrom("society_members as a").innerJoin("society_members as b", "b.society_id", "a.society_id").innerJoin("societies as s", "s.id", "a.society_id").select(["s.name", "s.slug"])
      .where("a.company_id", "=", co).where("b.company_id", "=", other).where("a.left_at", "is", null).where("b.left_at", "is", null).where("a.removed_at", "is", null).where("b.removed_at", "is", null).limit(5).execute(),
    db().selectFrom("synergy_added").select(["met_at", "created_at"]).where("owner_company_id", "=", co).where("added_company_id", "=", other).where("removed_at", "is", null).executeTakeFirst(),
    db().selectFrom("synergy_added").select("id").where("owner_company_id", "=", other).where("added_company_id", "=", co).where("removed_at", "is", null).executeTakeFirst(),
    db().selectFrom("companies").select("hide_connections").where("id", "=", other).executeTakeFirst(),
  ]);
  const hidden = !!hid?.hide_connections;
  const mutual = hidden ? 0 : Number((await sql<{ n: number }>`select count(*)::int as n from (
      select case when company_id = ${co} then holder_company_id else company_id end as x from jobs where state in ('confirmed', 'paid') and (company_id = ${co} or holder_company_id = ${co})
      intersect select case when company_id = ${other} then holder_company_id else company_id end from jobs where state in ('confirmed', 'paid') and (company_id = ${other} or holder_company_id = ${other})) m where x is not null`.execute(db())).rows[0]?.n ?? 0);
  return { worked: Number(worked?.n ?? 0), vouched: vouches.some((v) => v.kind === "confirmation"), recommended: vouches.some((v) => v.kind === "recommendation"), societies: rooms, added: added ? { metAt: added.met_at, at: added.created_at } : null, theyAdded: !!theirs, mutual, hidden };
}

/** The links between the reader's company and another, both ways, strongest first: "How you're connected, and how you could help each
 *  other" (93.2) and the panel right after adding them (93.1). Money only to an accepted investor. */
export async function linksWith(viewer: Viewer, other: string): Promise<LinkView[]> {
  const co = viewer?.companyId;
  if (!co || co === other) return [];
  const investor = await acceptedInvestor(db(), viewer!.personId, co);
  const rows = await base(co, investor).where((eb) => eb.or([eb.and([eb("l.from_company_id", "=", co), eb("l.to_company_id", "=", other)]), eb.and([eb("l.to_company_id", "=", co), eb("l.from_company_id", "=", other)])]))
    .where("l.kind", "<>", "intro").orderBy("l.strength", "desc").limit(12).execute();
  return rows.map((r) => viewOf(r as Row, co));
}

/** Investors' matches in the Capital tab (93.6): raises matched to what this accepted investor says it backs. Nobody else sees them. */
export async function capitalMatches(viewer: Viewer): Promise<LinkView[]> {
  const co = viewer?.companyId;
  if (!co || !(await acceptedInvestor(db(), viewer!.personId, co))) return [];
  const rows = await base(co, true).where("l.kind", "=", "money").where("l.from_company_id", "=", co).orderBy("l.strength", "desc").limit(12).execute();
  return rows.map((r) => viewOf(r as Row, co));
}

/** Pantara Life's matches (93.7): co-founder, mentor and collaborator links for the reader's own card or company. */
export async function lifeMatches(viewer: Viewer): Promise<LinkView[]> {
  const co = viewer?.companyId;
  if (!co) return [];
  const rows = await base(co, false).where("l.kind", "=", "people")
    .where((eb) => eb.or([eb("l.from_person_id", "=", viewer!.personId), eb("l.to_person_id", "=", viewer!.personId)])).orderBy("l.strength", "desc").limit(12).execute();
  return rows.map((r) => viewOf(r as Row, co));
}

/** The people the reader added, newest first, with whether they are on Pantara and the reader's own "met at" note. */
export async function addedPeople(viewer: Viewer, limit = 50) {
  if (!viewer?.companyId) return [];
  return db().selectFrom("synergy_added as a").leftJoin("companies as c", "c.id", "a.added_company_id").leftJoin("persons as p", "p.id", "a.added_person_id")
    .select(["a.id", "a.name", "a.email", "a.link", "a.met_at", "a.invited_at", "a.claimed_at", "a.created_at", "a.added_company_id", "c.name as company_name", "c.handle", "p.name as person_name"])
    .where("a.owner_company_id", "=", viewer.companyId).where("a.removed_at", "is", null).orderBy("a.created_at", "desc").limit(limit).execute();
}

/** The reader's own add-me code: a QR code and the address it holds, which opens "Add" for whoever scans it (93.1, one tap). */
export function addMeCode(viewer: Pick<Actor, "personId" | "companyHandle"> | null): { url: string; svg: string } | null {
  if (!viewer?.companyHandle) return null;
  const url = `${env().APP_URL.replace(/\/$/, "")}/network/add?h=${encodeURIComponent(viewer.companyHandle)}&p=${viewer.personId}`;
  return { url, svg: qrSvg(url) };
}

/** Who an add-me code names: their company and, when given, the person on it. Null when there is no such active company. */
export async function addTarget(handle: string, personId: string | null) {
  if (!/^[a-z0-9][a-z0-9-]{0,38}$/i.test(handle)) return null;
  const c = await db().selectFrom("companies").select(["id", "name", "handle", "headline", "location"]).where("handle", "=", handle.toLowerCase()).where("state", "=", "active").executeTakeFirst();
  if (!c) return null;
  const p = personId && /^[0-9a-f-]{36}$/i.test(personId) ? await db().selectFrom("memberships as m").innerJoin("persons as p", "p.id", "m.person_id").select(["p.id", "p.name", "p.headline"])
    .where("m.company_id", "=", c.id).where("m.person_id", "=", personId).where("m.removed_at", "is", null).where("p.deleted_at", "is", null).executeTakeFirst() : null;
  return { company: c, person: p ?? null };
}

export type ActionTargets = { jobs: { id: string; code: string; title: string }[]; rows: { planId: string; seq: number; title: string }[] };
/** What a link's one-tap actions can point at: the reader's open, unheld jobs (invite to a job) and the unposted rows of its plans (add to
 *  a plan). The acts themselves keep the owner's limits. */
export async function actionTargets(viewer: Viewer): Promise<ActionTargets> {
  if (!viewer?.companyId) return { jobs: [], rows: [] };
  const [jobs, plans] = await Promise.all([
    db().selectFrom("jobs").select(["id", "code", "title"]).where("company_id", "=", viewer.companyId).where("state", "=", "open").where("holder_company_id", "is", null).where("field_id", "<>", "CP").orderBy("created_at", "desc").limit(20).execute(),
    db().selectFrom("studio_plans").select(["id", "rows", "title", "objective"]).where("company_id", "=", viewer.companyId).where("project_id", "is not", null).where("state", "<>", "refused").orderBy("updated_at", "desc").limit(10).execute(),
  ]);
  const rows = plans.flatMap((p) => ((Array.isArray(p.rows) ? p.rows : []) as { seq?: number; title?: string; postedJobId?: string | null; by?: string }[])
    .filter((r) => typeof r?.seq === "number" && !r.postedJobId && r.by !== "ai" && r.by !== "you").map((r) => ({ planId: p.id, seq: r.seq!, title: `${(p.title ?? p.objective).slice(0, 40)}: ${(r.title ?? "").slice(0, 60)}` }))).slice(0, 30);
  return { jobs, rows };
}

export type BrickHelpers = { title: string; fieldId: string; fieldName: string; planId: string | null; seq: number | null; jobCode: string | null; jobId: string | null; helpers: Awaited<ReturnType<typeof knownHelpers>> };
/** On each plan and brick of a project (93.3): the people the owner already knows who could do or supply it. Unposted rows and open
 *  jobs; `planId` narrows to one plan. The project's own company only. */
export async function helpersForProject(viewer: Viewer, projectId: string, planId?: string): Promise<BrickHelpers[]> {
  const co = viewer?.companyId;
  if (!co) return [];
  const p = await db().selectFrom("projects").select("id").where("id", "=", projectId).where("company_id", "=", co).executeTakeFirst();
  if (!p) return [];
  const [plans, jobs, fields] = await Promise.all([
    db().selectFrom("studio_plans").select(["id", "rows"]).where("project_id", "=", projectId).where("company_id", "=", co).$if(!!planId, (q) => q.where("id", "=", planId!)).execute(),
    planId ? Promise.resolve([]) : db().selectFrom("jobs").select(["id", "code", "title", "field_id"]).where("project_id", "=", projectId).where("company_id", "=", co).where("state", "=", "open").limit(30).execute(),
    db().selectFrom("fields").select(["id", "name"]).execute(),
  ]);
  const nameOf = new Map(fields.map((f) => [f.id, f.name]));
  const bricks: Omit<BrickHelpers, "helpers">[] = [
    ...plans.flatMap((pl) => ((Array.isArray(pl.rows) ? pl.rows : []) as { seq?: number; title?: string; fieldId?: string; postedJobId?: string | null; by?: string }[])
      .filter((r) => r?.fieldId && !r.postedJobId && r.by !== "ai" && r.by !== "you").map((r) => ({ title: r.title ?? "", fieldId: r.fieldId!, fieldName: nameOf.get(r.fieldId!) ?? r.fieldId!, planId: pl.id, seq: r.seq ?? null, jobCode: null, jobId: null }))),
    ...jobs.map((j) => ({ title: j.title, fieldId: j.field_id, fieldName: nameOf.get(j.field_id) ?? j.field_id, planId: null, seq: null, jobCode: j.code, jobId: j.id })),
  ].slice(0, 40);
  if (!bricks.length) return [];
  const helpers = await knownHelpers(db(), co, [...new Set(bricks.map((b) => b.fieldId))], 60);
  return bricks.map((b) => ({ ...b, helpers: helpers.filter((h) => h.fieldId === b.fieldId).slice(0, 3) })).filter((b) => b.helpers.length);
}

/** The project's private links the owner has not revealed yet: found from its plans and Pantara AI's gaps, seen by nobody else until it
 *  says so (95.2). */
export async function privateLinks(viewer: Viewer): Promise<LinkView[]> {
  const co = viewer?.companyId;
  if (!co) return [];
  const rows = await base(co, false).where("l.private_to_company_id", "=", co).where("l.revealed_at", "is", null).orderBy("l.strength", "desc").limit(20).execute();
  return rows.map((r) => viewOf(r as Row, co));
}

/** Supplier matches also show options outside Pantara (95.7): plain searches, nothing paid for, nothing sent about the member. */
export function outsideOptions(what: string, place: string | null): { label: string; href: string }[] {
  const q = what.trim().slice(0, 80);
  if (!q) return [];
  const near = place ? `${q} ${place}` : q;
  return [
    { label: "Search the web", href: `https://duckduckgo.com/?q=${encodeURIComponent(near)}` },
    { label: "Search maps nearby", href: `https://www.openstreetmap.org/search?query=${encodeURIComponent(near)}` },
    { label: "UK companies register", href: `https://find-and-update.company-information.service.gov.uk/search/companies?q=${encodeURIComponent(q)}` },
  ];
}

/** Who in the society saw the reader's job first, and why (93.4): the poster's company only. */
export async function firstLooks(viewer: Viewer, jobId: string) {
  return /^[0-9a-f-]{36}$/i.test(jobId) ? firstLooksOf(db(), jobId, viewer?.companyId ?? null) : [];
}

/** The operator's page: every factor's weight, and the supply map, field needs and complement pairs as they stand. */
export async function synergyTables() {
  const [factors, supply, needs, complements, links] = await Promise.all([
    db().selectFrom("synergy_factors").select(["key", "label", "weight", "about", "updated_at"]).orderBy("key").execute(),
    db().selectFrom("supply_map").select(["seller", "buyer", "weight", "hand_weight", "receipts", "why", "source"]).orderBy("seller").orderBy("buyer").limit(1000).execute(),
    db().selectFrom("industry_field_needs").select(["industry", "field_id", "weight", "source"]).orderBy("industry").orderBy("weight", "desc").limit(1000).execute(),
    db().selectFrom("complement_pairs").select(["a", "b", "weight", "why", "source"]).orderBy("a").limit(500).execute(),
    db().selectFrom("synergy_links").select(["kind", sql<number>`count(*)::int`.as("n"), sql<number>`coalesce(round(avg(strength)), 0)::int`.as("avg")]).groupBy("kind").execute(),
  ]);
  return { factors: factors.map((f) => ({ ...f, weight: Number(f.weight) })), supply, needs, complements, links };
}
