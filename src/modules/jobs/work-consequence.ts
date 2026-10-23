// "If you do nothing" on a My Work card (legacy/src/components/Authored.tsx Committed): the plain consequence of leaving a job alone and
// the dates behind it, from the rules the background job and the take-back act actually apply (jobs.ts, takeBackFrom, OVERDUE_GRACE_DAYS).
import { OVERDUE_GRACE_DAYS, takeBackFrom } from "./schema";

const DAY = 86400_000;

export type Consequence = {
  label: string;
  /** whole days to the deadline, negative once past; null when the card shows no count */
  days: number | null;
  says: string;
  rows: { k: string; v: Date | string }[];
};

type Row = { state: string; deadline: Date | string | null; handed_on_at: Date | string | null; mine: boolean; poster_name: string; holder_name: string | null };

const whole = (ms: number) => (ms >= 0 ? Math.floor(ms / DAY) : -Math.floor(-ms / DAY));

/** What happens if nobody moves, for the side this company is on; null for a job with nothing left to happen. */
export function consequence(r: Row, now: number): Consequence | null {
  const deadline = r.deadline ? new Date(r.deadline) : null;
  const days = deadline ? whole(deadline.getTime() - now) : null;
  const dated = (extra: { k: string; v: Date | string }[] = []) => deadline
    ? [{ k: "Deadline", v: deadline }, { k: "Today", v: new Date(now) }, { k: days! < 0 ? "Days past" : "Days remaining", v: String(Math.abs(days!)) }, ...extra]
    : [{ k: "Deadline", v: "none set" }, { k: "Today", v: new Date(now) }];
  const holder = r.holder_name ?? "the holder";

  if (r.state === "open") {
    if (!deadline) return { label: "If you do nothing", days: null, says: "Nobody has taken it. With no deadline it stays on the market until you withdraw it.", rows: dated() };
    return { label: "If you do nothing", days, says: `Nobody has taken it yet. If nobody does by the deadline, it expires and comes off the market; you can post it again.`, rows: dated([{ k: "Comes off the market", v: deadline }]) };
  }

  if (r.state === "accepted") {
    if (!deadline) return {
      label: "If you do nothing", days: null, rows: dated(),
      says: r.mine ? "No deadline, so it never goes overdue. It stays yours until you declare it done or hand it back." : `No deadline, so it never goes overdue. If it stalls, ask ${holder} in the job room to hand it back.`,
    };
    const from = takeBackFrom(deadline, r.handed_on_at)!;
    const can = now >= from.getTime();
    const rows = dated([{ k: "Grace after the deadline", v: `${OVERDUE_GRACE_DAYS} days` }, { k: "Can be taken back from", v: from }]);
    if (r.mine) return {
      label: "If you do nothing", days, rows,
      says: can ? `${r.poster_name} can take it back now, and that counts as not delivered on your record.`
        : days! < 0 ? `It is overdue and ${r.poster_name} has been told. If it is still not delivered when the grace ends, they can take it back, and that counts as not delivered on your record.`
        : `Nothing happens on its own before the deadline. After it, ${r.poster_name} is told; once the grace ends they can take it back, and that counts as not delivered on your record.`,
    };
    return {
      label: "If you do nothing", days, rows,
      says: can ? `You can take it back now. Any held money goes back to you, and it counts as not delivered on ${holder}'s record.`
        : `If ${holder} has not delivered by the deadline, you are both told. Once the grace ends you can take it back; any held money goes back to you.`,
    };
  }

  if (r.state === "delivered") return {
    label: "If you do nothing", days: null, rows: dated(),
    says: "Nothing happens on its own. It closes only when both of you have confirmed it, and neither of you can confirm for the other.",
  };

  if (r.state === "disputed") return {
    label: "What is frozen", days: null, rows: dated(),
    says: "Nothing moves until an operator decides. Any held money stays held for both of you.",
  };
  return null;
}
