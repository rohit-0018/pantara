// The deterministic floor: template first, refuse by name (ported from legacy:src/lib/cut/cutter.ts, with its tests).
import type { DecisionEngine, DecomposeRequest, DecomposeResult, CutTemplate } from "../ports/engine";
import { answerByRules } from "./answer-rules";
import { normaliseCut } from "./cut";
import { draftByRules } from "./draft";

export type Refusal = Extract<DecomposeResult, { outcome: "refused" }>;

const FLOOR = 2;
const PLAIN = new Set(["review", "ship", "production", "release", "launch", "round", "design", "app", "front", "interface", "dashboard", "ui", "website", "surface", "distribution", "exchange", "protocol", "chain", "equity", "seed", "token", "vault", "contract", "contracts"]);
const stem = (w: string) => w.replace(/(ed|ing|s|e)$/, "");
const ofTheTrade = (m: string) => !PLAIN.has(m);

function words(s: string): Set<string> {
  const raw = s.toLowerCase().match(/[a-z][a-z0-9-]{1,}/g) ?? [];
  const all = raw.flatMap((w) => (w.includes("-") ? [w, ...w.split("-")] : [w]));
  return new Set(all.flatMap((w) => [w, stem(w)]));
}

export type Hit = { t: CutTemplate; n: number; trade: number; coverage: number };

/** How much of a template the objective covers: a term of the trade weighs 1, a plain word 0.35, so "review" and "ship" alone never carry a cut. */
const weight = (m: string) => (ofTheTrade(m) ? 1 : 0.35);

/** Every template that fits, best first; the refusal names the nearest miss. */
export function fits(objective: string, templates: CutTemplate[]): Hit[] {
  const w = words(objective);
  return templates
    .map((t) => {
      const hit = t.matches.filter((m) => w.has(m) || w.has(stem(m)));
      const total = t.matches.reduce((a, m) => a + weight(m), 0) || 1;
      return { t, n: hit.length, trade: hit.filter(ofTheTrade).length, coverage: Math.round((hit.reduce((a, m) => a + weight(m), 0) / total) * 100) / 100 };
    })
    .filter((h) => h.n > 0)
    .sort((a, z) => z.coverage - a.coverage || z.n - a.n || z.t.confidence - a.t.confidence);
}

/**
 * The bar a template must clear (design/19 §The bar). "floor" is the prototype's: two terms, one of the trade — the rules engine has
 * nothing better, so a near fit beats a refusal. "strong" is what an engine with a model behind it asks: a quarter of the template's
 * weight, or three terms of the trade — so a wallet is not cut as an audit because "security" and "review" appeared.
 */
export type Bar = "floor" | "strong";
export function clears(h: Hit, bar: Bar): boolean {
  if (h.trade < 1) return false;
  return bar === "floor" ? h.n >= FLOOR : h.coverage >= 0.25 || h.trade >= 3;
}

/** Terms of the trade the objective names that belong to other templates and not to this one: a sentence that asks for an audit and a
 *  stablecoin's mainnet is two trades, and one template would drop half of it. */
export function strays(objective: string, h: Hit, templates: CutTemplate[]): string[] {
  const w = words(objective);
  const own = new Set(h.t.matches);
  return [...new Set(templates.filter((t) => t !== h.t).flatMap((t) => t.matches))].filter((m) => ofTheTrade(m) && !own.has(m) && (w.has(m) || w.has(stem(m))));
}

/** A written-up trade as the member reads it: its title, and who wrote it up when that was not the platform. */
const tradeWords = (t: CutTemplate) => `"${t.title}"${t.source !== "platform" ? `, written up by @${t.source}` : ""}`;

export function cutFromTemplates(req: DecomposeRequest, bar: Bar = "floor"): DecomposeResult | null {
  const near = fits(req.objective, req.templates);
  // with a model behind it, a template must also hold the sentence: other trades named at half its own weight or more go to the model
  const best = near.find((h) => clears(h, bar) && (bar === "floor" || strays(req.objective, h, req.templates).length * 2 < h.trade));
  if (!best) return null;
  const rows = normaliseCut(best.t.rows, req.registry);
  if (!rows.length) return null;
  return { outcome: "answered", path: "template", confidence: Math.round(best.t.confidence * (0.5 + best.coverage / 2) * 100) / 100, from: tradeWords(best.t), rows }; // the trade's title in words; its slug and match-term counts are not the member's business
}

/** A trade the member picked by name, its sentence unchanged: that template's cut, whatever the bar says about the words. */
export function cutFromNamedTemplate(req: DecomposeRequest, label: string): DecomposeResult | null {
  const t = req.templates.find((x) => x.label === label);
  if (!t || req.objective.trim() !== t.title.trim()) return null; // edited: the words decide, as for any sentence
  const rows = normaliseCut(t.rows, req.registry);
  if (!rows.length) return null;
  return { outcome: "answered", path: "template", confidence: t.confidence, from: `${tradeWords(t)}, picked by name`, rows, usage: { inputTokens: 0, outputTokens: 0, model: "templates" } };
}

export function refusal(objective: string, templates: CutTemplate[], near: Hit[], modelNote = "no model is configured"): Refusal {
  if (!templates.length) return { outcome: "refused", reason: `I cannot cut that. There are no trades written up at all, and ${modelNote}, so anything I returned would be invented.`, wouldPass: "Somebody has to write the first trade up: a template is something an operator writes once." };
  const closest = near[0];
  const titles = templates.slice(0, 5).map((t) => t.title);
  return {
    outcome: "refused",
    reason: closest
      ? `I cannot cut that. It touches "${closest.t.title}" on ${closest.n === 1 ? "one word" : `${closest.n} words`}, which is not enough to say it is the same trade, and ${modelNote}.`
      : `I cannot cut that. Nothing in the written-up trades matches it, and ${modelNote}; a guess would be worse than no answer.`,
    wouldPass: `${templates.length} ${templates.length === 1 ? "trade has" : "trades have"} been written up: ${titles.join(" · ")}. Say which of those it is in the words of the work, or ask an operator to write yours up.`,
  };
}

export const rulesEngine: DecisionEngine = {
  name: "rules",
  async decompose(req) {
    const fromTemplates = cutFromTemplates(req);
    if (fromTemplates) return { ...fromTemplates, usage: { inputTokens: 0, outputTokens: 0, model: "templates" } }; // the same name whichever adapter served it
    return refusal(req.objective, req.templates, fits(req.objective, req.templates));
  },
  answer: answerByRules,
  async draftJob(req) { return draftByRules(req); },
};
