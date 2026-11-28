// Source and citation intelligence (GEO spec §17): what kind of site each cited domain is, how concentrated the citations are, and which
// sites are cited when a competitor is named but not when the business is (the citation gap). Pure functions over a run's answers.
import { isOwnCite } from "./ai-classify";

export type SourceKind = "owned" | "competitor_owned" | "reference" | "community_ugc" | "video" | "review" | "news" | "government" | "academic" | "marketplace" | "social" | "directory" | "unknown";

// well-known families by domain; anything else is unknown, never guessed (§17.1 lets the member correct it later)
const FAMILY: [RegExp, SourceKind][] = [
  [/(^|\.)wikipedia\.org$|(^|\.)wikidata\.org$|(^|\.)britannica\.com$/, "reference"],
  [/(^|\.)reddit\.com$|(^|\.)quora\.com$|(^|\.)stackexchange\.com$|(^|\.)stackoverflow\.com$|(^|\.)mumsnet\.com$/, "community_ugc"],
  [/(^|\.)youtube\.com$|(^|\.)youtu\.be$|(^|\.)vimeo\.com$|(^|\.)tiktok\.com$/, "video"],
  [/(^|\.)trustpilot\.com$|(^|\.)tripadvisor\.[a-z.]+$|(^|\.)yelp\.[a-z.]+$|(^|\.)g2\.com$|(^|\.)capterra\.[a-z.]+$|(^|\.)glassdoor\.[a-z.]+$/, "review"],
  [/(^|\.)bbc\.co\.uk$|(^|\.)bbc\.com$|(^|\.)theguardian\.com$|(^|\.)nytimes\.com$|(^|\.)reuters\.com$|(^|\.)ft\.com$|(^|\.)forbes\.com$|(^|\.)timeout\.com$|(^|\.)standard\.co\.uk$|(^|\.)independent\.co\.uk$|(^|\.)telegraph\.co\.uk$|(^|\.)cnn\.com$|(^|\.)bloomberg\.com$|(^|\.)techcrunch\.com$/, "news"],
  [/\.gov(\.[a-z]{2})?$|\.gov\.uk$|(^|\.)europa\.eu$/, "government"],
  [/\.edu$|\.ac\.uk$|\.ac\.[a-z]{2}$|(^|\.)arxiv\.org$/, "academic"],
  [/(^|\.)amazon\.[a-z.]+$|(^|\.)ebay\.[a-z.]+$|(^|\.)etsy\.com$|(^|\.)deliveroo\.[a-z.]+$|(^|\.)ubereats\.com$|(^|\.)just-eat\.[a-z.]+$/, "marketplace"],
  [/(^|\.)facebook\.com$|(^|\.)instagram\.com$|(^|\.)linkedin\.com$|(^|\.)x\.com$|(^|\.)twitter\.com$|(^|\.)threads\.net$/, "social"],
  [/(^|\.)yell\.com$|(^|\.)google\.[a-z.]+$|(^|\.)maps\.apple\.com$|(^|\.)bing\.com$|(^|\.)crunchbase\.com$|(^|\.)companieshouse\.gov\.uk$/, "directory"],
];

/** The kind of site a domain is: the business's own, a competitor's, a known family, else unknown. */
export function sourceKind(domain: string, own: string[], competitorDomains: string[]): SourceKind {
  const d = domain.toLowerCase().replace(/^www\./, "");
  if (isOwnCite(`https://${d}`, own)) return "owned";
  if (isOwnCite(`https://${d}`, competitorDomains)) return "competitor_owned";
  return FAMILY.find(([re]) => re.test(d))?.[1] ?? "unknown";
}

/** Top-5 share and the Herfindahl index of citations by domain (§17.4): how much the answers lean on a few publishers. Null with none. */
export function concentration(counts: Map<string, number>): { top5: number; hhi: number; total: number } | null {
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  if (!total) return null;
  const shares = [...counts.values()].map((n) => n / total).sort((a, b) => b - a);
  return { top5: shares.slice(0, 5).reduce((a, b) => a + b, 0), hhi: shares.reduce((a, s) => a + s * s, 0), total };
}

export type GapAnswer = { id: string; namesTarget: boolean; namesCompetitor: boolean; citedDomains: string[] };
/** Per cited domain: how often it is cited in answers naming a competitor, minus how often in answers naming the business (§17.5). Only
 *  domains cited at least twice; a positive gap is a site that supports competitors more than the business. Rates have their counts. */
export function citationGap(answers: GapAnswer[]) {
  const withRival = answers.filter((a) => a.namesCompetitor), withYou = answers.filter((a) => a.namesTarget);
  const domains = new Map<string, number>();
  for (const a of answers) for (const d of new Set(a.citedDomains)) domains.set(d, (domains.get(d) ?? 0) + 1);
  const rate = (pool: GapAnswer[], d: string) => ({ n: pool.filter((a) => a.citedDomains.includes(d)).length, of: pool.length });
  return [...domains].filter(([, n]) => n >= 2).map(([domain]) => {
    const r = rate(withRival, domain), y = rate(withYou, domain);
    const gap = (r.of ? r.n / r.of : 0) - (y.of ? y.n / y.of : 0);
    return { domain, rival: r, you: y, gap, ids: answers.filter((a) => a.citedDomains.includes(domain)).map((a) => a.id) };
  }).sort((a, b) => b.gap - a.gap);
}
