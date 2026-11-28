// Where AI answers are collected (GEO spec §4.4, §9): each model's API with web search, named as such (ENGINE_VISIBILITY_MODELS).
import { env } from "@/core/env";
import { modelChoices } from "@/core/engine/models";
import { collectionMethod } from "@/core/engine/observe";

export const AI_VIS_CALL = "ai_visibility";
/** The classifier pass on each answer: unpriced for now (owner 2026-11-28: credits decided later). */
export const AI_ASSESS_CALL = "ai_visibility_assess";
/** suggested customer questions (ai-suggest.ts): no price row yet, so free until one is set */
export const AI_SUGGEST_CALL = "ai_visibility_suggest";
export const MAX_PROMPTS = 25;
export type Surface = { name: string; provider: string; model: string; type: "api"; method: string; cites: boolean; label: string };

export function surfaces(): Surface[] {
  const listed = env().ENGINE_VISIBILITY_MODELS.split(",").map((s) => s.trim()).filter(Boolean);
  const models = listed.length ? listed : modelChoices().map((c) => c.id);
  const all = models.length ? models : [env().ENGINE_MODEL_CHAT];
  const method = collectionMethod();
  return [...new Set(all)].slice(0, 4).map((model) => {
    const provider = model.includes("/") ? model.split("/")[0]! : "anthropic";
    return { name: `${model}+web`, provider, model, type: "api", method, cites: true, label: `${model} · API with web search${method.startsWith("openrouter") ? " via OpenRouter" : ""}` };
  });
}
