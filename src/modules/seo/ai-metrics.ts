// AI answers as figures (GEO spec §15-16): every figure is its numerator, denominator and rule, with the answers behind it; a failed or
// untested answer is never counted as the brand being absent (spec §4.3), and a figure with nothing to count is null, not 0.
import { isOwnCite } from "./ai-classify";

export type MeasurementType = "measured" | "derived" | "not_tested" | "failed";
export type Obs = {
  id: string; status: "queued" | "running" | "completed" | "failed" | "excluded"; brandClass: "branded" | "unbranded" | "competitor_branded"; cites: boolean;
  mentions: { brandId: string; listRank: number | null }[]; citations: { url: string; role: "visible_citation" | "retrieved_source" }[];
};
export type Metric = { key: string; label: string; value: number | null; num: number; den: number; failed: number; untested: number; rule: string; type: MeasurementType; low: number | null; high: number | null; ids: string[] };

/** Wilson score interval at 95%: honest about small n (spec §16.2); it assumes the answers are independent, which repeats only approach. */
export function wilson(num: number, den: number): [number, number] | null {
  if (!den) return null;
  const z = 1.96, p = num / den, d = 1 + (z * z) / den;
  const c = p + (z * z) / (2 * den), r = z * Math.sqrt((p * (1 - p)) / den + (z * z) / (4 * den * den));
  return [Math.max(0, (c - r) / d), Math.min(1, (c + r) / d)];
}

function metric(key: string, label: string, rule: string, pool: Obs[], eligible: (o: Obs) => boolean, hit: (o: Obs) => boolean, all: Obs[]): Metric {
  const done = pool.filter((o) => o.status === "completed" && eligible(o));
  const failed = all.filter((o) => o.status === "failed").length;
  const untested = all.filter((o) => o.status === "queued" || o.status === "running").length;
  const yes = done.filter(hit);
  const ci = wilson(yes.length, done.length);
  // nothing answered: failed when every answer failed, else not tested; never a zero (spec §4.3)
  const type: MeasurementType = done.length ? "measured" : failed && failed === all.length ? "failed" : "not_tested";
  return { key, label, value: done.length ? yes.length / done.length : null, num: yes.length, den: done.length, failed, untested, rule, type, low: ci?.[0] ?? null, high: ci?.[1] ?? null, ids: yes.map((o) => o.id) };
}

/** The run's headline figures for the target brand, and each competitor's share of the unbranded answers. */
export function metricsOf(obs: Obs[], targetId: string | null, ownDomains: string[], competitors: { id: string; name: string }[]) {
  const unbranded = obs.filter((o) => o.brandClass === "unbranded");
  const named = (o: Obs, id: string | null) => !!id && o.mentions.some((m) => m.brandId === id);
  const rank = (o: Obs) => (targetId ? Math.min(...o.mentions.filter((m) => m.brandId === targetId && m.listRank !== null).map((m) => m.listRank!)) : Infinity);
  const ranked = (o: Obs) => o.mentions.some((m) => m.listRank !== null);
  const rivals = (o: Obs) => o.mentions.some((m) => m.brandId !== targetId);
  const headline: Metric[] = [
    metric("visibility", "Named in answers", "Unbranded prompts whose answer names the business, of those answered", unbranded, () => true, (o) => named(o, targetId), unbranded),
    metric("top1", "Named first in a list", "Answers with a ranked list where the business is item 1, of answers with a ranked list", unbranded, ranked, (o) => rank(o) === 1, unbranded),
    metric("top3", "In a list's top three", "Answers with a ranked list where the business is item 1 to 3, of answers with a ranked list", unbranded, ranked, (o) => rank(o) <= 3, unbranded),
    metric("own_citation", "Own site cited", "Answers citing a page on the business's domains, of answers from a surface that cites", obs, (o) => o.cites, (o) => o.citations.some((c) => c.role === "visible_citation" && isOwnCite(c.url, ownDomains)), obs),
    metric("co_occurrence", "Named beside a competitor", "Answers naming the business and a competitor, of answers naming the business", unbranded, (o) => named(o, targetId), rivals, unbranded),
    metric("captured", "Competitor named instead", "Unbranded answers naming a competitor but not the business, of those answered", unbranded, () => true, (o) => rivals(o) && !named(o, targetId), unbranded),
  ];
  const share = competitors.map((c) => metric(`brand:${c.id}`, c.name, `Unbranded answers naming ${c.name}, of those answered`, unbranded, () => true, (o) => named(o, c.id), unbranded));
  return { headline, share, sentiment: { type: "not_tested" as const, why: "Tone needs a classifier model; this run read the answers by rules only." } };
}
