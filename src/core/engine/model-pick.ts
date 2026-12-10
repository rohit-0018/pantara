// The model pick's cookie and credit weighing, free of env so the Studio's client code can share them (review 2026-11-17).
export const MODEL_COOKIE = "pantara_model";
/** How hard a chat model reasons, picked under its arrow in the model menu, as "model~effort"; unset, the model's own default (user 2026-12-09) */
export const EFFORT_COOKIE = "pantara_effort";
export const EFFORTS = ["max", "xhigh", "high", "medium", "low"] as const;
export type Effort = (typeof EFFORTS)[number];
export const EFFORT_SAID: Record<Effort, string> = { max: "Max", xhigh: "Extra high", high: "High", medium: "Medium", low: "Low" };
export const effortOf = (raw: unknown): Effort | undefined => EFFORTS.find((e) => e === raw);
/** The effort kept for this model, or none: an effort belongs to the one model it was picked for. */
export function effortFor(cookie: string | null | undefined, model: string | null | undefined): Effort | undefined {
  if (!cookie || !model) return undefined;
  let v: string; try { v = decodeURIComponent(cookie); } catch { return undefined; }
  const at = v.lastIndexOf("~");
  return at > 0 && v.slice(0, at) === model ? effortOf(v.slice(at + 1)) : undefined;
}

/** A price weighed by the picked model, rounded as metered() charges it: 10 × 1.1 is 11, and 0 stays 0. */
export const weighed = (price: number, times = 1): number => Math.ceil(Math.round(price * times * 1e6) / 1e6);

export type MenuChoice = { id: string; label: string; times: number; tag?: "Most efficient" | "Most cost effective" };
/** The picker's order (client call 2026-11-21, 01:06:07): the default (the list's first) on top as Most efficient, the rest cheapest first; the cheapest
 *  other one tagged only when it is strictly cheaper than the default. */
export function modelMenu<C extends { id: string; label: string; times: number }>(choices: C[]): (C & Pick<MenuChoice, "tag">)[] {
  const [top, ...rest] = choices;
  if (!top) return [];
  const [cheapest, ...others] = [...rest].sort((a, b) => a.times - b.times);
  if (!cheapest) return [{ ...top, tag: "Most efficient" }];
  return [{ ...top, tag: "Most efficient" }, cheapest.times < top.times ? { ...cheapest, tag: "Most cost effective" } : cheapest, ...others];
}

// client 2026-12-02: "for design bricks for high quality that should be the default… quality gates inside the chat box just like model selector"

export type PieceForm = "website" | "design" | "document" | "code" | "plan";
/** A piece's form from its kind (studio ai-work formOf) and the row's ai kind; a picture is the image model's, so none. */
export function pieceFormOf(kind: string, aiKind?: string | null): PieceForm | null {
  if (kind === "site") return "website";
  if (kind === "visual") return "design";
  if (kind !== "text") return null;
  return aiKind === "code" ? "code" : /plan|strateg|model|forecast|budget/i.test(aiKind ?? "") ? "plan" : "document";
}
/** Which models fit each form best, first one on the list wins; "default" is the list's own first. */
const FITS: Record<PieceForm, { prefer: (RegExp | "default")[]; why: string }> = {
  website: { prefer: [/opus/i, /fable/i, /sonnet/i], why: "Builds the most polished, faithful pages" },
  design: { prefer: [/opus/i, /fable/i, /sonnet/i], why: "Draws the cleanest logos and designs" },
  code: { prefer: [/sonnet/i, /opus/i, /fable/i, "default"], why: "Writes working code at a fair credit use" },
  document: { prefer: ["default"], why: "Writes documents well at the standard credit use" },
  plan: { prefer: ["default"], why: "Plans and models well at the standard credit use" },
};
/** The recommended model for a form, from the list only; none of its models listed, none. */
export function recommend<C extends { id: string; label: string; times: number }>(form: PieceForm, choices: C[]): { choice: C; why: string } | null {
  const fit = FITS[form];
  for (const p of fit.prefer) {
    const c = p === "default" ? choices[0] : choices.find((x) => p.test(x.id) || p.test(x.label));
    if (c) return { choice: c, why: fit.why };
  }
  return null;
}
export type PieceModelNote = { form: PieceForm; made: string; rec?: string; why?: string; /** credits the recommended costs over (+) or under (−) the picked */ gap?: number; picked?: string };
/** The card's line: what makes it, what is recommended and why, and the credit difference against the picked model. */
export function pieceModelLine(n: PieceModelNote): string {
  const gap = !n.gap ? "" : ` · ${Math.abs(n.gap)} credit${Math.abs(n.gap) === 1 ? "" : "s"} ${n.gap > 0 ? "more" : "fewer"} than ${n.picked}`;
  const rec = n.rec ? `Recommended: ${n.rec}. ${n.why}${gap}.` : "";
  return [rec, n.rec === n.made ? "Made with it." : `Made with ${n.made}.`].filter(Boolean).join(" ");
}
