// Four boards from real rows, for companies that opted in: height, breadth, flow, chain. Faces are earned at 75/125/200 confirmed jobs.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { redactForViewer } from "@/core/visibility";
import { COUNTS, faceFor } from "@/core/faces";
import type { Actor } from "@/core/session";

export { FACES, faceFor, COUNTS } from "@/core/faces";

/** The jobs every board reads (`jobs`, holder `h`): counter-signed work of a company on the boards; an operator-decided dispute is not (0024). */
const COUNTED = sql<boolean>`(jobs.state in ('confirmed', 'paid') and not jobs.decided_by_operator and h.race_opt_in and ${COUNTS})`;
/** A step that ended without delivery: it neither runs nor costs, so a project still finishes without it (projects/queries ENDED). */
const ENDED = sql`'withdrawn', 'expired', 'handed_back'`;

/** The k-th job for the same client counts for 1/k (legacy race "Discount repeat clients"). */
const harmonic = (n: number) => { let s = 0; for (let k = 1; k <= n; k++) s += 1 / k; return s; };

/** `score` on each row is the score as that record shows it to `viewer` (null when hidden from them), and only a visible one breaks a tie (P1-2; SPEC §How a record looks · U2). */
export async function boards(limit = 20, viewer: Pick<Actor, "personId" | "companyId" | "operator"> | null = null) {
  const jobs = () => db().selectFrom("jobs").innerJoin("companies as h", "h.id", "jobs.holder_company_id").where(COUNTED);
  const [rows, pairs, cells, flows, chains] = await Promise.all([
    db().selectFrom("companies as c")
      .innerJoin(jobs().select(["jobs.holder_company_id", sql<number>`count(*)`.as("height"), sql<number>`count(distinct jobs.field_id)`.as("breadth")]).groupBy("jobs.holder_company_id").as("s"), (j) => j.onRef("s.holder_company_id", "=", "c.id"))
      .select(["c.id", "c.handle", "c.name", "c.score", "c.demo", "s.height", "s.breadth"]).where("c.state", "=", "active").execute(),
    // who confirmed each holder's work, and how often: a board only counts what somebody else ticked
    jobs().select(["jobs.holder_company_id", "jobs.company_id", sql<number>`count(*)`.as("n")]).groupBy(["jobs.holder_company_id", "jobs.company_id"]).execute(),
    jobs().select(["jobs.holder_company_id", "jobs.field_id", sql<number>`count(*)`.as("n")]).groupBy(["jobs.holder_company_id", "jobs.field_id"]).execute(),
    // paid out means sent to the worker (Money-Services p1): what reached the holder after the fee, once the rail confirmed it (money FIGURES.received)
    jobs().innerJoin("holds", "holds.job_id", "jobs.id").select(["jobs.holder_company_id", "holds.currency", sql<string>`sum(holds.payee_minor)::text`.as("minor")])
      .where("holds.state", "in", ["released", "split"]).where("holds.rail_release_ref", "is not", null).where("holds.payee_minor", "is not", null).whereRef("holds.payee_company_id", "=", "jobs.holder_company_id")
      .groupBy(["jobs.holder_company_id", "holds.currency"]).execute(),
    // each project the holder carried a confirmed job inside, and whether every live step of it is confirmed or paid (projects: "done")
    jobs().innerJoin("project_jobs as pj", "pj.job_id", "jobs.id").select(["jobs.holder_company_id", "pj.project_id", sql<number>`count(*)`.as("mine"),
      sql<number>`(select count(*) from project_jobs q join jobs s on s.id = q.job_id where q.project_id = pj.project_id and s.state not in (${ENDED}))`.as("total"),
      sql<boolean>`not exists (select 1 from project_jobs q join jobs s on s.id = q.job_id where q.project_id = pj.project_id and s.state not in ('confirmed', 'paid', ${ENDED}))`.as("closed")])
      .groupBy(["jobs.holder_company_id", "pj.project_id"]).orderBy(sql`min(jobs.confirmed_at)`).execute(),
  ]);
  const of = <R extends { holder_company_id: string | null }>(list: R[]) => { const m = new Map<string, R[]>(); for (const r of list) m.set(r.holder_company_id!, [...(m.get(r.holder_company_id!) ?? []), r]); return m; };
  const [byPair, byCell, byFlow, byChain] = [of(pairs), of(cells), of(flows), of(chains)];
  const all = (await redactForViewer(db(), viewer, rows)).map(({ hidden: _hidden, ...r }) => {
    const p = byPair.get(r.id) ?? []; const projects = (byChain.get(r.id) ?? []).map((x) => ({ closed: !!x.closed, mine: Number(x.mine), total: Number(x.total) }));
    return {
      ...r, height: Number(r.height), breadth: Number(r.breadth), face: faceFor(Number(r.height)),
      weighted: Math.round(p.reduce((s, x) => s + harmonic(Number(x.n)), 0) * 10) / 10, accepters: p.length,
      fields: Object.fromEntries((byCell.get(r.id) ?? []).map((x) => [x.field_id, Number(x.n)])) as Record<string, number>,
      flow: Object.fromEntries((byFlow.get(r.id) ?? []).map((x) => [x.currency, BigInt(x.minor)])) as Record<string, bigint>,
      projects, landed: projects.filter((x) => x.closed).length, carried: projects.length,
    };
  });
  type Row = (typeof all)[number];
  const top = (key: (r: Row) => number | bigint, list = all) => list.filter((r) => key(r) > 0).sort((a, b) => { const x = key(a), y = key(b); return x < y ? 1 : x > y ? -1 : (b.score ?? -1) - (a.score ?? -1) || a.name.localeCompare(b.name); }).slice(0, limit);
  // each currency is its own board: nothing converts, so nothing is added across them
  const currencies = [...new Set(flows.map((f) => f.currency))].sort();
  return {
    height: top((r) => r.height), weighted: top((r) => r.weighted), breadth: top((r) => r.breadth),
    // a finished project ranks first; a project still running only between equals (legacy race keyOf chain)
    chain: top((r) => r.landed * 1000 + r.carried),
    flow: Object.fromEntries(currencies.map((c) => [c, top((r) => r.flow[c] ?? 0n)])) as Record<string, Row[]>,
    currencies, entrants: all.length,
  };
}

export async function standing(companyId: string) {
  const c = await db().selectFrom("companies").select("race_opt_in").where("id", "=", companyId).executeTakeFirst();
  const b = await boards(1000);
  const rank = (list: { id: string }[]) => { const i = list.findIndex((r) => r.id === companyId); return i < 0 ? null : i + 1; };
  return { optedIn: !!c?.race_opt_in, height: rank(b.height), breadth: rank(b.breadth), chain: rank(b.chain), flow: Object.fromEntries(b.currencies.map((cur) => [cur, rank(b.flow[cur]!)])), face: b.height.find((r) => r.id === companyId)?.face ?? null };
}
