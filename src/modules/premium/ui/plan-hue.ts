// Each plan in one hue. House and Operator read their schemes from globals (--house-*, --op-*: Kirill 2026-11-27, "two clear colour
// schemes, one for House and one for Operator"); Free keeps the confirm green. `solid` fills a mark, `room` grounds a panel, `deep` writes
// on the page or the room, `on` writes on the solid, `lit` is the tint that reads as text on the dark room (Free's a literal light mix: its room turns dark at night).
import type { Hue } from "@/ui/proto";

export type PlanHue = Hue & { lit: string; on: string; line: string };
const HUES: Record<string, PlanHue> = {
  standard: { solid: "var(--color-verified)", room: "var(--color-verified-room)", deep: "var(--color-verified-deep)", lit: "color-mix(in srgb, var(--color-verified) 50%, white)", on: "#1b1420", line: "color-mix(in srgb, var(--color-verified) 40%, transparent)" },
  operator: { solid: "var(--op-accent)", room: "var(--op-room)", deep: "var(--op-ink)", lit: "var(--op-accent)", on: "var(--op-on)", line: "var(--op-line)" },
  house: { solid: "var(--house-accent)", room: "var(--house-room)", deep: "var(--house-ink)", lit: "var(--house-accent)", on: "var(--house-on)", line: "var(--house-line)" },
};
export const planHue = (code: string): PlanHue => HUES[code] ?? HUES.standard!;
