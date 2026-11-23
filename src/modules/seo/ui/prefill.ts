// "Check again" on a card or a report fills the guided check with that scan's site and markets: one window event, so the cards and
// the check stay apart (two client islands on one page).
export const PREFILL_EVENT = "seo:prefill";
export type Prefill = { site: string; markets: string[] };
export function prefillCheck(p: Prefill) {
  window.dispatchEvent(new CustomEvent<Prefill>(PREFILL_EVENT, { detail: p }));
}
