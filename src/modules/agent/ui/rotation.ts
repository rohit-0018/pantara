// The empty Studio's suggestions turn on their own (Kirill 2026-11-22): fixed slots, one changing at a time to a pool entry no slot shows.
// A link (Carry on) never turns and never arrives; the last slot turns first and the first last, so the picks the pool leads with (what waits
// on the company, its own trades) stay longest. Pure.
export type Rotation = { /** pool index in each slot */ slots: number[]; /** swaps so far */ tick: number; /** where the next search of the pool starts */ next: number };

export const startRotation = (pool: number, shown: number): Rotation => ({ slots: Array.from({ length: Math.min(pool, shown) }, (_, i) => i), tick: 0, next: Math.min(pool, shown) });

/** The slots that turn, in turn order: every slot not holding a link, from the last back to the first. */
export function turnOrder(slots: number[], isLink: (n: number) => boolean): number[] {
  const t = slots.map((n, i) => (isLink(n) ? -1 : i)).filter((i) => i >= 0);
  return t.reverse();
}

/** One swap, or null when nothing turns or the pool holds nothing the slots do not already show. */
export function swapOnce(r: Rotation, pool: number, isLink: (n: number) => boolean): (Rotation & { slot: number }) | null {
  const order = turnOrder(r.slots, isLink);
  const fresh = Array.from({ length: pool }, (_, n) => n).filter((n) => !isLink(n) && !r.slots.includes(n)).length;
  if (!order.length || !fresh) return null;
  const slot = order[r.tick % order.length]!;
  let j = r.next;
  while (r.slots.includes(j % pool) || isLink(j % pool)) j++; // ends: at least one fresh entry exists
  return { slots: r.slots.map((n, i) => (i === slot ? j % pool : n)), tick: r.tick + 1, next: j + 1, slot };
}
