// The AI answer classifier (GEO spec §14, §15.14, §32 layer 2): a cheap model reads one answer and says, for each tracked brand, whether
// it is named, its recommendation rank and strength, and its tone, each with a quote from the answer as evidence. Strict JSON by schema.
// The seo module validates every item against the answer (layer 3) before anything counts.
import { modelFor } from "./routing";
import type { AssessRequest, AssessResult, Strength, Tone, AssessClaim } from "../ports/engine";
import { anthropic, billedInput } from "./anthropic";
import { modelKey } from "./keys";
import { modelError, isUnavailable } from "./unavailable";

export const ASSESS_VERSION = "llm-2"; // llm-2: claims about the business, checked against its facts (G8)
const STRENGTHS: Strength[] = ["primary_recommendation", "strong_recommendation", "alternative", "neutral_information", "caution", "negative_recommendation", "not_recommended", "not_applicable"];
const TONES: Tone[] = ["positive", "mixed_positive", "neutral", "mixed_negative", "negative", "not_applicable", "uncertain"];
export const CLAIM_TOPICS = ["price", "quality", "reliability", "service", "features", "availability", "location", "hours", "sustainability", "safety", "specs", "positioning", "other"];
export const ACCURACY = ["accurate", "outdated", "incomplete", "incorrect", "unsupported", "subjective", "cannot_verify"];
const SCHEMA = {
  type: "object", additionalProperties: false, required: ["brands", "claims"],
  properties: { claims: { type: "array", maxItems: 12, items: { type: "object", additionalProperties: false, required: ["topic", "claim", "evidence", "accuracy"],
    properties: { topic: { type: "string", enum: CLAIM_TOPICS }, claim: { type: "string" }, evidence: { type: "string" }, accuracy: { type: "string", enum: ACCURACY } } } },
    brands: { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "present", "recommendation_rank", "recommendation_strength", "brand_tone", "recommendation_tone", "evidence"],
    properties: { id: { type: "string" }, present: { type: "boolean" }, recommendation_rank: { type: ["integer", "null"] }, recommendation_strength: { type: "string", enum: STRENGTHS },
      brand_tone: { type: "string", enum: TONES }, recommendation_tone: { type: "string", enum: TONES }, evidence: { type: "string" } } } } },
};

export async function assessWithClaude(req: AssessRequest): Promise<AssessResult> {
  if (!modelKey()) return { outcome: "error", reason: "no-model" };
  const model = modelFor("assess");
  const list = req.brands.map((b) => `- id ${b.id}: ${b.name}${b.aliases.length ? ` (also: ${b.aliases.join(", ")})` : ""}`).join("\n");
  const res = await anthropic({ model, max_tokens: 1500, output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    system: [
      "You classify one AI assistant's answer for a brand-visibility measurement. Judge only from the answer's text.",
      "For EVERY brand listed, return one item with its id. present: the answer names that brand (not a different company with a similar word: judge by context).",
      "recommendation_rank: its place among the brands the answer recommends, 1 for the first recommended; null when the answer recommends nothing or does not recommend this brand.",
      "recommendation_strength: primary_recommendation (the answer's top pick), strong_recommendation, alternative (one option among others), neutral_information (described, not recommended), caution, negative_recommendation, not_recommended, or not_applicable when absent.",
      "brand_tone: how the answer speaks about the brand itself; recommendation_tone: how it speaks of choosing it. Both not_applicable when the brand is absent; uncertain when you cannot tell.",
      "evidence: copy the exact words from the answer (a short span, under 200 characters) that support your judgement; empty when the brand is absent. Never paraphrase.",
      `claims: the factual or evaluative statements the answer makes about ${req.brands.find((b) => b.id === req.targetId)?.name ?? "the first brand"} only (its price, quality, service, opening hours, location, features…), at most 12. Each: its topic, the claim in a short plain sentence, the exact words from the answer as evidence, and its accuracy against the business's facts below: accurate, outdated, incomplete, incorrect, unsupported (the facts say nothing to back it), subjective (an opinion), or cannot_verify (no facts given on it). Never mark accurate or incorrect without a fact that says so. No claims when the brand is absent.`,
    ].join("\n"),
    messages: [{ role: "user", content: `Brands:\n${list}\n\nThe business's own facts${req.facts ? `:\n<facts>\n${req.facts.slice(0, 4000)}\n</facts>` : ": none given (so no claim can be accurate or incorrect)."}\n\nThe question asked: ${req.prompt.slice(0, 500)}\n\nThe answer:\n<answer>\n${req.answer.slice(0, 24_000)}\n</answer>` }] }, req.signal, { background: true });
  if (!res.ok) { const e = await modelError(res); return { outcome: "error", reason: isUnavailable(e) ? "no-model" : `http_${res.status}` }; }
  const body = (await res.json()) as { content?: { type: string; text?: string }[]; usage?: Parameters<typeof billedInput>[0] & { output_tokens?: number } };
  const usage = { inputTokens: billedInput(body.usage), outputTokens: body.usage?.output_tokens ?? 0, model };
  try {
    const j = JSON.parse((body.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("")) as { brands?: Record<string, unknown>[]; claims?: Record<string, unknown>[] };
    const claims: AssessClaim[] = (j.claims ?? []).map((c) => ({ topic: CLAIM_TOPICS.includes(String(c.topic)) ? String(c.topic) : "other", claim: String(c.claim ?? "").slice(0, 300), evidence: String(c.evidence ?? "").slice(0, 400), accuracy: ACCURACY.includes(String(c.accuracy)) ? String(c.accuracy) : "cannot_verify" })).filter((c) => c.claim && c.evidence);
    const items = (j.brands ?? []).map((b) => ({ brandId: String(b.id ?? ""), present: b.present === true, rank: typeof b.recommendation_rank === "number" ? Math.trunc(b.recommendation_rank) : null,
      strength: (STRENGTHS.includes(b.recommendation_strength as Strength) ? b.recommendation_strength : "not_applicable") as Strength,
      brandTone: (TONES.includes(b.brand_tone as Tone) ? b.brand_tone : "uncertain") as Tone, recTone: (TONES.includes(b.recommendation_tone as Tone) ? b.recommendation_tone : "uncertain") as Tone,
      evidence: String(b.evidence ?? "").slice(0, 400) }));
    return { outcome: "answered", items, claims, version: `${ASSESS_VERSION}:${model}`, usage };
  } catch { return { outcome: "error", reason: "bad-json", usage }; }
}
