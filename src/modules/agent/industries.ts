// Per-industry first questions; an expert's pack replaces an entry in industries.json (client call 2026-11-24, 53:42, 01:21:04).
import { z } from "zod";
import raw from "./industries.json";
import { answeredBy, type FounderFacts } from "./founder";

const Pack = z.object({ id: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(2).max(80), source: z.string().min(2).max(80), matches: z.array(z.string().min(2).max(40)).min(1).max(60), ask: z.array(z.string().min(4).max(200)).min(1).max(12) });
export type IndustryPack = z.infer<typeof Pack>;
export const INDUSTRIES: IndustryPack[] = z.array(Pack).parse(raw);

/** The pack the member's words name most; a tie goes to the word said first ("a coffee shop" is food, "a shop selling coffee" retail). */
export function industryFor(text: string, packs: IndustryPack[] = INDUSTRIES): IndustryPack | null {
  const said = text.toLowerCase().match(/[a-zé][a-zé0-9-]+/g) ?? [];
  const at = (m: string) => { const i = said.findIndex((w) => w === m || w === `${m}s`); return i < 0 ? Infinity : i; };
  const scored = packs.map((p) => { const hits = p.matches.map(at).filter((i) => i < Infinity); return { p, n: hits.length, first: Math.min(...hits) }; })
    .filter((x) => x.n > 0).sort((a, z) => z.n - a.n || a.first - z.first);
  return scored[0]?.p ?? null;
}

/** The pack's first questions, less those the founder's own words already answer (Checklist 26). */
export const industryLine = (p: IndustryPack, known: FounderFacts = {}) => { const left = p.ask.filter((q) => !answeredBy(q, known)); return left.length ? `Not for a request for one piece. This reads as ${p.name}. Its first questions cover what decides the jobs here, each only where the member's words leave it out: ${left.join("; ")}.` : `Not for a request for one piece. This reads as ${p.name}; the member's words already answer its first questions.`; };
