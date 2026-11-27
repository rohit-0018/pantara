// What a name's card (NamePeek) may say about each company named on a record, worked out once by the page: the score as each shows it to
// this viewer (posterScores, null when kept from them) and the jobs each confirmed for the record's own company. Plain objects, so the
// figures cross into the browser with the name.
import type { PeekFacts } from "./NamePeek";

export type Peeks = { scores: Record<string, number | null>; jobs: Record<string, number>; /** the record's company, as the card names it */ of: string };

export function peekOf(p: Peeks | undefined, handle: string): PeekFacts {
  if (!p) return {};
  return { ...(handle in p.scores ? { score: p.scores[handle] ?? null } : {}), ...(p.jobs[handle] ? { jobs: p.jobs[handle], of: p.of } : {}) };
}
