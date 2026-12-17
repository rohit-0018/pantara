// Ideas from Pantara AI (Checklist 47, Part 5 items 55-57): what it noticed and the evidence, how sure it is, the suggested move, its cost
// and expected result, the pot that pays and who would do it, and why. Made from what Pantara checked itself, never guessed: a website
// check that could not read the site gives no idea ("couldn't read" is not a failure, Part 5 item 55.5), and only a finding the check
// read makes one. Pure: the job (projects/jobs.ts) reads the signals and keeps the ideas.

export type IdeaDraft = {
  key: string; noticed: string; evidence: string; evidenceHref: string | null; sure: "high" | "medium" | "low";
  move: string; rowTitle: string; fieldId: string; costMinor: bigint | null; costCredits: number | null; currency: string;
  expected: string; who: "in_house" | "ai" | "people"; whoWhy: string;
};
type Finding = { key: string; ok: boolean; says: string; fix: string | null; field: string | null; note?: boolean };
type Proposed = { seq: number; title: string; field?: string; fieldId?: string; criteria: string[]; from?: string[] };
export type ScanSignal = { site: string; at: Date; status: number | null; findings: Finding[]; proposed: Proposed[]; score: number | null };
/** What a field's typical job costs now (settled work's median), when there is enough of it. */
export type Typical = (fieldId: string) => { minor: bigint; currency: string } | null;
/** What a field's finished work did to the result it was measured by, from the outcomes library (Part 5 item 72), when three or more say. */
export type LibraryResult = (fieldId: string) => { deltaP50: number; unit: string; n: number } | null;

/** Pantara AI can do writing work itself; a person does what needs access to the site or a trade. */
const AI_FIELDS = new Set(["GR"]);
const WHY: Record<IdeaDraft["who"], string> = {
  ai: "Pantara AI writes this itself in minutes, for credits.",
  people: "It needs someone with access to the website; a developer on the Market does it in an hour or two.",
  in_house: "Pantara does this itself, at no charge.",
};

const fmtDay = (d: Date) => d.toISOString().slice(0, 10);

/** The ideas a finished website check gives: one per job it proposed, each resting on the findings it came from. */
export function ideasFromScan(s: ScanSignal | null, typical: Typical, currency = "GBP", results: LibraryResult = () => null): IdeaDraft[] {
  if (!s) return [];
  if (s.status === null || s.status >= 400) return []; // the site could not be read: nothing is claimed about it
  const checks = s.findings.filter((f) => !f.note);
  const failed = checks.filter((f) => !f.ok);
  if (!failed.length) return [];
  const evidence = `Website check of ${s.site} on ${fmtDay(s.at)}: ${checks.length - failed.length} of ${checks.length} checks passed.`;
  return s.proposed.slice(0, 5).flatMap((p) => {
    const from = failed.filter((f) => p.from?.includes(f.key));
    const about = from.length ? from : failed.filter((f) => f.field === (p.field ?? p.fieldId));
    if (!about.length) return [];
    const fieldId = p.field ?? p.fieldId ?? "FE";
    const who: IdeaDraft["who"] = AI_FIELDS.has(fieldId) ? "ai" : "people";
    const t = who === "people" ? typical(fieldId) : null;
    return [{
      key: `scan:${p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}`,
      noticed: about.slice(0, 2).map((f) => f.says).join(" ").slice(0, 300),
      evidence, evidenceHref: `/seo/site?site=${encodeURIComponent(s.site)}`,
      sure: about.length >= 2 ? "high" : "medium",
      move: p.title.slice(0, 200), rowTitle: p.title.slice(0, 120), fieldId,
      costMinor: t?.minor ?? null, costCredits: who === "ai" ? 10 : null, currency: t?.currency ?? currency,
      expected: `The ${about.length === 1 ? "check it fails passes" : `${about.length} checks it fails pass`} on the next weekly check${s.score !== null ? `, from ${s.score}/100` : ""}.${libraryLine(results(fieldId))}`.slice(0, 200),
      who, whoWhy: WHY[who],
    }];
  });
}

/** Someone the owner already knows who could do or supply work in a field (core/synergy knownHelpers), as Ideas reads it. */
export type KnownHelperSignal = { companyId: string; name: string; fieldId: string | null; strength: number; says: string; added: boolean; metAt: string | null; linkId: string };

/** Ideas from Synergy (Checklist 93.3): people the owner knows who could do work in a field the project has no piece in yet, strongest
 *  first, three at most, each resting on the link's own first reason. A field the project already has is left to its plans' panel. */
export function ideasFromSynergy(helpers: KnownHelperSignal[], has: ReadonlySet<string>, fieldName: (id: string) => string | null, typical: Typical, currency = "GBP"): IdeaDraft[] {
  const seen = new Set<string>();
  return helpers.filter((h) => h.fieldId && h.strength >= 40 && !has.has(h.fieldId) && fieldName(h.fieldId) && !seen.has(h.fieldId) && (seen.add(h.fieldId), true)).slice(0, 3).map((h) => {
    const field = fieldName(h.fieldId!)!, t = typical(h.fieldId!);
    return {
      key: `synergy:${h.companyId}:${h.fieldId}`,
      noticed: `${h.name}, whom you know, could do ${field} work for this project. ${h.says}.`.replace(/\.\.$/, ".").slice(0, 300),
      evidence: `A link Pantara found between you, ${h.strength} out of 100${h.added ? h.metAt ? `; you added them after meeting at ${h.metAt}` : "; you added them" : ""}.`.slice(0, 300),
      evidenceHref: `/network/links#l-${h.linkId}`,
      sure: h.strength >= 70 ? "high" : "medium",
      move: `Ask ${h.name} to do the ${field} work`.slice(0, 200), rowTitle: `${field} with ${h.name}`.slice(0, 120), fieldId: h.fieldId!,
      costMinor: t?.minor ?? null, costCredits: null, currency: t?.currency ?? currency,
      expected: "Work done by someone you already know, offered to them before the Market.".slice(0, 200),
      who: "people", whoWhy: `${h.name} is someone you know; a piece added to a plan is offered to them first.`,
    };
  });
}

export const SURE_LABEL: Record<IdeaDraft["sure"], string> = { high: "Sure", medium: "Fairly sure", low: "A hunch" };
export const WHO_LABEL: Record<IdeaDraft["who"], string> = { in_house: "In-House", ai: "Pantara AI", people: "People on the Market" };

/** The outcomes library's word on an idea: what this field's finished work did elsewhere, said only from three measured jobs. */
function libraryLine(r: ReturnType<LibraryResult>): string {
  if (!r || r.deltaP50 <= 0) return "";
  return ` Work like this moved the ${r.unit === "out of 100" ? "website check" : r.unit || "result"} up by ${r.deltaP50}${r.unit === "out of 100" ? " points" : ""} on ${r.n} finished jobs.`;
}
