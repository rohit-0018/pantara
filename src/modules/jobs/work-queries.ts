// My Work, cut the prototype's way (legacy/src/app/work/page.tsx, legacy/src/lib/bands.ts): one side at a time (what you hold,
// what you posted), soonest deadline first, split into bands that partition the list so every job counted is a job drawn.
// Built on workList, so the move, who it waits on and the funding note are the same sentences the job page says.
import { sql, type RawBuilder } from "kysely";
import { db } from "@/core/db/client";
import { planFor } from "@/core/plans";
import { workBase, workRow, workSql, WORK_ORDER, type WorkFilters, type WorkRow } from "./queries";

export type Side = "held" | "issued";
export type BandId = "overdue" | "move" | "week" | "later" | "undated" | "frozen" | "owed" | "rest";

const DAY = 86400_000;
const RUNNING = new Set(["open", "accepted", "delivered"]);
const DONE = new Set(["confirmed", "paid"]);

/** The bands in the order the page draws them. Time bands rule in ink by weight; the two state bands keep their state's hue. */
export const BANDS: { id: BandId; label: (s: Side) => string; gloss: string | null; hue: string }[] = [
  { id: "overdue", label: () => "Overdue", gloss: "The deadline has passed. Each of these is writing a consequence now, not later.", hue: "var(--color-disputed)" },
  // a running job with no deadline that waits on this company's move has a band of its own, not "everything else" (26 V-2)
  { id: "move", label: () => "Your move, no deadline", gloss: "No clock runs on these, but nothing moves until you do.", hue: "var(--color-brand)" },
  { id: "week", label: () => "This week", gloss: null, hue: "var(--color-ink)" },
  { id: "later", label: () => "Later", gloss: null, hue: "var(--color-ink-3)" },
  { id: "undated", label: () => "No deadline", gloss: "Still running, waiting on somebody else, with no date set.", hue: "var(--color-ink-3)" },
  { id: "frozen", label: () => "Frozen", gloss: "The two sides disagree. Nothing moves until an operator decides.", hue: "var(--color-disputed)" },
  { id: "owed", label: () => "Ticked, not paid", gloss: "Both of you ticked it. The money has not moved yet.", hue: "var(--color-verified)" },
  { id: "rest", label: () => "Settled or ended", gloss: "Paid, withdrawn, expired or handed back. Nothing is left to do.", hue: "var(--color-ink-4)" },
];
/** A move the page pushes: delivering before the poster has funded is allowed, never urged (it is at the holder's own risk). */
export const ready = (r: Pick<WorkRow, "move" | "fundWait">) => !!r.move && !r.fundWait;
export const isBand = (v: string | undefined): v is BandId => !!v && BANDS.some((b) => b.id === v);

/** First match wins: a disputed job is stopped, not late; a ticked job is owed, not late; then time; an undated running job by whose move it is. */
export function bandOf(r: Pick<WorkRow, "state" | "deadline" | "overdue" | "move" | "fundWait">, now: number): BandId {
  if (r.state === "disputed") return "frozen";
  if (r.state === "confirmed") return "owed";
  if (r.overdue) return "overdue";
  if (RUNNING.has(r.state) && r.deadline) return new Date(r.deadline).getTime() < now + 7 * DAY ? "week" : "later";
  if (RUNNING.has(r.state)) return ready(r) ? "move" : "undated";
  return "rest";
}

