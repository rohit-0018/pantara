// Four boards from real rows, for companies that opted in: height, breadth, flow, chain. Faces are earned at 75/125/200 confirmed jobs.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { redactForViewer } from "@/core/visibility";
import type { Actor } from "@/core/session";

export const FACES = [[200, "Pillar"], [125, "Keystone"], [75, "Cornerstone"]] as const;
export const faceFor = (confirmed: number) => FACES.find(([n]) => confirmed >= n)?.[1] ?? null;

/** A job a board counts for its holder (`jobs` row, holder company `h`): a real one, or any of a demo company's own; a demo job never lifts a
 *  real company (24 E-16, pulse()'s rule). */
export const COUNTS = sql<boolean>`(h.demo or (not jobs.demo and not exists (select 1 from companies p where p.id = jobs.company_id and p.demo)))`;

/** `score` on each row is the score as that record shows it to `viewer` (null when hidden from them), and only a visible one breaks a tie (P1-2; SPEC §How a record looks · U2). */
export async function boards(limit = 20, viewer: Pick<Actor, "personId" | "companyId" | "operator"> | null = null) {
  const rows = await db().selectFrom("companies as c")
    // boards count counter-signed work only; an operator-decided dispute is not (0024)
    .leftJoin(db().selectFrom("jobs").innerJoin("companies as h", "h.id", "jobs.holder_company_id").select(["jobs.holder_company_id", sql<number>`count(*)`.as("height"), sql<number>`count(distinct jobs.field_id)`.as("breadth"), sql<string>`coalesce(sum(jobs.price) filter (where jobs.state = 'paid' and jobs.currency = 'GBP'), 0)::text`.as("flow_gbp"), sql<number>`count(distinct jobs.project_id) filter (where jobs.project_id is not null)`.as("chain")])
      .where("jobs.state", "in", ["confirmed", "paid"]).where("jobs.decided_by_operator", "=", false).where(COUNTS).groupBy("jobs.holder_company_id").as("s"), (j) => j.onRef("s.holder_company_id", "=", "c.id"))
    .select(["c.id", "c.handle", "c.name", "c.score", "c.demo", "s.height", "s.breadth", "s.flow_gbp", "s.chain"])
    .where("c.race_opt_in", "=", true).where("c.state", "=", "active").where(sql<boolean>`coalesce(s.height, 0) > 0`).execute();
  const all = (await redactForViewer(db(), viewer, rows)).map(({ hidden: _hidden, ...r }) => ({ ...r, height: Number(r.height ?? 0), breadth: Number(r.breadth ?? 0), flow: BigInt(r.flow_gbp ?? "0"), chain: Number(r.chain ?? 0), face: faceFor(Number(r.height ?? 0)) }));
  const top = <K extends "height" | "breadth" | "flow" | "chain">(k: K) => [...all].filter((r) => (typeof r[k] === "bigint" ? (r[k] as bigint) > 0n : (r[k] as number) > 0)).sort((a, b) => (a[k] < b[k] ? 1 : a[k] > b[k] ? -1 : (a.score ?? -1) < (b.score ?? -1) ? 1 : (a.score ?? -1) > (b.score ?? -1) ? -1 : a.name.localeCompare(b.name))).slice(0, limit);
  return { height: top("height"), breadth: top("breadth"), flow: top("flow"), chain: top("chain"), entrants: all.length };
}

export async function standing(companyId: string) {
  const c = await db().selectFrom("companies").select("race_opt_in").where("id", "=", companyId).executeTakeFirst();
  const b = await boards(1000);
  const rank = (list: { id: string }[]) => { const i = list.findIndex((r) => r.id === companyId); return i < 0 ? null : i + 1; };
  return { optedIn: !!c?.race_opt_in, height: rank(b.height), breadth: rank(b.breadth), flow: rank(b.flow), chain: rank(b.chain), face: b.height.find((r) => r.id === companyId)?.face ?? null };
}
