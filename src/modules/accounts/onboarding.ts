// The few questions after joining (client call 2026-10-19, items 16 and 24). Each step writes where its answer already lives — the
// company's fields and trade, the social card, the location — so nothing here is a second copy. Kirill's own questions (2026-10-21)
// are the entries in STEPS. A step a person cannot answer (no company of their own to edit) is left out for them. The one required
// question comes first and the optional ones after it, so Skip is offered only once nothing important is left (Rohit 2026-10-24).

export const STEPS = [
  { id: "who", title: "You or a company", why: "So Pantara sets you up as yourself, or as the company you work for.", needsCompany: false, required: true },
  { id: "me", title: "Where you are based", why: "Your country, the law your contracts name, and the currency and timezone every figure uses.", needsCompany: false, required: false, branch: true },
  { id: "company", title: "Your company", why: "You'll be its owner. You can add colleagues later, each with their own login.", needsCompany: false, required: false, branch: true },
  { id: "find", title: "Find your company", why: "Ask whoever runs it to add you. Your own account stays yours.", needsCompany: false, required: false, branch: true },
  { id: "intent", title: "What brings you", why: "Say it in a sentence if you like, and tick all that apply. It shapes what we show you next.", needsCompany: false, required: false },
  // item 80.3: owners give their industry, workers their fields of work, investors the industries they back
  { id: "sectors", title: "Your industry or your fields of work", why: "Optional, but the more you tell us, the better the work, funding and people we put in front of you.", needsCompany: false, required: false },
  // item 80.4: the smallest job (workers), cheque size and stage (investors), monthly budget for outside work (owners)
  { id: "prefs", title: "What is worth it", why: "So we only count what is worth your time. You can change it any time in Settings.", needsCompany: false, required: false },
  // item 80.5: links; Pantara AI reads the public pages and drafts the work card, every line marked "Said by them"
  { id: "links", title: "Your links", why: "Pantara AI reads your public pages and drafts your work card. You keep what is right; nothing is copied from LinkedIn.", needsCompany: false, required: false },
  { id: "done", title: "What we have for you", why: "Counted from the Market as it stands now.", needsCompany: false, required: false },
] as const;
export type StepId = (typeof STEPS)[number]["id"];

export function stepsFor(canEditCompany: boolean) {
  return STEPS.filter((s) => !("branch" in s) && (!s.needsCompany || canEditCompany)); // a "who" answer's own step is reached from it, not listed
}

// Where each answer is read in this app, so the page can say so beside the question (pantara1 onboarding). Every entry is a real
// reader: the end step's count, the Market link it opens, Settings, the record. A step whose answer nothing else reads says less.
export const READS: Record<StepId, { what: string; to?: string }[]> = {
  intent: [{ what: "which questions come next", to: "/start?step=sectors" }, { what: "whether the last step counts jobs or funding" }, { what: "What you came for, in Settings", to: "/settings#preferences" }],
  who: [{ what: "the name on every job you post or take", to: "/market" }, { what: "your record and its page address", to: "/record" }],
  me: [{ what: "the currency and timezone of every figure", to: "/settings#display" }, { what: "your details, shown again at the end to correct" }],
  company: [{ what: "your company's record and its page address", to: "/record" }, { what: "who you can add as colleagues", to: "/settings#people" }],
  find: [{ what: "a request whoever runs the company answers; you are told either way" }],
  sectors: [{ what: "the jobs counted for you at the end", to: "/start?step=done" }, { what: "your company's industry and fields of work", to: "/settings#company" }, { what: "the Studio's templates shown to you first", to: "/studio" }],
  prefs: [{ what: "the smallest job counted for you at the end", to: "/start?step=done" }, { what: "What you came for, in Settings", to: "/settings#preferences" }],
  links: [{ what: "the draft of your work card, each line marked Said by them", to: "/settings#account" }, { what: "your name and photo, if you sign in with LinkedIn" }],
  done: [{ what: "the Market, opened on what you said", to: "/market" }, { what: "Home stops asking you to finish", to: "/" }],
};

type Wants = { intents: string[]; intent_note: string | null; sectors: string[]; subsectors: string[]; need_note: string | null; fund_stages: string[]; fund_industries: string[]; min_job_minor: bigint | null; accept_kinds: string[]; cheque_band: string | null;
  industries?: string[]; industry_other?: string | null; monthly_budget_minor?: bigint | null } | null;

/** The steps that already hold an answer: what was saved, never what was skipped. "who" is answered by a company or a request to join one;
 *  "links" by a link saved. */
export function answered(w: Wants, hasWho: boolean, hasLinks = false): Set<StepId> {
  const out = new Set<StepId>();
  if (w?.intents.length || w?.intent_note) out.add("intent");
  if (hasWho) out.add("who");
  if (w?.sectors.length || w?.subsectors.length || w?.industries?.length || w?.industry_other || w?.need_note || w?.fund_industries.length) out.add("sectors");
  // every answer of question 4 counts: the smallest job, what else is accepted, the cheque and the stage, the monthly budget
  if ((w && w.min_job_minor !== null) || w?.accept_kinds.length || w?.cheque_band || w?.fund_stages.length || (w?.monthly_budget_minor !== undefined && w?.monthly_budget_minor !== null)) out.add("prefs");
  if (hasLinks) out.add("links");
  return out;
}

/** /start with no step opens the first listed question still unanswered, so leaving and coming back lands where the answers stop. */
export function resumeAt(steps: readonly { id: StepId }[], done: Set<StepId>): StepId {
  return (steps.find((s) => s.id !== "done" && !done.has(s.id)) ?? steps[steps.length - 1]!).id;
}

/** Something important is still unanswered: the wizard has no Skip and no close until it is (Rohit 2026-10-24). */
export const important = (done: Set<StepId>) => !done.has("who");