/** Money per currency, never summed across them. The currency with the most jobs leads; the rest are counted, not hidden. */
type Cur = { currency: string; minor: bigint; n: number };
function byCurrency(parts: Cur[]): { lead: { currency: string; minor: bigint } | null; others: number; n: number } {
  const m = new Map<string, { minor: bigint; n: number }>();
  for (const r of parts) { if (!r.n) continue; const c = m.get(r.currency) ?? { minor: 0n, n: 0 }; c.minor += r.minor; c.n += r.n; m.set(r.currency, c); }
  const sorted = [...m.entries()].sort((a, z) => z[1].n - a[1].n);
  const first = sorted[0];
  return { lead: first ? { currency: first[0], minor: first[1].minor } : null, others: Math.max(0, sorted.length - 1), n: sorted.reduce((t, [, c]) => t + c.n, 0) };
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
type Dated = { code: string; title: string; hue_solid: string; state: string; deadline: Date | null; overdue: boolean };
function timeline(rows: Dated[], now: number, firstCode: string | null) {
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
async function projectsFor(sideIds: RawBuilder<string>): Promise<{ rolls: ProjectRoll[]; tagOf: Map<string, ProjectTag> }> {
  const tagOf = new Map<string, ProjectTag>();
  // every job on this side that sits in a project, not only the ones the page draws (25 F-2)
  const links = await db().selectFrom("project_jobs as pj").innerJoin("projects as p", "p.id", "pj.project_id").innerJoin("jobs as j", "j.id", "pj.job_id").innerJoin("fields as f", "f.id", "j.field_id")
    .select(["pj.job_id", "p.id", "p.code", "p.title", "f.hue_solid"]).where(sql<boolean>`pj.job_id in ${sideIds}`).execute();
  const ids = links.map((l) => l.job_id);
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
  const hueOf = new Map(links.map((l) => [l.job_id, l.hue_solid]));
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

/** How many cards a band draws before its "more"; a band opened on its own pages by the same number (25 F-2). */
export const BAND_PAGE = 50;
/** The timeline marks at most this many deadlines, soonest first. */
const TIMELINE_MAX = 200;

/** Everything My Work draws, for one side and an optional band, under the same filters the page has always read.
 *  Counts, totals and the timeline are SQL over every row; each band draws at most BAND_PAGE cards (25 F-2). */
export async function workBoard(companyId: string, filters: WorkFilters, opts: { side?: string; band?: string; page?: number } = {}) {
  const now = Date.now();
  const w = workSql(companyId, now);
  const base = () => workBase(companyId, filters).as("w");
  const [figs, plan, standing] = await Promise.all([
    db().selectFrom(base()).select([w.side.as("side"), w.band.as("band"), "w.currency", sql<number>`count(*)`.as("n"), sql<string>`sum(w.price)::text`.as("minor"), sql<number>`count(*) filter (where ${w.ready})`.as("ready"),
      sql<number>`count(*) filter (where w.state in ('delivered', 'confirmed'))`.as("owed_n"), sql<string>`coalesce(sum(w.price) filter (where w.state in ('delivered', 'confirmed')), 0)::text`.as("owed_minor")])
      .groupBy([sql`1`, sql`2`, sql`3`]).execute(),
    planFor(db(), companyId),
    db().selectFrom("jobs").select([
      sql<number>`count(*) filter (where holder_company_id = ${companyId} and state in ('confirmed','paid'))`.as("confirmed"),
      sql<number>`count(*) filter (where company_id = ${companyId} and state = 'open')`.as("open_posted"),
    ]).where((eb) => eb.or([eb("company_id", "=", companyId), eb("holder_company_id", "=", companyId)])).executeTakeFirst(),
  ]);
  const f = figs.map((x) => ({ side: x.side, band: x.band as BandId, currency: x.currency, n: Number(x.n), minor: BigInt(x.minor ?? 0), ready: Number(x.ready), owedN: Number(x.owed_n), owedMinor: BigInt(x.owed_minor) }));
  const heldCount = f.filter((x) => x.side === "held").reduce((t, x) => t + x.n, 0); // a job offered by a hand-on sits with what you hold: accepting makes it yours (review 23 R-7)
  const issuedCount = f.filter((x) => x.side === "issued").reduce((t, x) => t + x.n, 0);
  // the side switch counts what is still live: a withdrawn, expired, handed-back or paid job is nobody's to wait on (26 V-2)
  const live = (s: Side) => f.filter((x) => x.side === s && x.band !== "rest").reduce((t, x) => t + x.n, 0);
  // with nothing held and something posted, the page opens on what you posted rather than on an empty side
  const side: Side = opts.side === "issued" || (opts.side !== "held" && heldCount === 0 && issuedCount > 0) ? "issued" : "held";
  const mine = f.filter((x) => x.side === side);
  const band = isBand(opts.band) ? opts.band : null;
  const counts = Object.fromEntries(BANDS.map((b) => [b.id, mine.filter((x) => x.band === b.id).reduce((t, x) => t + x.n, 0)])) as Record<BandId, number>;
  const page = Math.max(1, opts.page ?? 1);
  const off = band ? (page - 1) * BAND_PAGE : 0; // a band opened on its own pages; the whole side draws the first page of each band
  const onSide = sql<boolean>`${w.side} = ${side}`;
  const [cards, firstToAct, nearest, dated, { rolls, tagOf }] = await Promise.all([
    // inside a band, the ones waiting on your move come first; the deadline order holds within each half
    db().selectFrom(db().selectFrom(base()).selectAll("w").select([w.band.as("band"), sql<number>`row_number() over (partition by ${w.band} order by ${w.ready} desc, w.deadline asc nulls last, w.posted_at desc, w.id)`.as("rn")])
      .where(onSide).$if(!!band, (q) => q.where(sql<boolean>`${w.band} = ${band}`)).as("x"))
      .selectAll("x").where("x.rn", ">", off).where("x.rn", "<=", off + BAND_PAGE).orderBy("x.rn").execute(),
    // the job that bites first: the soonest deadline on this side that is waiting on your move
    db().selectFrom(base()).selectAll("w").where(onSide).where(w.ready).where("w.state", "in", [...RUNNING]).orderBy(WORK_ORDER).limit(1).executeTakeFirst(),
    db().selectFrom(base()).selectAll("w").where(onSide).where("w.state", "in", [...RUNNING]).orderBy(WORK_ORDER).limit(1).executeTakeFirst(),
    db().selectFrom(base()).select(["w.code", "w.title", "w.hue_solid", "w.state", "w.deadline", w.overdue.as("overdue")]).where(onSide).where("w.deadline", "is not", null).where("w.state", "in", [...RUNNING, "disputed", "confirmed"])
      .orderBy(WORK_ORDER).limit(TIMELINE_MAX).execute(),
    projectsFor(sql<string>`(select w.id from ${base()} where ${onSide})`),
  ]);
  const toRow = workRow(companyId, new Date(now));
  const rows = cards.map((c) => ({ ...toRow(c), band: c.band as BandId }));
  const groups = BANDS.filter((b) => !band || b.id === band).map((b) => {
    const rs = rows.filter((r) => r.band === b.id);
    const shown = off + rs.length;
    return { ...b, rows: rs as WorkRow[], count: counts[b.id], more: counts[b.id] > shown };
  }).filter((g) => g.rows.length > 0);
  const first = firstToAct ? toRow(firstToAct) : null;
  // next up is what is due next: a job on a deadline before one with none, even when the dated one waits on the poster's money (26 C-20:
  // a job with no deadline led while one due in 13 days sat under Later); among dated jobs, the one waiting on your move first
  const near = nearest?.deadline && !first?.deadline ? toRow(nearest) : first ?? (nearest ? toRow(nearest) : null);
  return {
    side, band, now, all: rows as WorkRow[], counts, page, more: !!band && counts[band] > off + BAND_PAGE, pageSize: BAND_PAGE, groups, nearest: near, firstToAct: first,
    heldCount, issuedCount, heldLive: live("held"), issuedLive: live("issued"), sideCount: side === "held" ? heldCount : issuedCount,
    overdue: counts.overdue,
    yours: mine.reduce((t, x) => t + x.ready, 0),
    owed: byCurrency(mine.map((x) => ({ currency: x.currency, minor: x.owedMinor, n: x.owedN }))),
    atRisk: byCurrency(mine.filter((x) => x.band === "overdue").map((x) => ({ currency: x.currency, minor: x.minor, n: x.n }))),
    timeline: timeline(dated.map((d) => ({ ...d, overdue: !!d.overdue })), now, near?.code ?? null),
    projects: rolls, projectOf: Object.fromEntries(tagOf) as Record<string, ProjectTag>,
    standing: { plan: plan.name, openCap: plan.caps.open_jobs, openPosted: Number(standing?.open_posted ?? 0), confirmed: Number(standing?.confirmed ?? 0) },
  };
}
export type WorkBoard = Awaited<ReturnType<typeof workBoard>>;

/** What a card needs to make its move in place (walkthrough 2026-10-24 W2: Fund it and Answer left the page): the hold to fund, the
 *  oldest unanswered question, the oldest offer and the hand-on waiting on this company, for the cards drawn only. */
export type CardMove = {
  hold?: { id: string; rail: string; rail_ref: string | null; amount: bigint; currency: string };
  question?: { id: string; body: string; by: string };
  offer?: { id: string; price: bigint | null; currency: string; deadline: Date | null; note: string | null; by: string };
  handOn?: { id: string; state: string; reason: string; from: string; to: string };
};
export async function cardMoves(rows: Pick<WorkRow, "id" | "move">[]): Promise<Record<string, CardMove>> {
  const ids = (m: (s: string) => boolean) => rows.filter((r) => r.move && m(r.move)).map((r) => r.id);
  const fund = ids((m) => m.startsWith("fund ")), ask = ids((m) => m === "answer a question"), offer = ids((m) => m === "decide an offer"), on = ids((m) => m === "decide a hand-on" || m === "accept a hand-on");
  const [holds, qs, offers, handOns] = await Promise.all([
    fund.length ? db().selectFrom("holds").select(["id", "job_id", "rail", "rail_ref", "amount", "currency"]).where("job_id", "in", fund).where("state", "=", "pending").execute() : [],
    ask.length ? db().selectFrom("job_questions as q").innerJoin("companies as c", "c.id", "q.asked_by_company_id").select(["q.id", "q.job_id", "q.body", "c.name as by"]).where("q.job_id", "in", ask).where("q.answered_at", "is", null).orderBy("q.created_at").execute() : [],
    offer.length ? db().selectFrom("counter_offers as o").innerJoin("companies as c", "c.id", "o.by_company_id").select(["o.id", "o.job_id", "o.price", "o.currency", "o.deadline", "o.note", "c.name as by"]).where("o.job_id", "in", offer).where("o.state", "=", "proposed").orderBy("o.created_at").execute() : [],
    on.length ? db().selectFrom("hand_ons as h").innerJoin("companies as f", "f.id", "h.from_company_id").innerJoin("companies as t", "t.id", "h.to_company_id").select(["h.id", "h.job_id", "h.state", "h.reason", "f.name as from", "t.name as to"]).where("h.job_id", "in", on).where("h.state", "in", ["proposed", "poster_agreed"]).orderBy("h.created_at").execute() : [],
  ]);
  const out: Record<string, CardMove> = {};
  const at = (id: string) => (out[id] ??= {});
  for (const h of holds) at(h.job_id).hold ??= { id: h.id, rail: h.rail, rail_ref: h.rail_ref, amount: BigInt(h.amount), currency: h.currency };
  for (const q of qs) at(q.job_id).question ??= { id: q.id, body: q.body, by: q.by };
  for (const o of offers) at(o.job_id).offer ??= { id: o.id, price: o.price == null ? null : BigInt(o.price), currency: o.currency, deadline: o.deadline, note: o.note, by: o.by };
  for (const h of handOns) at(h.job_id).handOn ??= { id: h.id, state: h.state, reason: h.reason, from: h.from, to: h.to };
  return out;
}
