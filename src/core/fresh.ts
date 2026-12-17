// How long a check's result is good for (Checklist Part 5 item 65: "Check results are reused rather than run again"). A scheduled re-check
// that finds a result younger than its window reads that one and runs nothing; the watch reads the newest result and says its date, and a
// result past its stale age is said to be old rather than read as today's. One table, so every reader agrees. Pure.
const H = 3_600_000, D = 24 * H;

export const FRESH = {
  /** a website check: the weekly re-check is skipped when one ran this long ago or less */
  website: { reuse: 3 * D, stale: 14 * D },
  /** the AI answers: the weekly run is skipped when one finished this recently, so no credits are spent twice in a week */
  aiAnswers: { reuse: 3 * D, stale: 14 * D },
  /** the Google listing read by a business check */
  google: { reuse: 7 * D, stale: 30 * D },
} as const;
export type CheckKind = keyof typeof FRESH;

/** A result this old may stand in for a new run. */
export const reusable = (kind: CheckKind, at: Date | null | undefined, now = new Date()): boolean => !!at && now.getTime() - at.getTime() <= FRESH[kind].reuse;
/** A result this old is said to be old. */
export const stale = (kind: CheckKind, at: Date | null | undefined, now = new Date()): boolean => !at || now.getTime() - at.getTime() > FRESH[kind].stale;
/** The earliest time a result may have finished to be reused now. */
export const reuseSince = (kind: CheckKind, now = new Date()): Date => new Date(now.getTime() - FRESH[kind].reuse);
