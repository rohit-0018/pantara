// Each plan in one hue, from the palette's tokens. `lit` is the tint that reads as text on the dark room.
import type { Hue } from "@/ui/proto";

export type PlanHue = Hue & { lit: string };
const HUES: Record<string, PlanHue> = {
  standard: { solid: "var(--color-verified)", room: "var(--color-verified-room)", deep: "var(--color-verified-deep)", lit: "var(--color-verified-room)" },
  operator: { solid: "var(--color-d-cp)", room: "var(--color-d-cp-room)", deep: "var(--color-d-cp-deep)", lit: "var(--color-d-cp-room)" },
  house: { solid: "var(--color-d-fe)", room: "var(--color-d-fe-room)", deep: "var(--color-d-fe-deep)", lit: "var(--color-d-fe-room)" },
};
export const planHue = (code: string): PlanHue => HUES[code] ?? HUES.standard!;

/** The premium room: the gold of the prototype, read from the field tokens. */
export const PREMIUM_HUE: Hue = { solid: "var(--color-d-cp)", room: "var(--color-d-cp-room)", deep: "var(--color-d-cp-deep)" };
