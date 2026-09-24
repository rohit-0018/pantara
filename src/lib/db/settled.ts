/* ─── ROUND 27 · K2 · THE SETTLEMENTS A MEMBER CAUSED, READ BACK ────────────

   ⛔ **STEP ⑤ OF THE TEMPLATE: "where it appears afterwards. If nowhere, the
   slice is not built."** *`SETTLEMENTS` is built at module load from the
   generated record and read by 24 files; `sayHowItEnds` writes a row into a
   table none of them has heard of.* **Without this, two members agree how a
   dispute ends, the money moves in the database, and `/money` says nothing.**

   ⚑ **IT IS `lib/db/jobs.ts`'s SHAPE.** *Only rows a member caused are overlaid
   — every row in this table is one, because the generated settlements live in
   `seed.ts` and never touch it — so the query is small and the fixture stays
   the seed rather than becoming a second source of truth.*

   ⛔ **AND IT NEVER TOUCHES THE FIXTURE'S HASH.** *`npm run seed` imports
   `seed.ts` under plain Node with no database.*

   ── ⛔ THE ONE THING THIS OVERLAY DOES THAT `jobs` DOES NOT ─────────────────

   **It APPENDS. It never replaces.** *A job has one state and the newest write
   wins; a settlement is a movement that happened, and a second one does not
   cancel the first.* ⚑ *So the guard against double-applying is the row's own
   `id`, checked against what is already in the array — the same idempotence
   `hydrate()` claims in `members.ts`, made explicit because appending is the
   one shape where getting it wrong doubles a figure instead of overwriting
   it.*                                                                      */
import { sql } from "./pg";
import { overlay } from "./overlay";
import { SETTLEMENTS } from "../seed";
import type { SettlementRow } from "../types";

type Row = {
  id: string; job: string; kind: string; cause: string; decided_by: string;
  from_h: string; to_h: string; part: number; gbp: string | number; at: string | number;
};

/** ⛔ WHO DECIDED IT, kept beside the row rather than folded into `cause`.
 *  *`SettlementRow` is the generated record's type and every generated row was
 *  decided by the two parties finishing the job; this map is how a surface can
 *  say "both parties agreed" about a row a member caused without the type
 *  growing a field 24 files would have to ignore.* */
export const DECIDED_BY = new Map<string, string>();

async function load(): Promise<void> {
  const rows = await sql<Row>(
    `select id::text as id, job, kind, cause, decided_by, from_h, to_h, part, gbp::text as gbp, at::text as at
       from settlements order by at asc`);

  const have = new Set(SETTLEMENTS.map((s) => s.id));
  for (const r of rows) {
    DECIDED_BY.set(r.id, r.decided_by);
    /* ⛔ APPEND-ONLY, AND IDEMPOTENT BY ID. See the header: this is the one
       overlay shape where a second application doubles a figure. */
    if (have.has(r.id)) continue;
    const row: SettlementRow = {
      id: r.id, brick: r.job, kind: r.kind as SettlementRow["kind"], cause: r.cause,
      at: Number(r.at), from: r.from_h, to: r.to_h, part: Number(r.part),
      gbp: Number(r.gbp), asset: "cash", frozenPrice: Number(r.gbp),
    };
    SETTLEMENTS.push(row);
    have.add(r.id);
  }
}

const it = overlay("settlements", load);
export const refreshSettlements = it.refresh;
export const hydrateSettlements = it.hydrate;
