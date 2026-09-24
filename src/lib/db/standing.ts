/* ─── ROUND 28 · L3 · THE STANDING LOG, READ BACK ───────────────────────────

   ⛔ **`STANDING_LOG` IS BUILT AT MODULE LOAD FROM THE GENERATED RECORD AND IS
   READ BY `standingOf`, WHICH EVERY FIGURE ABOUT A MEMBER GOES THROUGH.**
   *Without this, an act writes a row and every score on the platform is
   unchanged — the exact shape of `G3`'s "a write nobody can see is a leak".*

   ── ⛔ THE FIXTURE'S EVENTS ARE MARKED, NEVER DELETED ──────────────────────

   **The row's own words.** *`fromRecord` is true on every event the generator
   made and false on every one a member caused* — **so the simulated world stays
   until the last moment, and a surface that wants to say which is which can.**
   ⚑ **AND NO CONSEQUENCE IS EVER WRITTEN BETWEEN A REAL MEMBER AND AN INVENTED
   ONE**: an act writes an event for the member who acted, whose counterparty is
   whoever issued the job — and a job a real member holds was posted by a real
   member, because `postBrick` is the only path that makes one.

   ⛔ **AND THE CACHE.** *`lib/standing.ts:88` caches per handle and nothing ever
   cleared it — the brief named this as the trap that costs an hour, and it is
   worse than a stale read: `standingOf` is called during render, so a figure
   read once is frozen for the life of the process.* **`forgetStanding()` is
   exported there and called here, because an overlay that tops up the array a
   cache was computed from has to invalidate it in the same breath.**       */
import { sql } from "./pg";
import { overlay } from "./overlay";
import { STANDING_LOG } from "../seed";
import { forgetStanding } from "../standing";
import type { StandingEvent } from "../types";

/** ⛔ WHICH EVENTS THE GENERATOR MADE. *Marked, never deleted.* */
export const FROM_RECORD = new Set<string>(STANDING_LOG.map((e) => e.id));

async function load(): Promise<void> {
  const rows = await sql<{ id: string; handle: string; job: string; kind: string; counterparty: string; weight: string; k: number; at: string }>(
    `select e.id::text as id, m.label as handle, e.job, e.kind, e.counterparty,
            e.weight::text as weight, e.k, e.at::text as at
       from standing_events e join members m on m.id = e.handle_id
      order by e.at asc`);

  const have = new Set(STANDING_LOG.map((e) => e.id));
  let added = 0;
  for (const r of rows) {
    if (have.has(r.id)) continue;
    const made: StandingEvent = {
      id: r.id, handle: r.handle, at: Number(r.at),
      kind: r.kind as StandingEvent["kind"], brick: r.job,
      counterparty: r.counterparty, weight: Number(r.weight), k: r.k,
    };
    STANDING_LOG.push(made);
    have.add(r.id);
    added++;
  }
  /* ⛔ AND THE CACHE IS CLEARED IN THE SAME BREATH. See the header. */
  if (added) forgetStanding();
}

const it = overlay("standing", load);
export const refreshStanding = it.refresh;
export const hydrateStanding = it.hydrate;
