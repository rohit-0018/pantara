/* ─── ROUND 27 · K3 · A MEMBER'S DESTINATIONS AND THEIR PAYOUTS, READ ───────

   ⛔ **NOT AN OVERLAY.** *Neither table has a counterpart in the generated
   record — nothing in `seed.ts` has ever held a payout destination — so there
   is nothing to overlay ONTO.* **`lib/db/cuts.ts` settled this shape in round
   24 and `lib/db/endings.ts` followed it in `K2`.**

   ⚑ **IT NEVER RETURNS A FULL REFERENCE, because the product never stores
   one.** *`tail` is the last four characters and that is the whole of what
   this platform holds; the reference belongs to the partner that proved it.*  */
import { sql } from "./pg";
import { noteRead } from "./reached";

export interface Destination {
  id: string; kind: string; label: string; tail: string;
  provedAt: number | null; proof: string | null;
}
export interface Payout {
  id: string; gbp: number; state: string; why: string; at: number;
  /** the destination it named, or null for one that was refused before it had one */
  tail: string | null;
}

/** ⛔ THE LIVE DESTINATIONS, newest first. Retired ones are not offered. */
export async function destinationsOf(handle: string): Promise<Destination[]> {
  try {
    const rows = await sql<{ id: string; kind: string; label: string; tail: string; proved_at: string | null; proof: string | null }>(
      `select d.id::text as id, d.kind, d.label, d.tail, d.proved_at::text as proved_at, d.proof
         from payout_destinations d join members m on m.id = d.member_id
        where m.label = $1::text and d.retired_at is null
        order by d.added_at desc`, [handle]);
    noteRead("payout destinations", true);
    return rows.map((r) => ({
      id: r.id, kind: r.kind, label: r.label, tail: r.tail,
      provedAt: r.proved_at === null ? null : Number(r.proved_at), proof: r.proof,
    }));
  } catch (e) { noteRead("payout destinations", false, e); return []; }
}

/** ⛔ AND WHAT HAS BEEN ASKED FOR, INCLUDING EVERY REFUSAL. *A refused payout is
 *  the row a member most needs to be able to read — it is the one that explains
 *  why nothing arrived.* */
export async function payoutsOf(handle: string): Promise<Payout[]> {
  try {
    const rows = await sql<{ id: string; gbp: string; state: string; why: string; at: string; tail: string | null }>(
      `select p.id::text as id, p.gbp::text as gbp, p.state, p.why, p.at::text as at, d.tail
         from payouts p
         join members m on m.id = p.member_id
    left join payout_destinations d on d.id = p.destination
        where m.label = $1::text
        order by p.at desc limit 20`, [handle]);
    noteRead("payouts", true);
    return rows.map((r) => ({ id: r.id, gbp: Number(r.gbp), state: r.state, why: r.why, at: Number(r.at), tail: r.tail }));
  } catch (e) { noteRead("payouts", false, e); return []; }
}
