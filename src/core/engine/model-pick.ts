// The model pick's cookie and credit weighing, free of env so the Studio's client code can share them (review 2026-11-17).
export const MODEL_COOKIE = "pantara_model";

/** A price weighed by the picked model, rounded as metered() charges it: 10 × 1.1 is 11, and 0 stays 0. */
export const weighed = (price: number, times = 1): number => Math.ceil(Math.round(price * times * 1e6) / 1e6);

export type MenuChoice = { id: string; label: string; times: number; tag?: "Most efficient" | "Most cost effective" };
/** The picker's order (client call 2026-11-21, 01:06:07): the default (the list's first) on top as Most efficient, the rest cheapest first; the cheapest
 *  other one tagged only when it is strictly cheaper than the default. */
export function modelMenu(choices: { id: string; label: string; times: number }[]): MenuChoice[] {
  const [top, ...rest] = choices;
  if (!top) return [];
  const [cheapest, ...others] = [...rest].sort((a, b) => a.times - b.times);
  if (!cheapest) return [{ ...top, tag: "Most efficient" }];
  return [{ ...top, tag: "Most efficient" }, cheapest.times < top.times ? { ...cheapest, tag: "Most cost effective" } : cheapest, ...others];
}
