// The choices each onboarding question offers, in Kirill's words (2026-10-21) and the client checklist's (items 80-81). Industries and fields
// of work are data (0166): the pickers read them, nothing here lists them.

export const INTENT_EXAMPLES = [
  "We're opening a café in Leeds and need a fit-out and a website",
  "I build front ends for DeFi teams",
  "We need our contracts audited before launch",
  "I do bookkeeping and payroll for small firms",
  "We're raising a seed round and need a lawyer for the SAFE",
  "I back early companies raising in Capital markets",
  "Looking for a technical co-founder",
] as const;

// Five reasons and Something else (client checklist, item 80.2): "Start or grow a business" for owners; investors back raises in Capital
// markets by application, and their money never goes through Pantara; "I'm looking for people" leads on to Pantara Life, the social card.
export const INTENTS = [
  { id: "need", label: "I need work done", line: "Post jobs and find people who've delivered this kind of work." },
  { id: "grow", label: "Start or grow a business", line: "Plan it in the Studio, check how it looks to customers, and find the people to do the work." },
  { id: "do", label: "I do work for others", line: "Find jobs in your field and get paid for them." },
  { id: "fund", label: "I invest", line: "Back companies raising in Capital markets (by application)." },
  { id: "people", label: "I'm looking for people", line: "A co-founder, a mentor, a team: you meet them through Pantara Life, your social card." },
  { id: "other", label: "Something else", line: "Tell us in a few words." },
] as const;
export type Intent = (typeof INTENTS)[number]["id"];

/** Who the person is answering as, from what brings them (item 80.3 and 80.4): an owner (needs work done, or starts or grows a business),
 *  a worker, an investor; more than one can be true. Nothing ticked asks the worker's questions, as before. */
export function rolesOf(intents: readonly string[]): { owner: boolean; worker: boolean; investor: boolean } {
  const t = new Set(intents);
  const owner = t.has("need") || t.has("grow"), investor = t.has("fund");
  return { owner, investor, worker: t.has("do") || (!owner && !investor) };
}

/** The monthly budget for outside work an owner gives (item 80.4), in major units of their currency; 0 is "not sure yet". */
export const MONTHLY_BUDGET = [0, 500, 2000, 5000, 20000] as const;

export const FUND_STAGES = ["Pre-seed", "Seed", "Series A", "Series B", "Growth", "Pre-IPO"] as const;
export const ACCEPT_KINDS = [
  { id: "equity", label: "Equity" }, { id: "tokens", label: "Tokens" }, { id: "note", label: "Convertible note" }, { id: "revenue", label: "Revenue share" }, { id: "anything", label: "Anything" },
] as const;
/** The smallest job worth a person's time, in major units of their currency; 0 is "any". */
export const MIN_JOB = [0, 500, 2000, 10000, 50000] as const;
export const CHEQUE_BANDS = [
  { id: "lt50k", label: "Under £50k" }, { id: "50k-250k", label: "£50k–£250k" }, { id: "250k-1m", label: "£250k–£1m" }, { id: "1m-10m", label: "£1m–£10m" }, { id: "gt10m", label: "Over £10m" },
] as const;
