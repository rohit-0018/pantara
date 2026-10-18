// My Work, cut the prototype's way (legacy/src/app/work/page.tsx, legacy/src/lib/bands.ts): one side at a time (what you hold,
// what you posted), soonest deadline first, split into bands that partition the list so every job counted is a job drawn.
// Built on workList, so the move, who it waits on and the funding note are the same sentences the job page says.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { planFor } from "@/core/plans";
import { workList, WORK_PAGE, type WorkFilters, type WorkRow } from "./queries";

export type Side = "held" | "issued";
export type BandId = "overdue" | "week" | "later" | "frozen" | "owed" | "rest";

const DAY = 86400_000;
const RUNNING = new Set(["open", "accepted", "delivered"]);
const DONE = new Set(["confirmed", "paid"]);

/** The bands in the order the page draws them. Time bands rule in ink by weight; the two state bands keep their state's hue. */
export const BANDS: { id: BandId; label: (s: Side) => string; gloss: string | null; hue: string }[] = [
  { id: "overdue", label: () => "Overdue", gloss: "The deadline has passed; each one is costing you now.", hue: "var(--color-disputed)" },
  { id: "week", label: () => "This week", gloss: null, hue: "var(--color-ink)" },
  { id: "later", label: () => "Later", gloss: null, hue: "var(--color-ink-3)" },
  { id: "frozen", label: () => "Frozen", gloss: "The two sides disagree. Nothing moves until an operator decides.", hue: "var(--color-disputed)" },
  { id: "owed", label: () => "Ticked, not paid", gloss: "Both of you ticked it. The money has not moved yet.", hue: "var(--color-verified)" },
  { id: "rest", label: (s) => (s === "held" ? "Everything else you hold" : "Everything else you posted"), gloss: "Settled, ended, or not on a deadline clock.", hue: "var(--color-ink-4)" },
];
/** A move the page pushes: delivering before the poster has funded is allowed, never urged (it is at the holder's own risk). */
export const ready = (r: Pick<WorkRow, "move" | "fundWait">) => !!r.move && !r.fundWait;
export const isBand = (v: string | undefined): v is BandId => !!v && BANDS.some((b) => b.id === v);

/** First match wins: a disputed job is stopped, not late; a ticked job is owed, not late; then time. */
export function bandOf(r: Pick<WorkRow, "state" | "deadline" | "overdue">, now: number): BandId {
  if (r.state === "disputed") return "frozen";
  if (r.state === "confirmed") return "owed";
  if (r.overdue) return "overdue";
  if (RUNNING.has(r.state) && r.deadline) return new Date(r.deadline).getTime() < now + 7 * DAY ? "week" : "later";
  return "rest";
}

/** Money per currency, never summed across them. The currency with the most jobs leads; the rest are counted, not hidden. */
function byCurrency(rows: WorkRow[]): { lead: { currency: string; minor: bigint } | null; others: number; n: number } {
  const m = new Map<string, { minor: bigint; n: number }>();
  for (const r of rows) { const c = m.get(r.currency) ?? { minor: 0n, n: 0 }; c.minor += r.price; c.n++; m.set(r.currency, c); }
  const sorted = [...m.entries()].sort((a, z) => z[1].n - a[1].n);
  const first = sorted[0];
  return { lead: first ? { currency: first[0], minor: first[1].minor } : null, others: Math.max(0, sorted.length - 1), n: rows.length };
}

/** A span of time in the few letters the prototype uses: 3d, 5w, 4mo, 2.7y. */
export function span(ms: number): string {
  const d = Math.abs(ms) / DAY;
  if (d < 1) return `${Math.max(1, Math.round(d * 24))}h`;
  if (d < 14) return `${Math.round(d)}d`;
  if (d < 90) return `${Math.round(d / 7)}w`;
  if (d < 365) return `${Math.round(d / 30)}mo`;
  return `${(d / 365).toFixed(1).replace(/\.0$/, "")}y`;
}

