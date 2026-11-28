// What to do about the AI answers (GEO spec §23-24, §35): opportunities built only from a run's evidence, each with the answers behind it,
// a transparent score and what Pantara can do about it (a Pantara AI piece, or a job for a specialist). No evidence, no opportunity:
// generic advice ("add more content") is never produced (§35). Pure functions over a run view and the latest scan's AI-readiness part.
import type { AiReadiness } from "./report";

export type Opportunity = {
  key: string; kind: "absent_competitor_wins" | "citation_gap" | "own_site_not_cited" | "crawler_blocked" | "claim_wrong";
  title: string; why: string; mechanism: string; target: string;
  /** who does it on Pantara: Pantara AI makes a piece, or a specialist takes a job */ by: "ai" | "market";
  /** the request handed to the Studio, with its evidence in words */ ask: string;
  ids: string[]; score: number; components: { label: string; value: number }[]; confidence: "low" | "medium" | "high";
  /** the prompts it aims at, for its experiment; empty: every prompt */ prompts: string[];
};

type View = {
  target: { name: string; domains: string[] } | null;
  answers: { id: string; prompt: string; status: string; brand_class: string; mentions: { brand_id: string }[]; citations: { role: string; url: string; domain: string }[]; assessed?: { brand_id: string; present: boolean; recommendation_strength: string; valid: boolean }[] }[];
  brands: { id: string; name: string; is_target: boolean }[];
  sources?: { gap: { domain: string; gap: number; rival: { n: number; of: number }; you: { n: number; of: number }; ids: string[] }[] };
};

const REC = new Set(["primary_recommendation", "strong_recommendation", "alternative"]);
const conf = (n: number): Opportunity["confidence"] => (n >= 8 ? "high" : n >= 4 ? "medium" : "low");
const round = (x: number) => Math.round(x * 100) / 100;

