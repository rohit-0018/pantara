// The models a member may pick in the Studio, each with its credit weight (Kirill 2026-11-16): ENGINE_MODEL_CHOICES "id|Label|times,…"; unset, no picker.
// A fourth field makes a model private (Kirill 2026-11-28: "public models + private models", NEAR/Phala TEE): "z-ai/glm-5.3-flash|GLM 5.3
// Flash|0.5|near-ai" sends every request for it only to that OpenRouter provider (several with "+"), with zero data retention and no
// training on it (providerOf). Through OpenRouter this is the provider's sealed hardware and a no-logging route, not attestation we check.
import { env } from "@/core/env";

export type ModelChoice = { id: string; label: string; times: number; /** the only providers it runs on: a private model */ only?: string[] };
export { MODEL_COOKIE } from "./model-pick";

export function modelChoices(): ModelChoice[] {
  return env().ENGINE_MODEL_CHOICES.split(",").map((s) => s.trim()).filter(Boolean).flatMap((s) => {
    const [id, label, times, only] = s.split("|").map((x) => x?.trim() ?? "");
    const t = Number(times || 1);
    const providers = (only ?? "").split("+").map((x) => x.trim().toLowerCase()).filter((x) => /^[a-z0-9-]{2,40}$/.test(x));
    return id && Number.isFinite(t) && t > 0 ? [{ id, label: label || id, times: t, ...(providers.length && { only: providers }) }] : [];
  });
}

/** Only a model on the list is ever used: none picked, or one no longer listed, is the list's first; no list, none (ENGINE_MODEL*). */
export const pickModel = (id: unknown): ModelChoice | null => { const all = modelChoices(); return all.find((c) => c.id === id) ?? all[0] ?? null; };

/** OpenRouter's routing for a private model (the list's fourth field): only its providers, no fallback elsewhere, zero data retention, no
 *  training. Nothing for any other model, which routes as OpenRouter chooses. */
export function providerOf(model: string): { provider: { only: string[]; allow_fallbacks: false; zdr: true; data_collection: "deny" } } | Record<string, never> {
  const c = modelChoices().find((x) => x.id === model);
  return c?.only ? { provider: { only: c.only, allow_fallbacks: false, zdr: true, data_collection: "deny" } } : {};
}
