// The tags in the canvas's head (CanvasHead), worked out where the plan is read: a plain module, so the server's PlanCanvas can call it.
import type { PlanCard } from "@/core/agent/turns";

/** The plan's tags, from its rows: how many Pantara AI can do, how many are optional, and the field most of it is in. */
export type HeadTags = { ai: number; optional: number; field: { name: string; solid: string } | null; /** fields in all */ fields: number };

/** The tags of a plan's rows (client call 2026-11-26, 07:18: "just like you have a tag that says Pantara AI can do it, you can have a tag
 *  that says optional"): the rows Pantara AI can make (a preview beside a market job is not one, nor a capital row), the optional rows, and
 *  the field most of it is in, a tie kept in the plan's own order. */
export function tagsOf(bricks: PlanCard[]): HeadTags {
  const by = new Map<string, { name: string; solid: string; n: number }>();
  for (const b of bricks) { const f = by.get(b.fieldId) ?? { name: b.fieldName, solid: b.capital ? "var(--color-gold)" : b.hue.solid, n: 0 }; f.n++; by.set(b.fieldId, f); }
  const top = [...by.values()].sort((a, z) => z.n - a.n)[0] ?? null;
  return { ai: bricks.filter((b) => b.ai?.can && b.ai.mode !== "preview" && !b.capital).length, optional: bricks.filter((b) => b.optional).length, field: top && { name: top.name, solid: top.solid }, fields: by.size };
}
