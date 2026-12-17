// A repeating plan's new jobs, posted on their own (Checklist Part 5 item 58.2): which rows of the new period can go, and whether they fit
// the limits together. Pure; studio/jobs.ts (studio.repeatPost) reads the plan and its pot and posts, or holds them for the owner.
import { takeRate, fmt } from "@/core/money";

export type RepeatRow = { seq: number; title: string; price?: string | null; currency?: string; by?: string | null; postedJobId?: string | null; yours?: unknown; capital?: unknown; fieldId?: string };
export type PotView = { name: string; currency: string; askAbove: bigint; left: bigint };

/** The rows of the new period that are the Market's to post: not posted, not Pantara AI's to make, not the owner's own. */
export const postable = (rows: RepeatRow[], seqs: number[]): RepeatRow[] =>
  rows.filter((r) => seqs.includes(r.seq) && !r.postedJobId && r.by !== "ai" && r.by !== "you" && !r.yours);

/** Why these rows may not be posted on their own now, or null when every limit holds: each priced, each under the pot's per-item limit,
 *  all of them together inside what is left of the pot, in its currency. Pantara's fee counts with each price (Checklist 11). */
export function repeatHeldWhy(rows: RepeatRow[], pot: PotView | null): string | null {
  if (!rows.length) return null;
  if (!pot) return "No pot covers this plan. Add one, and Pantara can post its repeats within it.";
  const unpriced = rows.filter((r) => !r.price || !/^\d+$/.test(String(r.price)));
  if (unpriced.length) return `${unpriced.length === 1 ? `"${unpriced[0]!.title}" has` : `${unpriced.length} jobs have`} no price yet.`;
  const other = rows.find((r) => (r.currency ?? pot.currency) !== pot.currency);
  if (other) return `The pot ${pot.name} is in ${pot.currency}; "${other.title}" is priced in ${other.currency}.`;
  let total = 0n;
  for (const r of rows) {
    const p = BigInt(String(r.price)), withFee = p + takeRate(p);
    if (withFee > pot.askAbove) return pot.askAbove === 0n ? "Pantara asks before every spend until you set a limit on the pot." : `"${r.title}" costs ${fmt(withFee, pot.currency)}, above what Pantara may spend per item without asking.`;
    total += withFee;
  }
  if (total > pot.left) return `Together they cost ${fmt(total, pot.currency)}, more than the ${fmt(pot.left < 0n ? 0n : pot.left, pot.currency)} left in ${pot.name}.`;
  return null;
}
