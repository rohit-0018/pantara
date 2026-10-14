/* ─── ROUND 15 · §M8 · DEMAND PUBLICATION ────────────────────────────────────

   `SPEC.md` §19: *"Publishes a member's gap as a signal where that member
   consents, so that whoever could fill it can find them."* The manifest's own
   note: *"A gap is identified and shown to its owner. Publishing it as a signal
   to others is not built."*

   ⛔ THE HALF THE NOTE CALLED DONE IS DONE, AND IT IS NOT WHERE ANYONE LOOKED.
   Measured before a line of this was written: `capabilityInventory().missing`
   is EMPTY for all 63 members, and `unblock().absent` is true ZERO times, so
   BOTH of the Network's two "named absence" panels have never rendered on
   anybody's account. This graph is too dense to have a hole in it. The gap this
   record actually holds is the other one, and it is on every single member:
   a job blocking work they hold, with a queue behind it, that nobody has taken.
   `blockedVentures()` finds it and `/network` already shows it to its owner.

   ⛔ SO WHAT PUBLISHING ADDS IS NOT THE JOB. The job is already on the market.
   It is WHO IS STUCK AND WHAT IS BEHIND IT. An open job standing on its own and
   an open job with four jobs and somebody's venture queued behind it are the
   same row on the wall and two completely different propositions, and only the
   person holding the venture knows which one it is. Publishing says it, with a
   name on it — which is why it is consented rather than automatic. Nobody's
   schedule pressure should be public because a script inferred it.

   ⛔ AND IT IS THE WAITER WHO PUBLISHES, NOT THE ISSUER — WHICH DRIVING
   DECIDED. The first version put the control on "your own stuck job", and then
   the record answered: across the signed-in account's thirteen blocked
   ventures, NOT ONE of the blocking jobs is hers. They belong to Gustav, Ola,
   Dmitri, Astrid, Elena, Pieter. Her gap is real and the job in it is somebody
   else's, which is what a venture IS. So the signal is "I am waiting on this",
   and that is the stronger signal anyway: an issuer saying their own job
   matters is an issuer; four other people saying they are held up by it is a
   market.

   ⚑ AND THE READER IS SOMEBODY WHO COULD ACTUALLY TAKE IT. `unblock()` answers
   "who in MY network", which is the question that has already failed by the
   time a job is stuck. `whoCouldFill()` answers the other one — everybody on
   the market whose record carries confirmed work in that field, at any
   distance — and that count is what the publish control states before you
   press it.

   Held in the browser like the rail, the acceptance declaration and the
   Network's grounds, and for the reason `ExportSubgraph` already gives: there
   is no server here, so a publication that round-tripped would be a lie about
   where the data lives. The surface says where it went.                      */

import { BRICKS, BRICK_BY_CODE, MEMBER_BY_HANDLE } from "./seed";
import { isClosed, unlocks } from "./blocks";
import { standingOf } from "./standing";
import { NOW, DAY } from "./taxonomy";
import type { Brick, DomainId } from "./types";

export const DEMAND_KEY = "pantara.network.demand.v1";

export interface Publication { code: string; by: string; at: number }

/** ⛔ EVERYBODY WHO COULD TAKE IT, NOT EVERYBODY YOU CAN REACH. Confirmed work
    in the field is the only test — a record, never a profile claim — and the
    holder of the stuck job is excluded, since a gap you could fill yourself is
    not a gap. */
export function whoCouldFill(domain: DomainId, exclude: string[]) {
  const per = new Map<string, number>();
  for (const b of BRICKS) {
    if (b.domain !== domain || !b.holder || exclude.includes(b.holder)) continue;
    if (b.state !== "verified" && b.state !== "settled") continue;
    per.set(b.holder, (per.get(b.holder) ?? 0) + 1);
  }
  return [...per.entries()]
    .filter(([h]) => MEMBER_BY_HANDLE[h] && !MEMBER_BY_HANDLE[h].removed)
    .map(([handle, verified]) => ({ handle, verified, standing: standingOf(handle).score }))
    .sort((a, z) => z.verified - a.verified);
}

/** The cost of the job sitting there: what is queued behind it and cannot start
    until it closes. This is the fact a wall row does not carry. */
export function queueBehind(code: string): Brick[] {
  return unlocks(code).filter((b) => !isClosed(b));
}

export interface Signal {
  brick: Brick;
  /** the member who said they are waiting — never the job's issuer */
  by: string;
  behind: Brick[];
  daysOpen: number;
  couldFill: number;
  at: number;
}

/** The published gaps in one field, for the market's own panel. */
export function signalsIn(domain: DomainId, pubs: Publication[]): Signal[] {
  const out: Signal[] = [];
  for (const p of pubs) {
    const b = BRICK_BY_CODE[p.code];
    if (!b || b.domain !== domain) continue;
    /* ⛔ A PUBLICATION EXPIRES WITH ITS OWN REASON. The moment somebody takes
       the job the gap is closed, and a signal that outlives the thing it was
       about is how a market fills up with stale demand. */
    if (b.state !== "open" || b.holder) continue;
    out.push({
      brick: b,
      by: p.by,
      behind: queueBehind(b.code),
      daysOpen: Math.max(0, Math.round((NOW - b.postedAt) / DAY)),
      couldFill: whoCouldFill(b.domain, [b.issuer, p.by]).length,
      at: p.at,
    });
  }
  return out.sort((a, z) => z.behind.length - a.behind.length || z.daysOpen - a.daysOpen);
}

/** ⛔ WHAT THE CONTROL SAYS BEFORE IT IS PRESSED — the same rule the Network's
    grounds follow. The count is the point, and the zero case is written out,
    because "publishing this would reach nobody" is the one answer a member
    needs before they put their name on their own schedule. */
export function publishSays(b: Brick, by: string): string {
  const n = whoCouldFill(b.domain, [b.issuer, by]).length;
  const behind = queueBehind(b.code).length;
  if (n === 0) return `Nobody on the market has confirmed work in this field. Saying so here would reach nobody.`;
  const who = n === 1 ? "the one person" : `the ${n} people`;
  return behind === 0
    ? `Tells ${who} who could take this that you are waiting on it. Your name goes on that.`
    : `Tells ${who} who could take this that you are waiting, and that ${behind === 1 ? "another job sits" : `${behind} more jobs sit`} behind it.`;
}

/* ── The browser's copy ──────────────────────────────────────────────────── */

export function readPublished(): Publication[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DEMAND_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((p: Publication) => p && typeof p.code === "string" && typeof p.by === "string") : [];
  } catch { return []; }
}

export function writePublished(ps: Publication[]) {
  try { window.localStorage.setItem(DEMAND_KEY, JSON.stringify(ps)); } catch { /* private window */ }
}
