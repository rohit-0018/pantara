// The models a member may pick in the Studio, each with its credit weight (Kirill 2026-11-16): ENGINE_MODEL_CHOICES "id|Label|times,…"; unset, no picker.
// A fourth field makes a model private (Kirill 2026-11-28: "public models + private models", NEAR/Phala TEE): "z-ai/glm-5.3-flash|GLM 5.3
// Flash|0.5|near-ai" sends every request for it only to that OpenRouter provider (several with "+"), with zero data retention and no
// training on it (providerOf). Through OpenRouter this is the provider's sealed hardware and a no-logging route, not attestation we check.
import { env } from "@/core/env";
import { recommend, type PieceForm, type Effort } from "./model-pick";

export type ModelChoice = { id: string; label: string; times: number; /** the only providers it runs on: a private model */ only?: string[];
  /** the reasoning efforts it accepts, highest first, and its default (OpenRouter's model list); none, no effort choice */ efforts?: Effort[]; effortDefault?: Effort };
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

/** The model a piece is made with (client 2026-12-02): with Best quality on, a website or design takes its form's recommended model; otherwise
 *  the picked one. No list, or the company's own key paying, is null: the server's own piece model, as before. */
export function pieceModel(a: { form: PieceForm | null; picked: unknown; best: boolean; own: boolean }): { made: ModelChoice; rec: ModelChoice | null; why: string | null; picked: ModelChoice } | null {
  const all = modelChoices();
  const picked = pickModel(a.picked);
  if (a.own || !picked || !a.form) return null;
  const r = recommend(a.form, all);
  return { made: a.best && r && (a.form === "website" || a.form === "design") ? r.choice : picked, rec: r?.choice ?? null, why: r?.why ?? null, picked };
}
/** A listed model's credit weight; one no longer listed weighs 1. */
export const timesOf = (id: string | null | undefined): number => (id && modelChoices().find((c) => c.id === id)?.times) || 1;
/** The Best quality switch's state for the picker; unset (no switch) with fewer than two models, where it changes nothing. */
export const bestSwitch = (on: boolean | undefined): boolean | undefined => (modelChoices().length > 1 ? on !== false : undefined);
