// The few questions after joining (client call 2026-10-19, items 16 and 24). Each step writes where its answer already lives — the
// company's fields and trade, the social card, the location — so nothing here is a second copy. Kirill's own questions (2026-10-21)
// are the entries in STEPS. A step a person cannot answer (no company of their own to edit) is left out for them.

export const STEPS = [
  { id: "intent", title: "What brings you", why: "Say it in a sentence if you like, and tick all that apply. It shapes what we show you next.", needsCompany: false, required: false },
  { id: "who", title: "You or a company", why: "So Pantara sets you up as yourself, or as the company you work for.", needsCompany: false, required: true },
  { id: "me", title: "Where you are based", why: "Your country, the law your contracts name, and the currency and timezone every figure uses.", needsCompany: false, required: false, branch: true },
  { id: "company", title: "Your company", why: "You'll be its owner. You can add colleagues later, each with their own login.", needsCompany: false, required: false, branch: true },
  { id: "find", title: "Find your company", why: "Ask whoever runs it to add you. Your own account stays yours.", needsCompany: false, required: false, branch: true },
  { id: "sectors", title: "Your sectors", why: "Optional, but the more you tell us, the better the work, funding and people we put in front of you.", needsCompany: false, required: false },
  { id: "prefs", title: "What is worth it", why: "So we only count what is worth your time. You can change it any time in Settings.", needsCompany: false, required: false },
  { id: "done", title: "What we have for you", why: "Counted from the Market as it stands now.", needsCompany: false, required: false },
] as const;
export type StepId = (typeof STEPS)[number]["id"];

export function stepsFor(canEditCompany: boolean) {
  return STEPS.filter((s) => !("branch" in s) && (!s.needsCompany || canEditCompany)); // a "who" answer's own step is reached from it, not listed
}
