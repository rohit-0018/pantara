// What a person's profile shows before Pantara stores it (the user, 2026-12-03: "for now instead of backend just put static data"): the
// roles a person held before their company, people you both know, synergies when there is nothing of yours to match theirs against, and
// work when their company has none confirmed yet. Every section drawn from here wears a Sample tag, so nobody reads it as their record.
// Names and companies are invented.

export type PastRole = { org: string; role: string; from: string; to: string; line: string };
export type MutualPerson = { name: string; at: string };
export type Synergy = { kind: "need" | "offer" | "same"; field: string; line: string };
export type SampleJob = { id: string; title: string; field: string; client: string; amount: string; when: string };

/** Before Pantara: two earlier roles, as a LinkedIn experience list draws them.
 *  PLACEHOLDER (backend): no table for a person's roles before Pantara (org, role, years, one line). */
export const SAMPLE_PAST: readonly PastRole[] = [
  { org: "Northwind Labs", role: "Lead engineer", from: "2021", to: "2024", line: "Payments rails for forty merchants." },
  { org: "Freelance", role: "Contract auditor", from: "2019", to: "2021", line: "Twelve audits for DeFi teams." },
];

/** People you both know: person to person, which Pantara does not read yet (its mutuals are company to company).
 *  PLACEHOLDER (backend): no person to person mutuals read. */
export const SAMPLE_PEOPLE: readonly MutualPerson[] = [
  { name: "Asha Raman", at: "Halide Audits" },
  { name: "Tom Okafor", at: "Indexers" },
  { name: "Mei Lin", at: "Explorer builders" },
];

/** Synergies when there is no company of yours to match against (signed out, or nothing matches yet). */
export const SAMPLE_SYNERGIES: readonly Synergy[] = [
  { kind: "need", field: "Security & Audit", line: "They audit contracts; you post that work." },
  { kind: "offer", field: "Front End", line: "They look for front end work you deliver." },
  { kind: "same", field: "Protocol Engineering", line: "You both build here: a partner for overflow." },
];

/** A person's own skills: Pantara stores the fields a company works in, not what each person is good at.
 *  PLACEHOLDER (backend): no per-person skills column or table; the profile and Settings show these as samples. */
export const SAMPLE_SKILLS: readonly string[] = ["Code review", "Client workshops", "Technical writing", "Project leadership", "Mentoring"];

/** Work on Pantara when their company has none confirmed yet. */
export const SAMPLE_WORK: readonly SampleJob[] = [
  { id: "s1", title: "Audit the token contract", field: "Security & Audit", client: "Dev Co", amount: "£6,500", when: "Oct 2026" },
  { id: "s2", title: "Index the bridge events into a public dashboard", field: "Infrastructure", client: "Halide Audits", amount: "£4,200", when: "Sep 2026" },
  { id: "s3", title: "Landing page for the launch", field: "Front End", client: "Explorer builders", amount: "£1,800", when: "Aug 2026" },
];
