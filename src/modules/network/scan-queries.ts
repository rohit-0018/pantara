// Network scans (client status 2026-12-07, "Network: scans for suppliers, partners and opportunities"; the call before it: "network scans
// should identify relevant people, companies, suppliers, partnerships and opportunities"). Read from Pantara's own rows, never generated:
// what a company does (the fields its record lists and the work it delivered), what it buys (the jobs it posted and what its record says it
// is looking for), who it can reach (as far as its plan goes) and the open Market. A scan keeps ids and the reasons found; scanView reads
// names, what each company shows this viewer, and whether a job is still open, every time the scan is shown.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { deliverySql, realSql, realJob, settledSql } from "@/core/settled";
import { redactForViewer } from "@/core/visibility";
import { faceSql } from "@/core/faces";
import type { Actor } from "@/core/session";
import { reach, reachDepth, LINE, OPEN_LINE } from "./queries";

/** A raise is read only inside the Capital tab, by checked investors: a scan never offers one. */
const CAPITAL = "CP";
const YEAR_MS = 365 * 86_400_000;
/** How many of each a scan shows, best first. */
export const SCAN_SHOWS = { supplier: 8, partner: 6, opening: 8, buyer: 6 } as const;
export type ScanKind = keyof typeof SCAN_SHOWS;
/** A weekly scan's week. */
export const WATCH_MS = 7 * 86_400_000;

/** Whether the company's network is scanned every week, when next, and who is told. */
export async function scanWatch(companyId: string) {
  return (await db().selectFrom("network_watches as w").innerJoin("persons as p", "p.id", "w.person_id").select(["w.next_at", "w.person_id", "p.name as person_name"]).where("w.company_id", "=", companyId).executeTakeFirst()) ?? null;
}

/** Open jobs one poster may have in a scan's list. */
export const PER_POSTER = 2;
/** Scans kept per company: the one before the newest says what is new. */
export const SCANS_KEPT = 5;
/** How many companies and open jobs one scan reads at most. */
const READS = { companies: 400, jobs: 60 } as const;

export type Finding = {
  /** supplier: does what you buy. buyer: buys what you do. partner: both. opening: an open Market job in a field you do. */
  kind: ScanKind;
  /** the company found; for an opening, the company that posted it */
  company: string;
  job?: string;
  /** fields they do that you buy */
  supplies: string[];
  /** fields you do that they buy */
  buys: string[];
  /** their confirmed deliveries in `supplies` */
  delivered: number;
  /** jobs they posted openly in the last year in `buys` */
  posted: number;
  /** their record lists one of `supplies` */
  lists: boolean;
  /** their record says they are looking for one of `buys` */
  looking: boolean;
  /** an opening: your own confirmed deliveries in its field, and whether your record lists it */
  yours?: { delivered: number; listed: boolean };
  /** steps away over real work, as far as the plan reaches; null when outside it */
  hops: number | null;
  /** for two or three steps: the company you would ask for an introduction */
  via: string | null;
  /** companies you have a line with that have worked with them openly */
  mutuals: number;
  available: boolean;
  score: number;
};
export type ScanRead = {
  does: { field: string; delivered: number; listed: boolean }[];
  buys: { field: string; posted: number; listed: boolean }[];
  /** companies in the directory that matched a field either way, and open jobs in a field you do */
  companies: number; jobs: number;
  /** the plan's reach when the scan ran */
  depth: number;
};

/** What the company does and what it buys, each with where that was read from. */
async function sideOf(companyId: string) {
  const since = new Date(Date.now() - YEAR_MS);
  const [listed, held, posted] = await Promise.all([
    db().selectFrom("company_fields").select(["field_id", "kind"]).where("company_id", "=", companyId).execute(),
    db().selectFrom("jobs").select(["field_id", sql<number>`count(*)::int`.as("n")]).where("holder_company_id", "=", companyId).where(settledSql()).groupBy("field_id").execute(),
    db().selectFrom("jobs").select(["field_id", sql<number>`count(*)::int`.as("n")]).where("company_id", "=", companyId).where("created_at", ">=", since).groupBy("field_id").execute(),
  ]);
  const does = new Map<string, { delivered: number; listed: boolean }>(), buys = new Map<string, { posted: number; listed: boolean }>();
  for (const h of held) does.set(h.field_id, { delivered: h.n, listed: false });
  for (const p of posted) buys.set(p.field_id, { posted: p.n, listed: false });
  for (const l of listed) {
    if (l.kind === "wanted") buys.set(l.field_id, { posted: buys.get(l.field_id)?.posted ?? 0, listed: true });
    else does.set(l.field_id, { delivered: does.get(l.field_id)?.delivered ?? 0, listed: true });
  }
  does.delete(CAPITAL); buys.delete(CAPITAL);
  return { does, buys };
}

