// Entry to the Capital tab (Pantara-Capital-Tab.pdf "Who can enter"; client call 2026-11-24, 57:16: "when you raise you pass through a
// different system. If you're an investor on Pantara, then you need to do an accredited investor check"). Two checks, kept apart:
//  - the raiser check: a verified company, the founder's identity, the basic documents, nobody barred, based where Pantara can list it;
//  - the investor check: identity, plus a proof by region (US accredited, UK statement renewed every 12 months, EU by its country's rules).
// Pure rules: the acts and gates read them; nothing here touches the database.

export const REGIONS = ["US", "UK", "EU"] as const;
export type Region = (typeof REGIONS)[number];

export const INVESTOR_BASES = ["us_verified", "us_min_investment", "uk_hnw", "uk_sophisticated", "eu_national"] as const;
export type InvestorBasis = (typeof INVESTOR_BASES)[number];

/** Which proofs count in each region. */
export const BASES_OF: Record<Region, readonly InvestorBasis[]> = {
  US: ["us_verified", "us_min_investment"],
  UK: ["uk_hnw", "uk_sophisticated"],
  EU: ["eu_national"],
};

/** The proof as a member reads it. */
export const BASIS_LABEL: Record<InvestorBasis | "raiser", string> = {
  us_verified: "US accredited investor, verified by a third party",
  us_min_investment: "US accredited investor, by a high minimum investment and a written statement",
  uk_hnw: "UK high-net-worth statement (income of £100,000 or assets of £250,000)",
  uk_sophisticated: "UK sophisticated-investor statement",
  eu_national: "EU investor, under their own country's rules",
  raiser: "Accepted raiser",
};

/** The EU's member states (ISO 3166-1 alpha-2; Greece is GR). */
export const EU_COUNTRIES = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE"] as const;

/** Where a raiser may be based for Pantara to list it: the three regions the document sets rules for. */
export const LISTABLE_COUNTRIES: readonly string[] = ["GB", "US", ...EU_COUNTRIES];

export const regionOf = (country: string): Region | null =>
  country === "GB" ? "UK" : country === "US" ? "US" : (EU_COUNTRIES as readonly string[]).includes(country) ? "EU" : null;

/** The US route without a verifier: a minimum investment this high, in dollars, plus a written statement, counts as the proof. */
export const US_MIN_INVESTMENT_MINOR = { person: 200_000_00n, company: 1_000_000_00n } as const;

/** A UK statement lasts 12 months from the day it was signed; the investor renews it to keep seeing raises. */
export const UK_STATEMENT_MONTHS = 12;
/** How long before a check lapses its owner is told. */
export const LAPSE_NOTICE_DAYS = 30;

export const RAISER_DOCUMENTS = ["The financials", "Who owns the shares (the cap table)", "The pitch"] as const;

export type InvestorProof = {
  region: Region | null; country: string | null; basis: InvestorBasis | null;
  statementAt: Date | null; minInvestmentMinor: bigint | null; minInvestmentCurrency: string | null;
};

const dayMs = 24 * 60 * 60 * 1000;
function addMonths(d: Date, months: number): Date {
  const r = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, d.getUTCDate()));
  if (r.getUTCDate() !== d.getUTCDate()) r.setUTCDate(0); // 29 Feb + 12 months is 28 Feb, not 1 Mar
  return r;
}

/** When an investor check lapses: a UK statement 12 months after it was signed; the other routes do not lapse on their own. */
export function lapsesAt(p: Pick<InvestorProof, "region" | "statementAt">): Date | null {
  return p.region === "UK" && p.statementAt ? addMonths(p.statementAt, UK_STATEMENT_MONTHS) : null;
}

/** Why this proof cannot pass an investor check, or null when it can. `solo` is an individual's account (a person, not a company). */
export function investorProofProblem(p: InvestorProof, solo: boolean, now = new Date()): string | null {
  if (!p.region) return "Say which region the investor is in: US, UK or EU.";
  if (!p.basis) return `Say on what the ${p.region} check rests.`;
  if (!BASES_OF[p.region].includes(p.basis)) return `${BASIS_LABEL[p.basis]} is not a ${p.region} route.`;
  if (p.country && regionOf(p.country) !== p.region) return `${p.country} is not in the ${p.region}.`;
  if (p.region === "EU" && !p.country) return "Say which EU country: each one has its own rules.";
  if (p.basis === "us_min_investment") {
    const min = solo ? US_MIN_INVESTMENT_MINOR.person : US_MIN_INVESTMENT_MINOR.company;
    if (p.minInvestmentCurrency !== "USD" || p.minInvestmentMinor == null) return "The minimum investment route needs the amount, in US dollars.";
    if (p.minInvestmentMinor < min) return `The minimum investment must be at least $${(min / 100n).toLocaleString("en-US")} for ${solo ? "a person" : "a company"}.`;
  }
  if (p.basis === "us_min_investment" || p.region === "UK") {
    if (!p.statementAt) return "Give the date the investor signed the written statement.";
    if (p.statementAt.getTime() > now.getTime() + dayMs) return "The statement cannot be signed in the future.";
  }
  if (p.region === "UK") {
    const lapse = lapsesAt(p)!;
    if (lapse.getTime() <= now.getTime()) return "That statement is more than 12 months old: the investor signs a new one.";
  }
  return null;
}

/** Why a raiser cannot pass, or null. The facts are read from the database by the caller. */
export function raiserProblem(f: { solo: boolean; entityPassed: boolean; founderPassed: boolean; documents: number; country: string | null; documentsChecked: boolean }): string | null {
  if (f.solo) return "A raise sells shares in a company: an individual's account cannot raise. Raise from the company's account.";
  if (!f.entityPassed) return "The company check must pass first: a raiser is a verified company.";
  if (!f.founderPassed) return "Someone on the company's account must pass the identity check first: the founder's identity.";
  if (!f.country) return "Say where the company is based.";
  if (!LISTABLE_COUNTRIES.includes(f.country)) return `Pantara cannot list a company based in ${f.country} yet: only the UK, the US and the EU.`;
  if (f.documents === 0) return `No documents are attached. A raiser attaches ${RAISER_DOCUMENTS.join(", ").toLowerCase()}.`;
  if (!f.documentsChecked) return `Confirm you read ${RAISER_DOCUMENTS.join(", ").toLowerCase()}, and that nobody behind the company is barred from raising money.`;
  return null;
}