export function opportunitiesOf(v: View, scan: AiReadiness | null): Opportunity[] {
  if (!v.target) return [];
  const t = v.brands.find((b) => b.is_target);
  const rivals = new Map(v.brands.filter((b) => !b.is_target).map((b) => [b.id, b.name]));
  const done = v.answers.filter((a) => a.status === "completed");
  const unbranded = done.filter((a) => a.brand_class === "unbranded");
  const out: Opportunity[] = [];

  // 1. prompts where the business is absent and a competitor is recommended (or, without the classifier, named): a page that answers it
  const byPrompt = new Map<string, typeof unbranded>();
  for (const a of unbranded) byPrompt.set(a.prompt, [...(byPrompt.get(a.prompt) ?? []), a]);
  for (const [prompt, list] of byPrompt) {
    const lost = list.filter((a) => !a.mentions.some((m) => m.brand_id === t?.id) && (a.assessed?.length && a.assessed.every((x) => x.valid)
      ? a.assessed.some((x) => rivals.has(x.brand_id) && x.present && REC.has(x.recommendation_strength)) : a.mentions.some((m) => rivals.has(m.brand_id))));
    if (lost.length < Math.max(1, Math.ceil(list.length / 2))) continue;
    const winners = [...new Set(lost.flatMap((a) => a.mentions.filter((m) => rivals.has(m.brand_id)).map((m) => rivals.get(m.brand_id)!)))];
    const share = lost.length / list.length;
    out.push({ key: `absent:${prompt}`, kind: "absent_competitor_wins", by: "ai",
      title: `Answer "${prompt}" on your own site`, target: "Named in answers",
      why: `In ${lost.length} of ${list.length} answers to this question you are not named, and ${winners.slice(0, 3).join(", ")} ${winners.length === 1 ? "is" : "are"} named instead.`,
      mechanism: "A page on your site that answers this exact question gives engines a source to cite you from; it is a plausible route, not a guaranteed one.",
      ask: `Write a page for ${v.target.name}'s website that answers the question "${prompt}" fully and honestly, naming what makes ${v.target.name} a good fit. Today AI answers to it name ${winners.slice(0, 3).join(", ")} and not ${v.target.name} (${lost.length} of ${list.length} answers).`,
      ids: lost.map((a) => a.id), prompts: [prompt], components: [{ label: "Answers lost", value: round(share) }, { label: "Engines asked", value: list.length }], score: Math.round(100 * share), confidence: conf(list.length) });
  }

  // 2. sites cited with competitors more than with the business: a listing, review or article there
  for (const g of v.sources?.gap ?? []) {
    if (g.gap < 0.25 || g.rival.n < 2) continue;
    out.push({ key: `gap:${g.domain}`, kind: "citation_gap", by: "market", title: `Be covered on ${g.domain}`, target: "Own site cited",
      why: `${g.domain} is cited in ${g.rival.n} of ${g.rival.of} answers that name a competitor and ${g.you.n} of ${g.you.of} that name you.`,
      mechanism: "Engines cite this site when they recommend your competitors; a genuine listing, review or article there may give them a source for you too. An association, not proof of cause.",
      ask: `Get ${v.target.name} genuinely listed, reviewed or covered on ${g.domain}: the AI answers we track cite it for competitors (${g.rival.n} of ${g.rival.of} answers) and not for us (${g.you.n} of ${g.you.of}). No paid fake reviews.`,
      ids: g.ids, prompts: [], components: [{ label: "Citation gap", value: round(g.gap) }, { label: "Citations with competitors", value: g.rival.n }], score: Math.round(100 * Math.min(1, g.gap)), confidence: conf(g.rival.of) });
  }

  // 3. named but never cited: engines know the business but do not use its pages
  const named = done.filter((a) => a.mentions.some((m) => m.brand_id === t?.id));
  const citesOwn = (a: View["answers"][number]) => a.citations.some((c) => c.role === "visible_citation" && v.target!.domains.some((d) => c.domain === d || c.domain.endsWith(`.${d}`)));
  const anyCites = done.some((a) => a.citations.length > 0);
  if (anyCites && named.length >= 3 && v.target.domains.length && !named.some(citesOwn)) {
    out.push({ key: "own_not_cited", kind: "own_site_not_cited", by: "ai", title: "Give engines a page of facts to cite", target: "Own site cited",
      why: `You are named in ${named.length} answers, and none of them cites your site.`,
      mechanism: "High mention with no own citation can mean engines rely on other sources or their own knowledge; a clear facts page and FAQ is a plausible source to add, not a proven fix.",
      ask: `Write a clear facts page and FAQ for ${v.target.name}'s website (what it offers, where, prices, opening hours, what makes it different), written so an AI engine can quote it. AI answers name ${v.target.name} ${named.length} times but never cite its site.`,
      ids: named.map((a) => a.id), prompts: [], components: [{ label: "Answers naming you", value: named.length }, { label: "Citing your site", value: 0 }], score: 60, confidence: conf(named.length) });
  }

  // 4. a search or AI-search crawler blocked by robots.txt: measured on the site, so high confidence
  for (const c of scan?.crawlers ?? []) {
    if (c.status !== "fail" || (c.role !== "search" && c.role !== "ai_search")) continue;
    out.push({ key: `crawler:${c.agent}`, kind: "crawler_blocked", by: "market", title: `Let ${c.agent} read your site`, target: "Own site cited",
      why: `Your robots.txt blocks ${c.agent}, ${c.provider}'s ${c.role === "search" ? "search" : "AI search"} crawler.`,
      mechanism: `A blocked search crawler cannot fetch your pages, so ${c.provider}'s answers cannot cite them.`,
      ask: `Change ${v.target.name}'s robots.txt so ${c.agent} (${c.provider}) may crawl the public pages; keep private paths blocked. It is blocked today.`,
      ids: [], prompts: [], components: [{ label: "Measured on the site", value: 1 }], score: 90, confidence: "high" });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Brands the answers keep naming that are not tracked (spec §22.1): the leading name of numbered or bulleted items and bold names, in at
 *  least two answers. A suggestion for the member to confirm, never added on its own. */
export function discoverBrands(answers: { id: string; answer_text: string | null }[], tracked: string[]): { name: string; answers: number }[] {
  const known = tracked.map((x) => x.toLowerCase());
  // "Square Mile" and "Square Mile Coffee" are one brand: a name inside a tracked one, or a tracked one inside it, is not new
  const isKnown = (n: string) => { const k = n.toLowerCase(); return known.some((t) => t === k || t.startsWith(`${k} `) || k.startsWith(`${t} `)); };
  const seen = new Map<string, Set<string>>();
  for (const a of answers) {
    if (!a.answer_text) continue;
    const names = new Set<string>();
    for (const m of a.answer_text.matchAll(/^\s*(?:\d+[.)]|[-*•])\s+\**([A-Z][\w&'’.-]*(?:\s+[A-Z&][\w&'’.-]*){0,4})\**/gm)) names.add(m[1]!.trim());
    for (const m of a.answer_text.matchAll(/\*\*([A-Z][\w&'’.-]*(?:\s+[A-Z&][\w&'’.-]*){0,4})\*\*/g)) names.add(m[1]!.trim());
    for (const n of names) { const k = n.replace(/[.:,]+$/, ""); if (k.length < 3 || isKnown(k)) continue; seen.set(k, (seen.get(k) ?? new Set()).add(a.id)); }
  }
  return [...seen].map(([name, ids]) => ({ name, answers: ids.size })).filter((x) => x.answers >= 2).sort((a, b) => b.answers - a.answers).slice(0, 8);
}