type Candidate = { id: string; score: number; worked: string[]; wanted: string[]; delivered: Record<string, number>; posted: Record<string, number>; available: boolean };

/** Listed, active, real companies that do a field you buy or buy a field you do, by what they delivered, posted openly or list. */
async function candidates(me: string, viewer: Actor, does: string[], buys: string[]): Promise<Candidate[]> {
  const all = [...new Set([...does, ...buys])];
  if (!all.length) return [];
  const since = new Date(Date.now() - YEAR_MS);
  const open = (j: string) => sql`(not ${sql.ref(`${j}.direct`)} and ${sql.ref(`${j}.visibility`)} in ('public', 'members') and ${realSql(j)})`;
  const r = await sql<Candidate>`
    select c.id, c.score,
      coalesce((select array_agg(f.field_id) from company_fields f where f.company_id = c.id and f.kind = 'worked'), '{}') as worked,
      coalesce((select array_agg(f.field_id) from company_fields f where f.company_id = c.id and f.kind = 'wanted'), '{}') as wanted,
      coalesce((select jsonb_object_agg(x.field_id, x.n) from (select j.field_id, count(*)::int as n from jobs j where j.holder_company_id = c.id and ${deliverySql("j")} group by j.field_id) x), '{}') as delivered,
      coalesce((select jsonb_object_agg(x.field_id, x.n) from (select j.field_id, count(*)::int as n from jobs j where j.company_id = c.id and j.created_at >= ${since} and ${open("j")} group by j.field_id) x), '{}') as posted,
      coalesce(a.available and (a.until is null or a.until >= current_date), false) as available
    from companies c left join availability a on a.company_id = c.id
    where c.state = 'active' and c.in_directory and not c.demo and c.id <> ${me}
      and not exists (select 1 from memberships m where m.company_id = c.id and m.person_id = ${viewer.personId} and m.removed_at is null)
      and (exists (select 1 from company_fields f where f.company_id = c.id and f.field_id = any(${all}::text[]))
        or exists (select 1 from jobs j where j.holder_company_id = c.id and j.field_id = any(${buys}::text[]) and ${deliverySql("j")})
        or exists (select 1 from jobs j where j.company_id = c.id and j.field_id = any(${does}::text[]) and j.created_at >= ${since} and ${open("j")}))
    order by c.score desc, c.id limit ${READS.companies}`.execute(db());
  return r.rows;
}

/** For each company, how many of the companies you have a line with have worked with it, over work anyone could see (as reach walks). */
async function mutualsOf(me: string, ids: string[]) {
  if (!ids.length) return new Map<string, number>();
  const r = await sql<{ id: string; n: number }>`
    with mine as (select distinct case when company_id = ${me} then holder_company_id else company_id end as cp from jobs where ${LINE} and (company_id = ${me} or holder_company_id = ${me}))
    select x.id, count(distinct x.cp)::int as n from (
      select company_id as id, holder_company_id as cp from jobs where ${OPEN_LINE} and company_id = any(${ids}::uuid[])
      union all select holder_company_id as id, company_id as cp from jobs where ${OPEN_LINE} and holder_company_id = any(${ids}::uuid[])
    ) x join mine m on m.cp = x.cp where x.cp <> ${me} group by x.id`.execute(db());
  return new Map(r.rows.map((x) => [x.id, x.n]));
}

/** Open Market jobs any member can see and take, in a field you do, posted by somebody else and not yet answered by you. */
async function openings(me: string, does: string[]) {
  if (!does.length) return [];
  return db().selectFrom("jobs").select(["jobs.id", "jobs.company_id", "jobs.field_id"])
    .where("jobs.state", "=", "open").where((eb) => eb.or([eb("jobs.deadline", "is", null), eb("jobs.deadline", ">", new Date())]))
    .where("jobs.direct", "=", false).where("jobs.visibility", "in", ["public", "members"]).where("jobs.field_id", "<>", CAPITAL).where("jobs.field_id", "in", does)
    .where("jobs.company_id", "<>", me).where(realJob)
    .where((eb) => eb.exists(eb.selectFrom("companies as op").select("op.id").whereRef("op.id", "=", "jobs.company_id").where("op.state", "=", "active")))
    .where((eb) => eb.not(eb.exists(eb.selectFrom("counter_offers as o").select("o.id").whereRef("o.job_id", "=", "jobs.id").where("o.by_company_id", "=", me))))
    .orderBy("jobs.created_at", "desc").orderBy("jobs.id", "desc").limit(READS.jobs).execute();
}

