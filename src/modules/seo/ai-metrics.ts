// AI answers as figures (GEO spec §15-16): count, rule and range each; a failed or unasked answer is never a zero (§4.3).
import { isOwnCite } from "./ai-classify";
import { RECOMMENDED } from "./ai-assess";

export type MeasurementType = "measured" | "derived" | "not_tested" | "failed";
export type Obs = {
  id: string; status: "queued" | "running" | "completed" | "failed" | "excluded"; brandClass: "branded" | "unbranded" | "competitor_branded"; cites: boolean; /** the engine surface it came from */ surface?: string;
  mentions: { brandId: string; listRank: number | null }[]; citations: { url: string; role: "visible_citation" | "retrieved_source" }[];
  /** the classifier's valid readings, one per brand (G2); absent when the answer was read by rules only */ assessed?: { brandId: string; present: boolean; strength: string; brandTone: string }[];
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
  // a surface is citation-capable in this run when any of its answers came back with a cited or read page: an engine that exposes no citation
  // data is left out of the citation figure's denominator, never counted as 0% (spec §15.8, §44)
  const capable = new Set(obs.filter((o) => o.status === "completed" && o.citations.length > 0).map((o) => o.surface ?? ""));
  const anyBrand = (o: Obs) => o.mentions.length > 0;
  const headline: Metric[] = [
    metric("visibility", "Named in answers", "Unbranded prompts whose answer names the business, of those answered", unbranded, () => true, (o) => named(o, targetId), unbranded),
    metric("share_of_voice", "Share of voice", "Unbranded answers naming the business, of unbranded answers naming any tracked brand (not market share)", unbranded, anyBrand, (o) => named(o, targetId), unbranded),
    metric("top1", "Named first in a list", "Answers with a ranked list where the business is item 1, of answers with a ranked list", unbranded, ranked, (o) => rank(o) === 1, unbranded),
    metric("top3", "In a list's top three", "Answers with a ranked list where the business is item 1 to 3, of answers with a ranked list", unbranded, ranked, (o) => rank(o) <= 3, unbranded),
    metric("own_citation", "Own site cited", "Answers citing a page on the business's domains, of answers from engines that returned citations in this run", obs, (o) => capable.has(o.surface ?? ""), (o) => o.citations.some((c) => c.role === "visible_citation" && isOwnCite(c.url, ownDomains)), obs),
    metric("co_occurrence", "Named beside a competitor", "Unbranded answers naming both the business and a competitor, of those answered (not capture)", unbranded, () => true, (o) => named(o, targetId) && rivals(o), unbranded),
    metric("captured", "Competitor named instead", "Unbranded answers naming a competitor but not the business, of those answered", unbranded, () => true, (o) => rivals(o) && !named(o, targetId), unbranded),
    metric("captured_absent", "When you are absent, a competitor is named", "Of unbranded answers that do not name the business, those naming a competitor", unbranded, (o) => !named(o, targetId), rivals, unbranded),
  ];
  // the classifier's figures (G2): only answers whose every brand reading passed validation; derived, not measured (spec §4.2)
  const read = (o: Obs) => !!o.assessed && o.assessed.length > 0;
  const of = (o: Obs, id: string | null) => o.assessed?.find((x) => x.brandId === id);
  const recommended = (o: Obs, id: string | null) => { const x = of(o, id); return !!x && x.present && RECOMMENDED.has(x.strength); };
  const derived = (m: Metric): Metric => (m.type === "measured" ? { ...m, type: "derived" } : m);
  headline.push(
    derived(metric("recommendation", "Recommended", "Unbranded answers that recommend the business (top pick, strong, or one option among others), of those the classifier read", unbranded, read, (o) => recommended(o, targetId), unbranded)),
    derived(metric("captured_recommended", "Competitor recommended instead", "Unbranded answers recommending a competitor and not naming the business, of those the classifier read", unbranded, read, (o) => !of(o, targetId)?.present && competitors.some((c) => recommended(o, c.id)), unbranded)),
  );
  const share = competitors.map((c) => metric(`brand:${c.id}`, c.name, `Unbranded answers naming ${c.name}, of those answered`, unbranded, () => true, (o) => named(o, c.id), unbranded));
  // tone only where the business is named (spec §15.14): an answer without it is never "neutral"
  const toned = obs.filter((o) => o.status === "completed" && of(o, targetId)?.present);
  const tones: Record<string, number> = {};
  for (const o of toned) { const t = of(o, targetId)!.brandTone; tones[t] = (tones[t] ?? 0) + 1; }
  const sentiment = toned.length
    ? { type: "derived" as const, n: toned.length, tones, ids: toned.map((o) => o.id), why: "Read by the classifier, only in answers that name the business." }
    : { type: "not_tested" as const, n: 0, tones, ids: [] as string[], why: obs.some(read) ? "No answer the classifier read names the business." : "Tone needs the classifier; this run was read by rules only." };
  return { headline, share, sentiment };
}
