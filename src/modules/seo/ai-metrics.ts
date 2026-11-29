// AI answers as figures (GEO spec §15-16): count, rule and range each; a failed or unasked answer is never a zero (§4.3).
import { isOwnCite } from "./ai-classify";
import { RECOMMENDED } from "./ai-assess";

export type MeasurementType = "measured" | "derived" | "not_tested" | "failed";
export type Obs = {
  id: string; status: "queued" | "running" | "completed" | "failed" | "excluded"; brandClass: "branded" | "unbranded" | "competitor_branded"; cites: boolean; /** the engine surface it came from */ surface?: string;
  mentions: { brandId: string; listRank: number | null }[]; citations: { url: string; role: "visible_citation" | "retrieved_source" }[];
  /** the classifier's valid readings, one per brand (G2); absent when the answer was read by rules only */ assessed?: { brandId: string; present: boolean; strength: string; brandTone: string; /** the classifier's recommendation rank, 1 = top pick */ rank?: number | null }[];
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
  // the rank is the classifier's recommendation rank when it read the answer (spec §14, §15.4-15.5: list order is not a recommendation),
  // else the position in the answer's numbered list (rules)
  const byModel = (o: Obs) => !!o.assessed?.length && o.assessed.some((x) => x.rank != null);
  const rank = (o: Obs) => {
    if (!targetId) return Infinity;
    if (byModel(o)) { const r = o.assessed!.find((x) => x.brandId === targetId)?.rank; return r ?? Infinity; }
    return Math.min(...o.mentions.filter((m) => m.brandId === targetId && m.listRank !== null).map((m) => m.listRank!));
  };
  const ranked = (o: Obs) => byModel(o) || o.mentions.some((m) => m.listRank !== null);
  const rivals = (o: Obs) => o.mentions.some((m) => m.brandId !== targetId);
  // a surface is citation-capable in this run when any of its answers came back with a cited or read page: an engine that exposes no citation
  // data is left out of the citation figure's denominator, never counted as 0% (spec §15.8, §44)
  const capable = new Set(obs.filter((o) => o.status === "completed" && o.citations.length > 0).map((o) => o.surface ?? ""));
  const anyBrand = (o: Obs) => o.mentions.length > 0;
  const headline: Metric[] = [
    metric("visibility", "Named in answers", "Unbranded prompts whose answer names the business, of those answered", unbranded, () => true, (o) => named(o, targetId), unbranded),
    metric("share_of_voice", "Share of voice", "Unbranded answers naming the business, of unbranded answers naming any tracked brand (not market share)", unbranded, anyBrand, (o) => named(o, targetId), unbranded),
    metric("top1", "Ranked first", "Answers that rank options where the business is first (the classifier's recommendation rank where it read the answer, else the list's order), of answers that rank options", unbranded, ranked, (o) => rank(o) === 1, unbranded),
    metric("top3", "Ranked in the top three", "Answers that rank options where the business is 1st to 3rd (the classifier's rank where it read the answer, else the list's order), of answers that rank options", unbranded, ranked, (o) => rank(o) <= 3, unbranded),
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
    // §15.13: of the answers the classifier read that do not name the business, those recommending a competitor
    derived(metric("captured_absent_recommended", "When you are absent, a competitor is recommended", "Of unbranded answers the classifier read that do not name the business, those recommending a competitor", unbranded, (o) => read(o) && !of(o, targetId)?.present, (o) => competitors.some((c) => recommended(o, c.id)), unbranded)),
  );
  // §15.7 mention share, §15.9 own pages used as sources, §15.10 named but not cited: counted, not inferred
  const mentionsOf = (o: Obs) => o.mentions.length;
  const ownRead = (o: Obs) => o.citations.some((c) => c.role === "retrieved_source" && isOwnCite(c.url, ownDomains));
  const ownCited = (o: Obs) => o.citations.some((c) => c.role === "visible_citation" && isOwnCite(c.url, ownDomains));
  const doneUnbranded = unbranded.filter((o) => o.status === "completed");
  const allMentions = doneUnbranded.reduce((t, o) => t + mentionsOf(o), 0), mine = doneUnbranded.reduce((t, o) => t + o.mentions.filter((m) => m.brandId === targetId).length, 0);
  const ms = wilson(mine, allMentions);
  headline.push(
    { key: "mention_share", label: "Mention share", value: allMentions ? mine / allMentions : null, num: mine, den: allMentions, failed: 0, untested: 0, rule: "Times the business is named, of times any tracked brand is named, in unbranded answers (each mention counted)", type: allMentions ? "measured" : "not_tested", low: ms?.[0] ?? null, high: ms?.[1] ?? null, ids: doneUnbranded.filter((o) => named(o, targetId)).map((o) => o.id) },
    metric("own_source_used", "Own site read", "Answers whose engine read a page on the business's domains (a retrieved source, cited or not), of answers from engines that returned citations", obs, (o) => capable.has(o.surface ?? ""), (o) => ownRead(o) || ownCited(o), obs),
    metric("named_not_cited", "Named, own site not cited", "Answers naming the business without citing its site, of answers naming it from engines that returned citations (the citation gap, spec §15.10)", obs, (o) => named(o, targetId) && capable.has(o.surface ?? ""), (o) => !ownCited(o), obs),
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
