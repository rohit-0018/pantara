// AI answers, read without a model (GEO spec §13): where each brand is named in an answer, in what order, and its place in a list.
// Deterministic, so the same answer always reads the same way; tone and recommendation strength need a classifier and show as not tested.
export const CLASSIFIER_VERSION = "rules-1";

export type BrandRef = { id: string; name: string; isTarget: boolean; aliases: string[]; domains: string[] };
export type Mention = { brandId: string; matched: string; start: number; end: number; matchType: "name" | "alias" | "domain"; order: number; listRank: number | null };
export type Cite = { url: string; title?: string | null };

const esc = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A whole-word match that ignores case: "Bean" never matches "Beanery". */
const word = (v: string) => new RegExp(`(?<![\\p{L}\\p{N}])${esc(v)}(?![\\p{L}\\p{N}])`, "giu");

/** The host of a URL or a bare domain, without "www.", lower case; null when it is neither. */
export function domainOf(v: string): string | null {
  const s = v.trim().toLowerCase();
  try { return new URL(/^https?:\/\//.test(s) ? s : `https://${s}`).hostname.replace(/^www\./, "") || null; } catch { return null; }
}

/** The numbered or bulleted items of an answer, in order, with where each starts and ends. */
function listItems(text: string): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  const re = /^[ \t]*(?:\d+[.)]|[-*•])[ \t]+.+$/gm;
  for (let m = re.exec(text); m; m = re.exec(text)) out.push({ start: m.index, end: m.index + m[0].length });
  return out;
}

/** Every brand named in an answer: by name, alias or domain, at its offsets; ranked by the first list item that names it. */
export function findMentions(text: string, brands: BrandRef[]): Mention[] {
  const hits: Omit<Mention, "order" | "listRank">[] = [];
  for (const b of brands) {
    const terms: [string, Mention["matchType"]][] = [[b.name, "name"], ...b.aliases.map((a): [string, Mention["matchType"]] => [a, "alias"]), ...b.domains.map((d): [string, Mention["matchType"]] => [d, "domain"])];
    for (const [term, matchType] of terms) {
      if (term.trim().length < 2) continue;
      for (const m of text.matchAll(word(term.trim()))) hits.push({ brandId: b.id, matched: m[0], start: m.index!, end: m.index! + m[0].length, matchType });
    }
  }
  // overlapping hits (a name inside its own domain) keep the longer one
  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  const kept = hits.filter((h, i) => !hits.slice(0, i).some((o) => o.start <= h.start && o.end >= h.end));
  const items = listItems(text);
  const firstAt = new Map<string, number>();
  for (const h of kept) if (!firstAt.has(h.brandId)) firstAt.set(h.brandId, h.start);
  const order = [...firstAt.entries()].sort((a, b) => a[1] - b[1]).map(([id]) => id);
  const rankOf = (id: string): number | null => {
    const at = items.findIndex((it) => kept.some((h) => h.brandId === id && h.start >= it.start && h.end <= it.end));
    return at < 0 ? null : at + 1;
  };
  return kept.map((h) => ({ ...h, order: order.indexOf(h.brandId) + 1, listRank: rankOf(h.brandId) }));
}

/** A prompt that names the business is branded, one that names only a competitor is competitor-branded, else unbranded (spec §8.3). */
export function brandClassOf(prompt: string, brands: BrandRef[]): "branded" | "unbranded" | "competitor_branded" {
  const named = findMentions(prompt, brands);
  if (named.some((m) => brands.find((b) => b.id === m.brandId)?.isTarget)) return "branded";
  return named.length ? "competitor_branded" : "unbranded";
}

/** A citation is the business's own when its host is one of the business's domains or under one. */
export const isOwnCite = (url: string, domains: string[]): boolean => {
  const host = domainOf(url);
  return !!host && domains.map(domainOf).some((d) => !!d && (host === d || host.endsWith(`.${d}`)));
};
