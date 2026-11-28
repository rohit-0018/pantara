// AI answers over time (GEO spec §4.5, §8.3, §16, §27): a run's prompt cohort as one key, the figures run by run with what changed between
// them, and how stable each prompt's answer is across its repeats. Pure functions over rows the queries read.
import { createHash } from "node:crypto";

/** The exact prompt versions a run asked, as one key: two runs with the same key compare like for like (spec §4.5 same_cohort_only). */
export const cohortKey = (promptVersionIds: string[]) => createHash("sha256").update([...new Set(promptVersionIds)].sort().join(",")).digest("hex").slice(0, 16);

export type TrendRun = { id: string; at: Date; cohort: string; classifier: string; surfaces: string[]; visibility: number | null; recommendation: number | null; ownCitation: number | null; n: number };
export type TrendPoint = TrendRun & { /** why this run may not compare with the one before it (spec §27 change annotations) */ changed: string[] };

/** The runs oldest first, each annotated with what changed since the run before it: the prompt cohort, the classifier, the engines asked. */
export function trendOf(runs: TrendRun[], sameCohortAs?: string | null): TrendPoint[] {
  const sorted = [...runs].sort((a, b) => +new Date(a.at) - +new Date(b.at)).filter((r) => !sameCohortAs || r.cohort === sameCohortAs);
  return sorted.map((r, i) => {
    const prev = sorted[i - 1];
    const changed: string[] = [];
    if (prev) {
      if (prev.cohort !== r.cohort) changed.push("prompts changed");
      if (prev.classifier !== r.classifier) changed.push("classifier changed");
      if ([...prev.surfaces].sort().join() !== [...r.surfaces].sort().join()) changed.push("engines changed");
    }
    return { ...r, changed };
  });
}

/** Per prompt and engine: the share of its repeats that agree (named, or not named) — spec §16.2 — and the run's volatility, 1 − the mean
 *  stability (§16.4). Only prompts asked more than once on an engine count; none such: null (not tested, never 0). */
export function stabilityOf(rows: { prompt: string; surface: string; named: boolean }[]): { perPrompt: { prompt: string; surface: string; stability: number; repeats: number }[]; volatility: number | null } {
  const groups = new Map<string, { prompt: string; surface: string; yes: number; n: number }>();
  for (const r of rows) {
    const k = `${r.prompt}\u0000${r.surface}`;
    const g = groups.get(k) ?? { prompt: r.prompt, surface: r.surface, yes: 0, n: 0 };
    g.n++; if (r.named) g.yes++;
    groups.set(k, g);
  }
  const perPrompt = [...groups.values()].filter((g) => g.n > 1).map((g) => ({ prompt: g.prompt, surface: g.surface, stability: Math.max(g.yes, g.n - g.yes) / g.n, repeats: g.n }));
  return { perPrompt, volatility: perPrompt.length ? 1 - perPrompt.reduce((a, p) => a + p.stability, 0) / perPrompt.length : null };
}
