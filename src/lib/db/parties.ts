/* ─── ROUND 30 · M5 · WHO A JOB'S TWO PARTIES ARE ───────────────────────────

   ⛔ **`/api/settled` ANSWERED ANYBODY WITH A COOKIE-SHAPED STRING.** *Driven:
   `curl -H 'cookie: pantara.session=made-up-value-nobody-issued'` returned
   **200** and the settlement rows for any job named — kind, cause, who decided,
   the amount, **and both parties' stated resolutions**. The middleware checks
   that a cookie EXISTS and not that it names a row, deliberately, because it
   runs on the edge and the spine reads `node:fs`* (`session.ts` §J5) — **so
   every route has to run the half that needs the database, and this one never
   did.**

   ⛔ **AND ITS OWN HEADER SAID IT WAS SAFE:** *"AND IT IS NOT PUBLIC. The
   middleware turns a request with no session round."* **True, and not the
   claim that mattered.** *Round fifteen's sharpest finding is a surface whose
   REFUSAL has gone stale, because everything about it reads as rigour.*

   ⚑ **ONE LENS, NOT A CHECK IN THE ROUTE.** *A job's parties live in two places
   — the `jobs` row once somebody has moved it, and the generated record for
   every brick nobody has touched — and a route that knew about only one of them
   would be right about half the market.*                                   */
import { sql } from "./pg";
import { BRICK_BY_CODE } from "../seed";

export interface Parties {
  /** the handle that posted it */
  issuer: string | null;
  /** the handle doing it, if anybody is */
  holder: string | null;
  /** false when no such job exists anywhere */
  known: boolean;
}

export async function partiesOf(job: string): Promise<Parties> {
  const code = String(job ?? "").trim();
  if (!code) return { issuer: null, holder: null, known: false };

  /* ⛔ THE ROW FIRST, BECAUSE IT IS THE HALF THAT CAN HAVE MOVED. *A member who
     took a job is the holder from that moment; the generated record still says
     whatever it was drawn with.* */
  const rows = await sql<{ issuer: string | null; holder: string | null }>(
    `select mi.label as issuer, m.label as holder
       from jobs j
  left join members m  on m.id  = j.holder
  left join members mi on mi.id = j.issuer
      where j.label = $1::text`, [code]).catch(() => []);

  const b = BRICK_BY_CODE[code];
  if (!rows.length && !b) return { issuer: null, holder: null, known: false };

  return {
    issuer: rows[0]?.issuer ?? b?.issuer ?? null,
    holder: rows[0]?.holder ?? b?.holder ?? null,
    known: true,
  };
}

/** ⛔ THE ONE PREDICATE. *There is no third party on this platform — the person
 *  who receives the work is the person who says it is done — so "a party" is
 *  these two handles and nobody else.* */
export const isParty = (p: Parties, handle: string | null | undefined): boolean =>
  !!handle && (p.issuer === handle || p.holder === handle);
