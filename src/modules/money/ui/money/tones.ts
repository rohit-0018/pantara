// The money surface's hues: the room is the prototype's money ground (SURFACE_HUE.money), each figure wears the state it stands for.
import type { Hue } from "@/ui/proto";

export const MONEY_HUE: Hue = { solid: "var(--color-d-cp)", room: "var(--color-d-cp-room)", deep: "var(--color-d-cp-deep)" };

/** solid marks the bar or rule; deep writes the figure (a solid is never text). */
export const TONE = {
  toFund: { solid: "var(--color-disputed)", deep: "var(--color-disputed-deep)" },
  paidIn: { solid: "var(--color-held)", deep: "var(--color-held-deep)" },
  heldForYou: { solid: "var(--color-delivered)", deep: "var(--color-delivered-deep)" },
  received: { solid: "var(--color-verified)", deep: "var(--color-verified-deep)" },
  paidOut: { solid: "var(--color-mute)", deep: "var(--color-mute-deep)" },
  refund: { solid: "var(--color-open)", deep: "var(--color-open-deep)" },
  available: { solid: "var(--color-d-cp)", deep: "var(--color-d-cp-deep)" },
} as const;

export const WHERE_LABEL = {
  toFund: { label: "To fund now", why: "Accepted, waiting on your money" },
  paidIn: { label: "Paid in, waiting", why: "You paid it in; it releases when you both confirm" },
  heldForYou: { label: "Held for you", why: "Paid in by the other side; yours when you both confirm" },
  received: { label: "Received", why: "Released to you, after the fee" },
  paidOut: { label: "Paid out", why: "Released from you to the holder" },
} as const;

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
