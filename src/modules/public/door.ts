// What the front door says about its fields in one line (legacy /welcome, the strip under the rail): the field you are "now entering",
// read off the figure that supports it, and the second superlative beside it. Pure, so the sentence and the tiles cannot disagree.

export type FieldTally = { id: string; name: string; open: boolean; /** open jobs */ n: number; /** open money in pounds, minor units */ gbp: number;
  /** companies that finished settled work here */ companies: number; settled: number };

export type Entering =
  | { side: "do"; field: FieldTally; n: number; of: number; most: boolean; aside: { kind: "table"; gbp: number } | { kind: "biggest"; name: string; gbp: number } }
  | { side: "need"; field: FieldTally; companies: number; most: boolean; settled: number };

/** The busiest field by open jobs (I can do something) or by companies with finished work (I need something); `most` is false on a tie,
 *  so the line never says "more than any other field" of a field that only matches another. Null when there is nothing to name. */
export function entering(fields: FieldTally[], side: "do" | "need"): Entering | null {
  if (side === "need") {
    const by = fields.filter((f) => f.open && f.companies > 0).sort((a, z) => z.companies - a.companies || z.settled - a.settled);
    const top = by[0]; if (!top) return null;
    return { side, field: top, companies: top.companies, most: top.companies > (by[1]?.companies ?? 0), settled: top.settled };
  }
  const live = fields.filter((f) => f.open && f.n > 0);
  const busiest = [...live].sort((a, z) => z.n - a.n || z.gbp - a.gbp)[0]; if (!busiest) return null;
  const second = live.filter((f) => f.id !== busiest.id).reduce((m, f) => Math.max(m, f.n), 0);
  const richest = [...live].sort((a, z) => z.gbp - a.gbp)[0]!;
  const of = fields.reduce((t, f) => t + f.n, 0);
  return { side, field: busiest, n: busiest.n, of, most: busiest.n > second,
    aside: richest.id === busiest.id ? { kind: "table", gbp: busiest.gbp } : { kind: "biggest", name: richest.name, gbp: richest.gbp } };
}
