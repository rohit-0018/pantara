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
  const [b, me, unranked, accepters] = await Promise.all([
    boards(1000, viewer),
    companyId ? db().selectFrom("companies").select(["race_opt_in", "score"]).where("id", "=", companyId).executeTakeFirst() : null,
    db().selectFrom("companies as c").select(sql<number>`count(*)`.as("n")).where("c.race_opt_in", "=", true).where("c.state", "=", "active")
      // the Race counts counter-signed work only; an operator-decided dispute is not (0024)
      .where(({ not, exists, selectFrom }) => not(exists(selectFrom("jobs").innerJoin("companies as h", "h.id", "jobs.holder_company_id").select("jobs.id").whereRef("jobs.holder_company_id", "=", "c.id").where("jobs.state", "in", ["confirmed", "paid"]).where("jobs.decided_by_operator", "=", false).where(COUNTS))))
      .executeTakeFirst(),
    // how many different companies confirmed each holder's work: a board only counts what somebody else ticked
    db().selectFrom("jobs").innerJoin("companies as h", "h.id", "jobs.holder_company_id").select(["jobs.holder_company_id", sql<number>`count(distinct jobs.company_id)`.as("n")]).where("jobs.state", "in", ["confirmed", "paid"]).where("jobs.decided_by_operator", "=", false).where(COUNTS).groupBy("jobs.holder_company_id").execute(),
  ]);
  const by = Object.fromEntries(accepters.map((r) => [r.holder_company_id!, Number(r.n)]));
  const rank = (list: { id: string }[]) => { const i = companyId ? list.findIndex((r) => r.id === companyId) : -1; return i < 0 ? null : i + 1; };
  const faces = FACES.map(([at, name]) => ({ at, name, wearing: b.height.filter((r) => r.face === name).length })).reverse();
  return {
    boards: { height: b.height, breadth: b.breadth, flow: b.flow, chain: b.chain },
    entrants: b.entrants,
    unranked: Number(unranked?.n ?? 0),
    accepters: by as Record<string, number>,
    faces,
    myId: companyId,
    me: me ? { optedIn: !!me.race_opt_in, score: me.score, place: { height: rank(b.height), breadth: rank(b.breadth), flow: rank(b.flow), chain: rank(b.chain) } } : null,
  };
}
export type RaceBoard = Awaited<ReturnType<typeof raceBoard>>;
export type RaceRow = RaceBoard["boards"]["height"][number];
