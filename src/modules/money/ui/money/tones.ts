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

/** The Vault Line's metals (drawn art only, never text): steel for the pipe and doors, gold for coins and lit lamps, wax for a dispute. */
export const VAULT = { night: "#14161b", steel0: "#2b2f36", steel1: "#4a505a", steelHi: "#c9ced6", bolt: "#d9dde3", gold0: "#ffe7a3", gold1: "#e0b843", gold2: "#9a7414", lampOff: "#3a3f48", wax: "#8c1a34", waxHi: "#c23a58" } as const;
