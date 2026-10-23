// The Race, cut the prototype's way (legacy/src/app/race/page.tsx): the four boards from boards(), one of them drawn as the field,
// where you stand on all four at once, the faces earned, and who opted in with no confirmed work and so has no rank.
import { sql } from "kysely";
import { db } from "@/core/db/client";
import { boards, FACES, COUNTS } from "./queries";
import type { Actor } from "@/core/session";

export type BoardId = "height" | "breadth" | "flow" | "chain";
export const BOARD_IDS: BoardId[] = ["height", "breadth", "flow", "chain"];
export const isBoard = (v: string | undefined): v is BoardId => !!v && (BOARD_IDS as string[]).includes(v);

/** Each row's standing is the score its record shows this viewer, null when hidden (P1-2). */
export async function raceBoard(viewer: Actor | null) {
  const companyId = viewer?.companyId ?? null;
  const [b, me, unranked, accepters, none] = await Promise.all([
    boards(1000, viewer),
    companyId ? db().selectFrom("companies").select(["race_opt_in", "score"]).where("id", "=", companyId).executeTakeFirst() : null,
    db().selectFrom("companies as c").select(sql<number>`count(*)`.as("n")).where("c.race_opt_in", "=", true).where("c.state", "=", "active")
      // the Race counts counter-signed work only; an operator-decided dispute is not (0024)
      .where(({ not, exists, selectFrom }) => not(exists(selectFrom("jobs").innerJoin("companies as h", "h.id", "jobs.holder_company_id").select("jobs.id").whereRef("jobs.holder_company_id", "=", "c.id").where("jobs.state", "in", ["confirmed", "paid"]).where("jobs.decided_by_operator", "=", false).where(COUNTS))))
      .executeTakeFirst(),
    // how many different companies confirmed each holder's work: a board only counts what somebody else ticked
    db().selectFrom("jobs").innerJoin("companies as h", "h.id", "jobs.holder_company_id").select(["jobs.holder_company_id", sql<number>`count(distinct jobs.company_id)`.as("n")]).where("jobs.state", "in", ["confirmed", "paid"]).where("jobs.decided_by_operator", "=", false).where(COUNTS).groupBy("jobs.holder_company_id").execute(),
    // who opted in with nothing confirmed, named only when listed in the directory (the walk's rule, 24 E-17), oldest first
    db().selectFrom("companies as c").select(["c.handle", "c.name"]).where("c.race_opt_in", "=", true).where("c.state", "=", "active").where("c.in_directory", "=", true)
      .where(({ not, exists, selectFrom }) => not(exists(selectFrom("jobs").innerJoin("companies as h", "h.id", "jobs.holder_company_id").select("jobs.id").whereRef("jobs.holder_company_id", "=", "c.id").where("jobs.state", "in", ["confirmed", "paid"]).where("jobs.decided_by_operator", "=", false).where(COUNTS))))
      .orderBy("c.created_at").limit(12).execute(),
  ]);
  // where each shown standing has been over the last 90 days, from its own history (the record's range, records/queries recordSummary)
  const shown = b.height.filter((r) => r.score !== null).map((r) => r.id);
  const since = new Date(Date.now() - 90 * 86_400_000);
  const hist = shown.length ? await db().selectFrom("score_history").select(["company_id", sql<number>`min(score)`.as("lo"), sql<number>`max(score)`.as("hi")]).where("company_id", "in", shown).where("at", ">=", since).groupBy("company_id").execute() : [];
  const range: Record<string, { lo: number; hi: number }> = {};
  for (const r of b.height) {
    if (r.score === null) continue;
    const h = hist.find((x) => x.company_id === r.id);
    range[r.id] = { lo: Math.min(r.score, Number(h?.lo ?? r.score)), hi: Math.max(r.score, Number(h?.hi ?? r.score)) };
  }
  const by = Object.fromEntries(accepters.map((r) => [r.holder_company_id!, Number(r.n)]));
  const rank = (list: { id: string }[]) => { const i = companyId ? list.findIndex((r) => r.id === companyId) : -1; return i < 0 ? null : i + 1; };
  // each company wears one face, its highest; "past it" counts everybody at or over the mark, so the rows never sum past the field
  const faces = FACES.map(([at, name]) => ({ at, name, wearing: b.height.filter((r) => r.face === name).length, past: b.height.filter((r) => r.height >= at).length })).reverse();
  return {
    boards: { height: b.height, breadth: b.breadth, flow: b.flow, chain: b.chain },
    entrants: b.entrants,
    unranked: Number(unranked?.n ?? 0),
    unrankedNamed: none,
    range,
    accepters: by as Record<string, number>,
    faces,
    myId: companyId,
    me: me ? { optedIn: !!me.race_opt_in, score: me.score, place: { height: rank(b.height), breadth: rank(b.breadth), flow: rank(b.flow), chain: rank(b.chain) } } : null,
  };
}
export type RaceBoard = Awaited<ReturnType<typeof raceBoard>>;
export type RaceRow = RaceBoard["boards"]["height"][number];

/** The field below the podium, cut into bands at its widest real gaps (pantara1 race `bands`): rows from `topN` on, at most `cuts` cuts,
 *  each band labelled by its own values ("43 — 42", or one value when the band holds one). Computed over the rows on the page only, so a
 *  band never describes a row nobody can see. Pure. */
export function bands<T>(list: T[], num: (r: T) => number, fig: (r: T) => string, topN = 3, cuts = 3) {
  const tail = list.slice(topN);
  const gaps = tail.slice(0, -1).map((e, i) => ({ i: i + 1, gap: num(e) - num(tail[i + 1]!) })).filter((g) => g.gap > 0);
  const picked = gaps.sort((a, z) => z.gap - a.gap || a.i - z.i).slice(0, cuts).map((g) => g.i).sort((a, z) => a - z);
  const out: { from: number; label: string; one: boolean }[] = [];
  let start = 0;
  for (const p of [...picked, tail.length]) {
    if (p <= start) continue;
    const first = tail[start]!; const last = tail[p - 1]!;
    const one = num(first) === num(last);
    out.push({ from: topN + start, label: one ? fig(first) : `${fig(first)} — ${fig(last)}`, one });
    start = p;
  }
  return out;
}
