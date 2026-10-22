// The few questions after joining (client call 2026-10-19, items 16 and 24). Each step writes where its answer already lives — the
// company's fields and trade, the social card, the location — so nothing here is a second copy. Kirill's own questions, when he sends
// them, are more entries in STEPS. A step a person cannot answer (no company of their own to edit) is left out for them.

export const STEPS = [
  { id: "work", title: "What you do", why: "So the right work and the right people find you. You can change it any time in Settings.", needsCompany: true },
  { id: "life", title: "Away from work", why: "This starts your social card. It stays private until you post it, and each item has its own who-sees-it.", needsCompany: false },
  { id: "place", title: "Where you are", why: "A city or a region is enough. It shows on your record unless you hide it.", needsCompany: false },
] as const;
export type StepId = (typeof STEPS)[number]["id"] | (typeof WHO_STEPS)[number]["id"];

export const WHO_STEPS = [
  { id: "who", title: "How you work", why: "Under your own name, with a company of your own, or with one already on Pantara.", needsCompany: false },
  { id: "me", title: "Your details", why: "Your jurisdiction and the law your contracts answer to.", needsCompany: false },
  { id: "company", title: "Your company", why: "Its registration, website and where it answers to the law.", needsCompany: false },
  { id: "find", title: "Join a company", why: "Find the company you work with on Pantara and ask to join it.", needsCompany: false },
] as const;

export function stepsFor(canEditCompany: boolean) {
  return STEPS.filter((s) => !s.needsCompany || canEditCompany);
}
