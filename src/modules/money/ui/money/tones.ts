// The money surface's hues: the room is the prototype's money ground (SURFACE_HUE.money), each figure wears the state it stands for.
import type { Hue } from "@/ui/proto";

export const MONEY_HUE: Hue = { solid: "var(--color-d-cp)", room: "var(--color-d-cp-room)", deep: "var(--color-d-cp-deep)" };

/** solid marks the bar or rule; deep writes the figure (a solid is never text). */
export const TONE = {
  toFund: { solid: "var(--color-disputed)", deep: "var(--color-disputed-deep)", room: "var(--color-disputed-room)" },
  paidIn: { solid: "var(--color-held)", deep: "var(--color-held-deep)", room: "var(--color-held-room)" },
  heldForYou: { solid: "var(--color-delivered)", deep: "var(--color-delivered-deep)", room: "var(--color-delivered-room)" },
  received: { solid: "var(--color-verified)", deep: "var(--color-verified-deep)", room: "var(--color-verified-room)" },
  paidOut: { solid: "var(--color-mute)", deep: "var(--color-mute-deep)", room: "var(--color-mute-room)" },
  refund: { solid: "var(--color-open)", deep: "var(--color-open-deep)", room: "var(--color-open-room)" },
  available: { solid: "var(--color-d-cp)", deep: "var(--color-d-cp-deep)", room: "var(--color-d-cp-room)" },
} as const;

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The overview's shared type (2026-12-07): a section's heading with its count beside it, and a small chip said in words. */
export const H2 = "font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-none";
export const COUNT = "text-ink-3 tabular-nums";
export const CHIP = "inline-flex items-center h-6 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap";
/** A company's letters for its square, when it has no picture: the first letters of its first two words. */
export const initials = (name: string) => name.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).slice(0, 2).map((w) => w.match(/[a-z0-9]/i)![0]!.toUpperCase()).join("") || "?";
/** A read-only list in a ringed card: rows parted by hairlines. */
/** Whose move a job's money waits on, said as a chip: yours, someone else's, a dispute's, or nobody's (done). */
export type ReasonTone = "you" | "wait" | "late" | "done";
export type Reason = { say: string; tone: ReasonTone };
/** A reason chip's colours: the brand for your move, the dispute red, the confirm green, quiet for a wait. */
export const REASON_CHIP: Record<ReasonTone, string> = {
  you: "bg-brand-soft text-brand-ink",
  wait: "bg-sunk text-ink-2",
  late: "bg-disputed-room text-disputed-deep",
  done: "bg-verified-room text-verified-deep",
};
export const ROWS = "rounded-[18px] bg-surface shadow-[inset_0_0_0_1px_var(--color-line)] overflow-hidden grid";
export const ROW_LI = "min-w-0 border-b border-line last:border-0";
export const ROW = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 md:px-5 py-3.5 min-w-0 transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none";

/** The Vault Line's metals (drawn art only, never text): steel for the pipe and doors, gold for coins and lit lamps, wax for a dispute. */
export const VAULT = { night: "#14161b", steel0: "#2b2f36", steel1: "#4a505a", steelHi: "#c9ced6", bolt: "#d9dde3", gold0: "#ffe7a3", gold1: "#e0b843", gold2: "#9a7414", lampOff: "#3a3f48", wax: "#8c1a34", waxHi: "#c23a58" } as const;
