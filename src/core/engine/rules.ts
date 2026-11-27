// The deterministic floor: template first, refuse by name (ported from legacy:src/lib/cut/cutter.ts, with its tests).
import type { DecisionEngine, DecomposeRequest, DecomposeResult, CutTemplate, CutBasis } from "../ports/engine";
import { answerByRules } from "./answer-rules";
import { tailor } from "./tailor";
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

const STOP = new Set(["want", "with", "from", "into", "that", "this", "them", "their", "they", "have", "need", "some", "make", "made", "about", "would", "like", "also", "for", "and", "the", "our", "out", "get", "set", "our", "its", "who", "what", "when", "will", "can", "all", "any", "under", "over", "full", "new", "help", "plan"]);
/** With a model behind it, a template must hold the WHOLE objective: half its content words at least are the template's own (QA 2026-11-08:
 *  a cafe with a kitchen, seating and an equity raise was cut as the raise template alone). */
export const WHOLE = 0.5;
export function covers(objective: string, t: CutTemplate): number {
  const own = words([t.title, ...t.matches, ...t.rows.map((r) => `${r.title} ${r.scope ?? ""}`)].join(" "));
  const content = [...new Set((objective.toLowerCase().match(/[a-z][a-z-]{2,}/g) ?? []).filter((w) => !STOP.has(w)))];
  if (!content.length) return 1;
  return content.filter((w) => own.has(w) || own.has(stem(w))).length / content.length;
}

/** A written-up trade as the member reads it: its title, and who wrote it up when that was not the platform. */
const tradeWords = (t: CutTemplate) => `"${t.title}"${t.source !== "platform" ? `, written up by @${t.source}` : ""}`;

/** What a template plan rests on: the trade it follows, and, when the member answered questions, that it was not fitted to them (QA 2026-11-14). */
function tradeBasis(t: CutTemplate, req: DecomposeRequest, named: boolean): CutBasis {
  return { summary: `This plan follows the written-up trade ${tradeWords(t)}${named ? ", which you picked" : ""}: the same jobs every time.`, answers: [],
    assumptions: req.brief?.length ? [{ about: "Your answers", assumed: "The jobs are the written-up trade's, not fitted to the answers you gave.", change: "Ask me to cut it again from your answers.", rows: [] }] : [], leftOut: [] };
}

export function cutFromTemplates(req: DecomposeRequest, bar: Bar = "floor"): DecomposeResult | null {
  const near = fits(req.objective, req.templates);
  // with a model behind it, a template must also hold the sentence: other trades named at half its own weight or more go to the model
  const best = near.find((h) => clears(h, bar) && (bar === "floor" || (strays(req.objective, h, req.templates).length * 2 < h.trade && covers(req.objective, h.t) >= WHOLE)));
  if (!best) return null;
  const rows = normaliseCut(best.t.rows, req.registry);
  if (!rows.length) return null;
  return { outcome: "answered", path: "template", confidence: Math.round(best.t.confidence * (0.5 + best.coverage / 2) * 100) / 100, from: tradeWords(best.t), rows, label: best.t.label, basis: tradeBasis(best.t, req, false) }; // the trade's title in words; its slug and match-term counts are not the member's business
}

/** A trade the member picked by name, its sentence unchanged: that template's cut, whatever the bar says about the words. */
export function cutFromNamedTemplate(req: DecomposeRequest, label: string, answers?: Record<string, unknown> | null): DecomposeResult | null {
  const t = req.templates.find((x) => x.label === label);
  // answered through the template's own questions (design/32): its rows, fitted to the answers, whatever the objective's words; otherwise
  // only its exact title takes it as written, and edited words decide as for any sentence
  if (!t || (!answers && req.objective.trim() !== t.title.trim())) return null;
  const rows = answers ? tailor(t.rows, t.questions ?? [], answers, req.registry) : normaliseCut(t.rows, req.registry);
  if (!rows.length) return null;
  return { outcome: "answered", path: "template", confidence: t.confidence, from: `${tradeWords(t)}, picked by name`, rows, usage: { inputTokens: 0, outputTokens: 0, model: "templates" }, label: t.label, basis: tradeBasis(t, req, true) };
}

/** A refusal in words a business owner reads without a glossary (26 C-5: "the registry has no types… it cannot be cut here"): what Pantara
 *  cannot do with the sentence, why in one clause, and what to do instead. `why` is the engine's own plain sentence when it has one, its own "Pantara cannot break this down because" taken off (S2). */
export function refusal(objective: string, templates: CutTemplate[], near: Hit[], why?: string, fields: { id: string; name: string }[] = []): Refusal {
  const scope = fields.length ? ` Pantara can break down work in ${fields.length} field${fields.length === 1 ? "" : "s"} so far: ${fields.slice(0, 12).map((f) => f.name).join(", ")}.` : "";
  const instead = "You can still post it yourself as a single job (Post a job) and price it as you would quote.";
  if (!templates.length) return { outcome: "refused", reason: `Pantara cannot break this into jobs yet: no kind of work has been set up for it, and it will not guess.${scope}`, wouldPass: instead };
  const closest = near[0];
  const titles = templates.slice(0, 5).map((t) => t.title);
  return {
    outcome: "refused",
    reason: why ? `Pantara cannot break this into jobs: ${why.replace(/^(pantara|we|i) (cannot|can't|can not) (break|cut) (this|it)( down| into jobs)?( because|:|,)?\s*/i, "").replace(/^[A-Z]/, (c) => c.toLowerCase()).replace(/[.\s]+$/, "")}.${scope}`
      : closest
        ? `Pantara cannot break this into jobs on its own. The nearest kind of work set up here, "${closest.t.title}", shares only ${closest.n === 1 ? "one word" : `${closest.n} words`} with what you wrote, which is not enough to be sure it is the same work, and it will not guess.${scope}`
        : `Pantara cannot break this into jobs on its own: it does not match any kind of work set up here, and it will not guess.${scope}`,
    wouldPass: `${instead} Or describe it in the words of one of the ${templates.length} kind${templates.length === 1 ? "" : "s"} of work set up so far: ${titles.join(" · ")}.`,
  };
}

export const rulesEngine: DecisionEngine = {
  name: "rules",
  async decompose(req) {
    const fromTemplates = cutFromTemplates(req);
    if (fromTemplates) return { ...fromTemplates, usage: { inputTokens: 0, outputTokens: 0, model: "templates" } }; // the same name whichever adapter served it
    return refusal(req.objective, req.templates, fits(req.objective, req.templates), undefined, req.fields);
  },
  answer: answerByRules,
  async draftJob(req) { return draftByRules(req); },
};