export type TimelineDot = { code: string; title: string; hue: string; pct: number; lane: number; filled: boolean; overdue: boolean; first: boolean };

/** Every dated job on this side on one axis of time with now marked; filled while it runs, hollow once ticked and waiting on money. */
function timeline(rows: WorkRow[], now: number, firstCode: string | null) {
  const dated = rows.filter((r) => r.deadline && (RUNNING.has(r.state) || r.state === "disputed" || r.state === "confirmed"));
  if (dated.length === 0) return null;
  const ts = dated.map((r) => new Date(r.deadline!).getTime());
  const min = Math.min(now, ...ts); const max = Math.max(now + DAY, ...ts);
  const pad = (max - min) * 0.03; const lo = min - pad; const hi = max + pad;
  const at = (t: number) => ((t - lo) / (hi - lo)) * 100;
  const used = new Map<number, number>();
  const dots: TimelineDot[] = dated.map((r, i) => {
    const pct = at(ts[i]!); const bucket = Math.round(pct / 2.5);
    const lane = used.get(bucket) ?? 0; used.set(bucket, lane + 1);
    return { code: r.code, title: r.title, hue: r.hue_solid, pct, lane: lane % 3, filled: r.state !== "confirmed", overdue: r.overdue, first: r.code === firstCode };
  });
  return { dots, nowPct: at(now), left: min < now ? `${span(now - min)} over` : "", right: max > now ? span(max - now) : "" };
}

export type ProjectTag = { code: string; title: string; done: number; total: number; frees: number };
export type ProjectRoll = { code: string; title: string; hue: string; segments: { code: string; state: string; mine: boolean }[]; yours: number; total: number; frees: number };

/** The projects these jobs sit in: each project's jobs in order, and how many other jobs wait on the ones on this side. */
async function projectsFor(rows: WorkRow[]): Promise<{ rolls: ProjectRoll[]; tagOf: Map<string, ProjectTag> }> {
  const ids = rows.map((r) => r.id);
  const tagOf = new Map<string, ProjectTag>();
  if (ids.length === 0) return { rolls: [], tagOf };
  const links = await db().selectFrom("project_jobs as pj").innerJoin("projects as p", "p.id", "pj.project_id").select(["pj.job_id", "p.id", "p.code", "p.title"]).where("pj.job_id", "in", ids).execute();
  const pids = [...new Set(links.map((l) => l.id))];
  if (pids.length === 0) return { rolls: [], tagOf };
  const [members, deps] = await Promise.all([
    db().selectFrom("project_jobs as pj").innerJoin("jobs as j", "j.id", "pj.job_id").select(["pj.project_id", "pj.position", "j.id", "j.code", "j.state"]).where("pj.project_id", "in", pids).orderBy("pj.position").execute(),
    db().selectFrom("project_dependencies").select(["project_id", "job_id", "depends_on_job_id"]).where("project_id", "in", pids).execute(),
  ]);
  const mine = new Set(ids);
  const stateOf = new Map(members.map((m) => [m.id, m.state]));
  // a job frees the not-yet-done jobs that wait on it, while it is itself not done
  const freesOf = (jobId: string) => DONE.has(stateOf.get(jobId) ?? "") ? 0 : new Set(deps.filter((d) => d.depends_on_job_id === jobId && !DONE.has(stateOf.get(d.job_id) ?? "")).map((d) => d.job_id)).size;
  const hueOf = new Map(rows.map((r) => [r.id, r.hue_solid]));
  const rolls: ProjectRoll[] = pids.map((pid) => {
    const p = links.find((l) => l.id === pid)!;
    const js = members.filter((m) => m.project_id === pid);
    const yoursIds = js.filter((j) => mine.has(j.id)).map((j) => j.id);
    const frees = new Set(deps.filter((d) => d.project_id === pid && yoursIds.includes(d.depends_on_job_id) && !DONE.has(stateOf.get(d.depends_on_job_id) ?? "") && !DONE.has(stateOf.get(d.job_id) ?? "")).map((d) => d.job_id)).size;
    const done = js.filter((j) => DONE.has(j.state)).length;
    for (const id of yoursIds) tagOf.set(id, { code: p.code, title: p.title, done, total: js.length, frees: freesOf(id) });
    return { code: p.code, title: p.title, hue: hueOf.get(yoursIds[0]!) ?? "var(--color-brand)", segments: js.map((j) => ({ code: j.code, state: j.state, mine: mine.has(j.id) })), yours: yoursIds.length, total: js.length, frees };
  });
  rolls.sort((a, z) => z.yours - a.yours || z.frees - a.frees);
  return { rolls, tagOf };
}

