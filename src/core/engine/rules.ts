// The deterministic floor: template first, refuse by name (ported from legacy:src/lib/cut/cutter.ts, with its tests).
import type { DecisionEngine, DecomposeRequest, DecomposeResult, CutTemplate } from "../ports/engine";
import { answerByRules } from "./answer-rules";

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

export type Hit = { t: CutTemplate; n: number; trade: number };

/** Every template that fits, best first; the refusal names the nearest miss. */
export function fits(objective: string, templates: CutTemplate[]): Hit[] {
  const w = words(objective);
  return templates
    .map((t) => { const hit = t.matches.filter((m) => w.has(m) || w.has(stem(m))); return { t, n: hit.length, trade: hit.filter(ofTheTrade).length }; })
    .filter((h) => h.n > 0)
    .sort((a, z) => z.n - a.n || z.t.confidence - a.t.confidence);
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

export function cutFromTemplates(req: DecomposeRequest): DecomposeResult | null {
  const near = fits(req.objective, req.templates);
  const best = near[0];
  if (best && best.n >= FLOOR && best.trade >= 1) {
    const known = new Set(req.registry.filter((r) => r.active).map((r) => r.code));
    const rows = best.t.rows.filter((r) => known.has(r.typeCode) || r.gap);
    return { outcome: "answered", path: "template", confidence: best.t.confidence, from: best.t.source !== "platform" ? `${best.t.label} · ${best.n} of ${best.t.matches.length} terms · written up by @${best.t.source}` : `${best.t.label} · ${best.n} of ${best.t.matches.length} terms`, rows };
  }
  return null;
}

export const rulesEngine: DecisionEngine = {
  name: "rules",
  async decompose(req) {
    const fromTemplates = cutFromTemplates(req);
    if (fromTemplates) return { ...fromTemplates, usage: { inputTokens: 0, outputTokens: 0, model: "templates" } }; // the same name whichever adapter served it
    return refusal(req.objective, req.templates, fits(req.objective, req.templates));
  },
  answer: answerByRules,
};
