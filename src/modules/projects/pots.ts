// Budget pots (Checklist items 9, 11-15, 45): a spending limit, in money, for people's work and ads on one project. Pantara holds no money
// in a pot; money is held per job once someone is hired. A pot counts the full price the buyer pays, the job's price plus Pantara's fee,
// from the moment the job is posted (item 11). Pure, so the sums are tested without a database; potsOf (pot-queries) feeds it.
import { takeRate } from "@/core/money";

export type PotJob = {
  price: bigint; currency: string; state: string; postedAt: Date | null;
  /** the job's money once someone is hired: its amount is price + fee as the rail holds it, with what was paid in on top */
  hold: { state: string; amount: bigint } | null;
};
export type PotLike = { sizeMinor: bigint; currency: string; period: "month" | "once"; carryOver: boolean; createdAt: Date };
export type PotFigures = {
  /** what the owner set, and what carried over from earlier months when carry-over is on */ size: bigint; carried: bigint;
  /** posted, nobody's money held yet */ committed: bigint; /** held for a hired job */ held: bigint; /** paid out */ spent: bigint;
  used: bigint; left: bigint; /** used out of size + carried, 0 to 1 and over */ share: number; warn: boolean; over: boolean;
  /** jobs in another currency than the pot's, not counted */ otherCurrency: number;
};

/** Ended without money moving: withdrawn, expired, handed back, cancelled before anything was paid in. */
const ENDED = new Set(["withdrawn", "expired", "handed_back", "cancelled", "draft"]);
export const WARN_AT = 0.8;

/** The period a pot counts now: the calendar month (UTC) for a monthly pot, its whole life for a one-off. */
export const periodOf = (pot: Pick<PotLike, "period">, now = new Date()) => (pot.period === "month" ? now.toISOString().slice(0, 7) : "once");
const monthStart = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
const monthsBetween = (a: Date, b: Date) => (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());

/** What one job takes from a pot, and in which column: the rail's own amount once money is held, else the price plus the fee it will carry. */
export function jobUse(j: PotJob): { col: "committed" | "held" | "spent"; amount: bigint } | null {
  if (j.hold?.state === "released" || j.hold?.state === "split") return { col: "spent", amount: j.hold.amount }; // a split: what left the buyer, net of what came back (QA 18 Dec E-MON2)
  if (j.hold && (j.hold.state === "held" || j.hold.state === "frozen")) return { col: "held", amount: j.hold.amount };
  if (j.hold?.state === "refunded") return null; // the money went back to the buyer
  if (!j.postedAt || ENDED.has(j.state)) return null;
  return { col: "committed", amount: j.price + takeRate(j.price) }; // the fee is charged at posting, so it counts straight away (item 11)
}

export function potFigures(pot: PotLike, jobs: PotJob[], now = new Date()): PotFigures {
  const sums = { committed: 0n, held: 0n, spent: 0n };
  let before = 0n, otherCurrency = 0;
  const start = monthStart(now);
  for (const j of jobs) {
    if (j.currency !== pot.currency) { otherCurrency++; continue; }
    const u = jobUse(j);
    if (!u) continue;
    // a monthly pot counts the jobs posted this month; earlier months only feed what carried over
    if (pot.period === "month" && j.postedAt && j.postedAt < start) { if (j.postedAt >= monthStart(pot.createdAt)) before += u.amount; continue; }
    sums[u.col] += u.amount;
  }
  const months = pot.period === "month" ? Math.max(0, monthsBetween(pot.createdAt, now)) : 0;
  const carried = pot.carryOver && months > 0 ? (() => { const c = pot.sizeMinor * BigInt(months) - before; return c > 0n ? c : 0n; })() : 0n;
  const used = sums.committed + sums.held + sums.spent, room = pot.sizeMinor + carried;
  const share = room > 0n ? Number((used * 10000n) / room) / 10000 : used > 0n ? 1 : 0;
  return { size: pot.sizeMinor, carried, ...sums, used, left: room - used, share, warn: share >= WARN_AT, over: used > room, otherCurrency };
}

/** May this job still be started from the pot without asking (items 10 and 45.3): under the pot's per-item limit and inside what is left. */
export function fitsPot(pot: PotLike & { askAboveMinor: bigint }, figures: Pick<PotFigures, "left">, priceMinor: bigint): { ok: true } | { ok: false; why: string } {
  const total = priceMinor + takeRate(priceMinor);
  if (total > pot.askAboveMinor) return { ok: false, why: pot.askAboveMinor === 0n ? "Pantara asks before every spend until you set a limit." : "It is above what Pantara AI may spend per item without asking." };
  if (total > figures.left) return { ok: false, why: "It does not fit in what is left in the pot." };
  return { ok: true };
}
