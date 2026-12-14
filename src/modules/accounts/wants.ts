// The choices each onboarding question offers, in Kirill's words (2026-10-21); sectors are our fields until his list arrives.

export const INTENT_EXAMPLES = [
  "We need our contracts audited before launch",
  "I build front ends for DeFi teams",
  "We're raising a seed round and need a lawyer for the SAFE",
  "We need a token model before our TGE",
  "I run validator nodes and want steady work",
  "I back early protocol teams with capital",
  "Looking for a technical co-founder",
] as const;

export const INTENTS = [
  { id: "need", label: "I need work done", line: "Post jobs and find people who've delivered this kind of work." },
  { id: "do", label: "I do work for others", line: "Find jobs in your field and get paid for them." },
  // investors back raises in the Capital tab, by application; their money never goes through Pantara (client checklist 2026-12-14)
  { id: "fund", label: "I invest", line: "Back companies raising in Capital markets (by application)." },
  { id: "people", label: "I'm looking for people", line: "A co-founder, a mentor, a team." },
  { id: "other", label: "Something else", line: "Tell us in a few words." },
] as const;
export type Intent = (typeof INTENTS)[number]["id"];

export const SUBSECTORS: Record<string, readonly string[]> = {
  PR: ["Smart contracts", "Blockchain clients", "Bridges", "Indexers", "Automation"],
  SC: ["Code audits", "Formal verification", "Fuzzing", "Incident response"],
  FE: ["Web apps", "Wallets", "Design systems", "Performance", "Accessibility"],
  TK: ["Supply and vesting", "Incentives", "Simulation", "Token launches"],
  IN: ["Node operation", "Sequencers and relays", "Monitoring", "Releases"],
  LE: ["Fundraising and SAFEs", "Token law", "Contracts", "Disputes"],
  RS: ["Market research", "On-chain data", "Datasets", "Measurement"],
  DS: ["Brand", "Interface", "Documentation"],
  GR: ["Marketing", "Community", "Partnerships"],
  CM: ["Licences", "Registrations", "Regulatory filings"],
  CP: ["Commodities", "M&A", "Secondaries", "Private equity", "Public markets", "Venture"],
  IT: ["Investors", "Partners", "Hires"],
};
export const SUBSECTOR_IDS = new Set(Object.entries(SUBSECTORS).flatMap(([f, l]) => l.map((s) => `${f}:${s}`)));

export const FUND_STAGES = ["Pre-seed", "Seed", "Series A", "Series B", "Growth", "Pre-IPO"] as const;
export const ACCEPT_KINDS = [
  { id: "equity", label: "Equity" }, { id: "tokens", label: "Tokens" }, { id: "note", label: "Convertible note" }, { id: "revenue", label: "Revenue share" }, { id: "anything", label: "Anything" },
] as const;
/** The smallest job worth a person's time, in major units of their currency; 0 is "any". */
export const MIN_JOB = [0, 500, 2000, 10000, 50000] as const;
export const CHEQUE_BANDS = [
  { id: "lt50k", label: "Under £50k" }, { id: "50k-250k", label: "£50k–£250k" }, { id: "250k-1m", label: "£250k–£1m" }, { id: "1m-10m", label: "£1m–£10m" }, { id: "gt10m", label: "Over £10m" },
] as const;