const near = (hops: number | null) => (hops === 1 ? 6 : hops === 2 ? 4 : hops === 3 ? 2 : 0);

/** One scan for the viewer's company: the findings, best first within each kind, and what it read. Nothing is written here. */
export async function scanFor(viewer: Actor): Promise<{ findings: Finding[]; read: ScanRead }> {
  const me = viewer.companyId!;
  const side = await sideOf(me);
  const does = [...side.does.keys()], buys = [...side.buys.keys()];
  const [depth, rows, jobs] = await Promise.all([reachDepth(me), candidates(me, viewer, does, buys), openings(me, does)]);
  const [within, shown, mutuals] = await Promise.all([
    reach(me, depth).then((w) => new Map(w.map((x) => [x.id, x]))),
    rows.length ? redactForViewer(db(), viewer, rows.map((r) => ({ id: r.id, fields: r.worked }))) : Promise.resolve([]),
    mutualsOf(me, rows.map((r) => r.id)),
  ]);
  // a company that hides its fields from this viewer is matched only on the work it delivered or posted, never on what it lists
  const hides = new Set(shown.filter((s) => s.hidden.includes("fields")).map((s) => s.id));
  const where = (id: string) => { const w = within.get(id); return { hops: w?.hops ?? null, via: w?.via ?? null }; };
  const found: Finding[] = [];
  for (const r of rows) {
    const worked = hides.has(r.id) ? [] : r.worked, wanted = hides.has(r.id) ? [] : r.wanted;
    const supplies = buys.filter((f) => (r.delivered[f] ?? 0) > 0 || worked.includes(f));
    const takes = does.filter((f) => (r.posted[f] ?? 0) > 0 || wanted.includes(f));
    if (!supplies.length && !takes.length) continue;
    const kind: ScanKind = supplies.length && takes.length ? "partner" : supplies.length ? "supplier" : "buyer";
    const delivered = supplies.reduce((t, f) => t + (r.delivered[f] ?? 0), 0), posted = takes.reduce((t, f) => t + (r.posted[f] ?? 0), 0);
    const lists = supplies.some((f) => worked.includes(f)), looking = takes.some((f) => wanted.includes(f));
    const at = where(r.id), m = mutuals.get(r.id) ?? 0;
    // shown work counts most, then nearness, shared counterparties, a record that says so, and the company's score
    const score = (kind === "partner" ? 12 : 8) + Math.min(delivered, 5) * 3 + Math.min(posted, 5) * 3 + (lists ? 1 : 0) + (looking ? 1 : 0)
      + near(at.hops) + Math.min(m, 4) * 2 + (r.available && kind !== "buyer" ? 2 : 0) + Math.round(Number(r.score) / 25);
    found.push({ kind, company: r.id, supplies, buys: takes, delivered, posted, lists, looking, ...at, mutuals: m, available: r.available && kind !== "buyer", score });
  }
  for (const j of jobs) {
    const mine = side.does.get(j.field_id) ?? { delivered: 0, listed: false }, at = where(j.company_id);
    const score = 10 + Math.min(mine.delivered, 5) * 2 + (mine.listed ? 1 : 0) + near(at.hops);
    found.push({ kind: "opening", company: j.company_id, job: j.id, supplies: [], buys: [j.field_id], delivered: 0, posted: 0, lists: false, looking: false, yours: mine, ...at, mutuals: 0, available: false, score });
  }
  // at most PER_POSTER open jobs from one company, so one busy poster does not fill the list (live 2026-12-12: nearly all of eight were one company's)
  const pick = (k: ScanKind) => {
    const ranked = found.filter((f) => f.kind === k).sort((a, z) => z.score - a.score);
    if (k !== "opening") return ranked.slice(0, SCAN_SHOWS[k]);
    const per = new Map<string, number>();
    return ranked.filter((f) => { const n = per.get(f.company) ?? 0; per.set(f.company, n + 1); return n < PER_POSTER; }).slice(0, SCAN_SHOWS[k]);
  };
  const findings = (Object.keys(SCAN_SHOWS) as ScanKind[]).flatMap(pick);
  return {
    findings,
    read: {
      does: [...side.does].map(([field, v]) => ({ field, ...v })), buys: [...side.buys].map(([field, v]) => ({ field, ...v })),
      companies: found.filter((f) => f.kind !== "opening").length, jobs: jobs.length, depth,
    },
  };
}

