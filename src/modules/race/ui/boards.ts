// The four boards: what each counts, in one sentence, and the hue it is drawn in (legacy BOARDS; SURFACE_HUE.race is TK amber).
import { fmt } from "@/core/money";
import type { BoardId, RaceRow } from "../race-queries";

export type BoardMeta = { id: BoardId; name: string; quantity: string; /** the same said of one ("1 job confirmed", not "1 jobs confirmed") */ one?: string; gloss: string; hue: { solid: string; room: string; deep: string }; value: (r: RaceRow) => string; num: (r: RaceRow) => number };

export const BOARDS: BoardMeta[] = [
  { id: "height", name: "Height", quantity: "jobs confirmed", one: "job confirmed", gloss: "Confirmed deliveries and nothing else.", hue: { solid: "var(--color-d-tk)", room: "var(--color-d-tk-room)", deep: "var(--color-d-tk-deep)" }, value: (r) => `${r.height}`, num: (r) => r.height },
  { id: "breadth", name: "Breadth", quantity: "different fields", one: "field", gloss: "How many separate fields a company has confirmed work in.", hue: { solid: "var(--color-d-in)", room: "var(--color-d-in-room)", deep: "var(--color-d-in-deep)" }, value: (r) => `${r.breadth}`, num: (r) => r.breadth },
  { id: "flow", name: "Flow", quantity: "settled in GBP", gloss: "Money that actually released on confirmed work, in GBP. Other currencies are not added in.", hue: { solid: "var(--color-d-cp)", room: "var(--color-d-cp-room)", deep: "var(--color-d-cp-deep)" }, value: (r) => fmt(r.flow, "GBP"), num: (r) => Number(r.flow) },
  { id: "chain", name: "Chain", quantity: "projects worked in", one: "project worked in", gloss: "Projects a company carried a confirmed job inside.", hue: { solid: "var(--color-d-fe)", room: "var(--color-d-fe-room)", deep: "var(--color-d-fe-deep)" }, value: (r) => `${r.chain}`, num: (r) => r.chain },
];

export const FACE_TONE: Record<string, { ink: string; deep: string }> = {
  Cornerstone: { ink: "var(--color-iron)", deep: "var(--color-iron-deep)" },
  Keystone: { ink: "var(--color-verdigris)", deep: "var(--color-verdigris-deep)" },
  Pillar: { ink: "var(--color-gold)", deep: "var(--color-gold-deep)" },
};

export const ordinal = (n: number) => { const s = ["th", "st", "nd", "rd"]; const v = n % 100; return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`; };
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
