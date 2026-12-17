// Claims and how each is known (Checklist 84-88; design/56). Shared by the score (records) and the claims and vouches themselves (vouches),
// so both count a claim, a vouch and a voucher the same way. Pure (a client card reads the words too); the SQL is in claims-sql.ts.

export const CLAIM_KINDS = ["role", "work", "investment", "education", "licence", "directorship", "other"] as const;
export type ClaimKind = (typeof CLAIM_KINDS)[number];
export const CLAIM_KIND_WORDS: Record<ClaimKind, string> = {
  role: "A role", work: "Work they did", investment: "An investment", education: "Study", licence: "A licence", directorship: "A directorship", other: "Something else",
};
/** A register can check these, so only the register marks them: a vouch can't stand in (item 85). */
export const REGISTER_ONLY: readonly ClaimKind[] = ["licence", "directorship"];
export const registerOnly = (kind: string) => (REGISTER_ONLY as readonly string[]).includes(kind);

/** How a claim is known, weakest first (item 84). Each claim shows its strongest. */
export const MARKS = ["said", "people", "proven", "official"] as const;
export type Mark = (typeof MARKS)[number];
export const MARK_WORDS: Record<Mark, string> = { said: "Said by them", people: "Confirmed by people", proven: "Proven on Pantara", official: "Checked officially" };
export const OFFICIAL_WORDS: Record<string, string> = { register: "the register", work_email: "a work email at the company's own domain", raise: "proof of a closed raise" };

/** The link that makes a voucher someone who can know the fact (item 86): without one the vouch reads "a contact says" and moves no mark. */
export type Link = "receipt" | "same_company" | "at_company";
export const LINK_WORDS: Record<Link, string> = {
  receipt: "worked with them on Pantara", same_company: "checked at the same company", at_company: "checked at the company it is about",
};

/** Points one claim gives when confirmed by people: once however many confirm it, weighted by the strongest voucher (item 87). */
export const PER_CLAIM = 3;
/** How much a voucher's word counts: nothing from an account with no checks; from a quarter, rising with their own score, to all of it. */
export function voucherWeight(checked: boolean, score: number | null | undefined): number {
  if (!checked) return 0;
  return 0.25 + 0.75 * Math.max(0, Math.min(100, score ?? 0)) / 100;
}
export const claimPoints = (weight: number) => Math.round(PER_CLAIM * weight * 100) / 100;

/** Live recommendations a record may hold in one field, on every plan; a new one replaces the oldest, which reads "Replaced" (item 86). */
export const RECOMMENDATIONS_PER_FIELD = 3;
/** Days a voucher may not vouch after a claim they confirmed was proven false, and the days that loss counts against them (item 87). */
export const FALSE_VOUCH_DAYS = 365;

/** The strongest mark from what stands behind a claim. */
export function markOf(c: { official: boolean; proven: boolean; people: boolean; kind: string }): Mark {
  if (c.official) return "official";
  if (c.proven) return "proven";
  if (c.people && !registerOnly(c.kind)) return "people";
  return "said";
}
