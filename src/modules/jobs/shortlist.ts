// Pantara AI's shortlist (Checklist 59.2, design/53): of the companies that asked to take a job, the ones it would pick first, from their
// records and how they are linked to the owner (item 81), each with why. Pure, so the order and the words are tested without a database.
export type Asker = {
  companyId: string; offerId: string; name: string; askedAt: Date;
  /** the score as the owner may see it; null when hidden from them */ score: number | null;
  confirmed: number; inField: number; onTime: number; late: number;
  /** jobs between them and the owner, confirmed */ withOwner: number; vouchedByOwner: boolean; /** companies the owner worked with that vouch for them */ vouchedByPartners: number;
  sameSociety: boolean; invited: boolean; /** their price when it differs from the posted one */ price: bigint | null;
  /** how the owner knows them through Synergy (design/59): added them, and the strongest link between them with its first reason */
  known?: { added: boolean; metAt: string | null; strength: number; says: string | null } | null;
};
export type Pick = { companyId: string; offerId: string; rank: number; points: number; reasons: string[] };

const n = (k: number, one: string, many = `${one}s`) => `${k} ${k === 1 ? one : many}`;

/** Points and reasons for one asker; the reasons strongest first. */
export function weigh(a: Asker, job: { price: bigint; fieldName: string | null }): { points: number; reasons: string[] } {
  const r: { p: number; says: string }[] = [];
  if (a.withOwner) r.push({ p: Math.min(a.withOwner, 3) * 15, says: `Worked with you before: ${n(a.withOwner, "job")} confirmed` });
  if (a.vouchedByOwner) r.push({ p: 20, says: "You vouched for them" });
  if (a.vouchedByPartners) r.push({ p: Math.min(a.vouchedByPartners, 3) * 8, says: `Vouched for by ${n(a.vouchedByPartners, "company", "companies")} you've worked with` });
  if (a.invited) r.push({ p: 10, says: "You invited them" });
  if (a.known?.added) r.push({ p: 8, says: a.known.metAt ? `You added them; you met at ${a.known.metAt}` : "You added them" });
  if (a.known && a.known.strength >= 40 && a.known.says) r.push({ p: Math.round(a.known.strength / 10), says: a.known.says });
  if (a.inField) r.push({ p: Math.min(a.inField, 8) * 4, says: `${n(a.inField, "job")} confirmed in ${job.fieldName ?? "this field"}` });
  const timed = a.onTime + a.late;
  if (timed) r.push({ p: Math.round((a.onTime / timed) * 12) - a.late * 2, says: `Delivered ${a.onTime} of ${timed} on time` });
  if (a.score !== null && a.confirmed > 0) r.push({ p: Math.round(a.score / 4), says: `Score ${a.score}` });
  if (a.sameSociety) r.push({ p: 6, says: "In a society with you" });
  if (a.price !== null && a.price > job.price) r.push({ p: -10, says: "Asks more than your price" });
  if (a.price !== null && a.price < job.price) r.push({ p: 3, says: "Asks less than your price" });
  if (!a.confirmed && !a.withOwner && !a.vouchedByOwner && !a.vouchedByPartners && !a.known?.added) r.push({ p: 0, says: "New on Pantara: no confirmed work yet to go on" });
  const points = r.reduce((t, x) => t + x.p, 0);
  return { points, reasons: [...r].sort((x, y) => y.p - x.p).map((x) => x.says).slice(0, 4) };
}

/** Everyone who asked, best first: points, then the earlier ask. */
export function shortlist(askers: Asker[], job: { price: bigint; fieldName: string | null }): Pick[] {
  return askers.map((a) => ({ a, w: weigh(a, job) }))
    .sort((x, y) => y.w.points - x.w.points || x.a.askedAt.getTime() - y.a.askedAt.getTime())
    .map(({ a, w }, i) => ({ companyId: a.companyId, offerId: a.offerId, rank: i + 1, points: w.points, reasons: w.reasons }));
}

/** Pantara AI's pick in one sentence: "Halide Audits: worked with you before: 2 jobs confirmed; 4 jobs confirmed in Design." */
export const pickWords = (name: string, reasons: string[]) => `${name}: ${reasons.slice(0, 2).map((x, i) => (i ? x.charAt(0).toLowerCase() + x.slice(1) : x)).join("; ")}.`;
