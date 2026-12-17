// Business synergies between you and a person's company (Kirill, 2026-12-03: "business synergies you may have with that person"), read
// from the fields each company works in and looks for (company_fields: worked, wanted): what they do that you look for, what you do that
// they look for, and the fields you both work in. Nothing of yours to match, or nothing matching: the samples, said to be samples.
import { SAMPLE_SYNERGIES, type Synergy } from "./sample";

type Fields = readonly { name: string; kind: string }[];
const of = (f: Fields, kind: "worked" | "wanted") => new Set(f.filter((x) => x.kind === kind).map((x) => x.name));

/** `recommended`: live recommendations on their record by field name (Checklist 86: recommendations count in Synergy, never in the score).
 *  A match in a field people recommend them for says so and comes first. */
export function synergiesOf(theirs: Fields, yours: Fields | null, max = 4, recommended: ReadonlyMap<string, number> = new Map()): { items: Synergy[]; sample: boolean } {
  if (!yours) return { items: [...SAMPLE_SYNERGIES], sample: true };
  const [tWork, tWant, yWork, yWant] = [of(theirs, "worked"), of(theirs, "wanted"), of(yours, "worked"), of(yours, "wanted")];
  const items: Synergy[] = [
    ...[...tWork].filter((f) => yWant.has(f)).map((field): Synergy => ({ kind: "need", field, line: "They work in what you are looking for." })),
    ...[...tWant].filter((f) => yWork.has(f)).map((field): Synergy => ({ kind: "offer", field, line: "They are looking for what you do." })),
    ...[...tWork].filter((f) => yWork.has(f)).map((field): Synergy => ({ kind: "same", field, line: "You both work here: a partner for overflow." })),
  ];
  // one line a field: a field that is both a need and shared work reads once, as the stronger match
  const seen = new Set<string>();
  const told = items.map((s) => { const n = s.kind !== "offer" ? recommended.get(s.field) ?? 0 : 0; return n ? { ...s, line: `${s.line} ${n} ${n === 1 ? "person recommends" : "people recommend"} them for it.`, recommended: n } : s; });
  const ranked = [...told].sort((a, z) => ((z as { recommended?: number }).recommended ?? 0) - ((a as { recommended?: number }).recommended ?? 0));
  const kept = ranked.filter((s) => (seen.has(s.field) ? false : (seen.add(s.field), true))).slice(0, max).map(({ kind, field, line }) => ({ kind, field, line }));
  return kept.length ? { items: kept, sample: false } : { items: [...SAMPLE_SYNERGIES], sample: true };
}

/** What each kind of synergy is called on its card. */
export const SYNERGY_TITLE: Record<Synergy["kind"], string> = { need: "They do what you need", offer: "You do what they need", same: "Same field" };