type Named = { id: string; handle: string; name: string; face: string | null };
/** A finding as shown: the company or the job read again for this viewer, who could introduce you, and whether it is new since the scan before. */
export type ScanItem = Omit<Finding, "job" | "company" | "via"> & { fresh: boolean; via: Named | null } & (
  | { job: { id: string; code: string; title: string; price: bigint; currency: string; deadline: Date | null; field_id: string; poster_handle: string; poster_name: string; poster_face: string | null }; company: null }
  | { job: null; company: Named & { score: number | null; trade: string | null; location: string | null; hidden: string[] } });

/** One finding's identity across scans: the job, or the company. */
export const keyOf = (f: Pick<Finding, "job" | "company">) => (f.job ? `job:${f.job}` : `co:${f.company}`);

/** The company's newest scan as this viewer may see it now: each company still listed and active, each job still open, what a company
 *  hides from this viewer left out, and what is new since the scan before. Null when the company has never scanned. */
export async function scanView(viewer: Actor) {
  const co = viewer.companyId;
  if (!co) return null;
  const [now, before] = await db().selectFrom("network_scans").select(["id", "created_at", "findings", "read", "weekly"]).where("company_id", "=", co)
    .orderBy("created_at", "desc").orderBy("id", "desc").limit(2).execute();
  if (!now) return null;
  const findings = now.findings as Finding[], read = now.read as ScanRead;
  const earlier = before ? new Set((before.findings as Finding[]).map(keyOf)) : null;
  const coIds = [...new Set(findings.filter((f) => !f.job).map((f) => f.company))];
  const viaIds = [...new Set(findings.map((f) => f.via).filter((v): v is string => !!v))];
  const jobIds = findings.map((f) => f.job).filter((j): j is string => !!j);
  const [cos, vias, jobs, fields] = await Promise.all([
    coIds.length ? db().selectFrom("companies as c").select(["c.id", "c.handle", "c.name", "c.score", "c.trade", "c.location", faceSql("c.id").as("face")])
      .where("c.id", "in", coIds).where("c.state", "=", "active").where("c.in_directory", "=", true).where("c.demo", "=", false).execute() : Promise.resolve([]),
    viaIds.length ? db().selectFrom("companies as c").select(["c.id", "c.handle", "c.name", faceSql("c.id").as("face")]).where("c.id", "in", viaIds).where("c.state", "=", "active").execute() : Promise.resolve([]),
    jobIds.length ? db().selectFrom("jobs").innerJoin("companies as p", "p.id", "jobs.company_id")
      .select(["jobs.id", "jobs.code", "jobs.title", "jobs.price", "jobs.currency", "jobs.deadline", "jobs.field_id", "p.handle as poster_handle", "p.name as poster_name", faceSql("p.id").as("poster_face")])
      .where("jobs.id", "in", jobIds).where("jobs.state", "=", "open").where((eb) => eb.or([eb("jobs.deadline", "is", null), eb("jobs.deadline", ">", new Date())]))
      .where("jobs.direct", "=", false).where("jobs.visibility", "in", ["public", "members"]).where("p.state", "=", "active").execute() : Promise.resolve([]),
    db().selectFrom("fields").select(["id", "name", "hue_solid", "hue_room", "hue_deep"]).execute(),
  ]);
  // `fields` rides along only so the resolver says whether the company hides them from this viewer (it checks the keys a row has)
  const seen = new Map((await redactForViewer(db(), viewer, cos.map((c) => ({ ...c, fields: [] as string[] })))).map((c) => [c.id, c]));
  const viaOf = new Map(vias.map((v) => [v.id, v])), jobOf = new Map(jobs.map((j) => [j.id, { ...j, price: BigInt(j.price) }]));
  const items: ScanItem[] = [];
  for (const f of findings) {
    const via = f.via ? viaOf.get(f.via) ?? null : null;
    const fresh = !!earlier && !earlier.has(keyOf(f));
    if (f.job) { const job = jobOf.get(f.job); if (job) items.push({ ...f, fresh, via, job, company: null }); continue; }
    const c = seen.get(f.company);
    if (!c) continue;
    // a company that has since hidden its fields from this viewer is not quoted on them; found only on what it listed, it drops out
    if (c.hidden.includes("fields")) { if (f.delivered || f.posted) items.push({ ...f, lists: false, looking: false, fresh, via, job: null, company: c }); continue; }
    items.push({ ...f, fresh, via, job: null, company: c });
  }
  return { id: now.id, at: now.created_at, weekly: now.weekly, read, items, fields: new Map(fields.map((x) => [x.id, x])), first: !before };
}
export type ScanView = NonNullable<Awaited<ReturnType<typeof scanView>>>;