/** Everything My Work draws, for one side and an optional band, under the same filters the page has always read. */
export async function workBoard(companyId: string, filters: WorkFilters, opts: { side?: string; band?: string; page?: number } = {}) {
  const now = Date.now();
  const [list, plan, standing] = await Promise.all([
    workList(companyId, filters, { offset: (Math.max(1, opts.page ?? 1) - 1) * WORK_PAGE }),
    planFor(db(), companyId),
    db().selectFrom("jobs").select([
      sql<number>`count(*) filter (where holder_company_id = ${companyId} and state in ('confirmed','paid'))`.as("confirmed"),
      sql<number>`count(*) filter (where company_id = ${companyId} and state = 'open')`.as("open_posted"),
    ]).where((eb) => eb.or([eb("company_id", "=", companyId), eb("holder_company_id", "=", companyId)])).executeTakeFirst(),
  ]);
  const held = list.rows.filter((r) => r.mine || r.offered); // a job offered by a hand-on sits with what you hold: accepting makes it yours (review 23 R-7)
  const issued = list.rows.filter((r) => !r.mine && r.company_id === companyId);
  // with nothing held and something posted, the page opens on what you posted rather than on an empty side
  const side: Side = opts.side === "issued" || (opts.side !== "held" && held.length === 0 && issued.length > 0) ? "issued" : "held";
  const all = side === "held" ? held : issued;
  const band = isBand(opts.band) ? opts.band : null;
  const withBand = all.map((r) => ({ r, band: bandOf(r, now) }));
  const counts = Object.fromEntries(BANDS.map((b) => [b.id, withBand.filter((x) => x.band === b.id).length])) as Record<BandId, number>;
  // inside a band, the ones waiting on your move come first; the deadline order holds within each half
  const groups = BANDS.filter((b) => !band || b.id === band).map((b) => {
    const rows = withBand.filter((x) => x.band === b.id).map((x) => x.r);
    return { ...b, rows: [...rows.filter(ready), ...rows.filter((r) => !ready(r))] };
  }).filter((g) => g.rows.length > 0);
  // the job that bites first: the soonest deadline on this side that is waiting on your move
  const firstToAct = all.find((r) => ready(r) && RUNNING.has(r.state));
  const nearest = firstToAct ?? all.find((r) => RUNNING.has(r.state)) ?? null;
  const { rolls, tagOf } = await projectsFor(all);
  return {
    side, band, now, all, counts, page: Math.max(1, opts.page ?? 1), more: list.more, pageSize: WORK_PAGE, groups, nearest, firstToAct: firstToAct ?? null,
    heldCount: held.length, issuedCount: issued.length,
    overdue: counts.overdue,
    yours: all.filter(ready).length,
    owed: byCurrency(all.filter((r) => r.state === "delivered" || r.state === "confirmed")),
    atRisk: byCurrency(all.filter((r) => r.overdue)),
    timeline: timeline(all, now, nearest?.code ?? null),
    projects: rolls, projectOf: Object.fromEntries(tagOf) as Record<string, ProjectTag>,
    standing: { plan: plan.name, openCap: plan.caps.open_jobs, openPosted: Number(standing?.open_posted ?? 0), confirmed: Number(standing?.confirmed ?? 0) },
  };
}
export type WorkBoard = Awaited<ReturnType<typeof workBoard>>;
