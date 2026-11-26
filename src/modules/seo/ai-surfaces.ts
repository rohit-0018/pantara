// Where AI answers are collected (GEO spec §4.4, §9): each surface named for what it really is, an API with a search plugin, never the
// consumer app of the same name. ENGINE_VISIBILITY_MODELS lists them; unset, the Studio's own model list, else its chat model.
import { env } from "@/core/env";
import { modelChoices } from "@/core/engine/models";
import { collectionMethod } from "@/core/engine/observe";

export const AI_VIS_CALL = "ai_visibility";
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
