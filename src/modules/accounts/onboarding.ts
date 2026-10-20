// The few questions after joining (client call 2026-10-19, items 16 and 24). Each step writes where its answer already lives — the
// company's fields and trade, the social card, the location — so nothing here is a second copy. Kirill's own questions, when he sends
// them, are more entries in STEPS. A step a person cannot answer (no company of their own to edit) is left out for them.

export const STEPS = [
  { id: "work", title: "What you do", why: "So the right work and the right people find you. You can change it any time in Settings.", needsCompany: true },
  { id: "life", title: "Away from work", why: "This starts your social card. It stays private until you post it, and each item has its own who-sees-it.", needsCompany: false },
  { id: "place", title: "Where you are", why: "A city or a region is enough. It shows on your record unless you hide it.", needsCompany: false },
] as const;
export type StepId = (typeof STEPS)[number]["id"];

export function stepsFor(canEditCompany: boolean) {
  return STEPS.filter((s) => !s.needsCompany || canEditCompany);
}
