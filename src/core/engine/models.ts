// The models a member may pick in the Studio, each with its credit weight (Kirill 2026-11-16): ENGINE_MODEL_CHOICES "id|Label|times,…"; unset, no picker.
import { env } from "@/core/env";

export type ModelChoice = { id: string; label: string; times: number };
export { MODEL_COOKIE } from "./model-pick";

export function modelChoices(): ModelChoice[] {
  return env().ENGINE_MODEL_CHOICES.split(",").map((s) => s.trim()).filter(Boolean).flatMap((s) => {
    const [id, label, times] = s.split("|").map((x) => x?.trim() ?? "");
    const t = Number(times || 1);
    return id && Number.isFinite(t) && t > 0 ? [{ id, label: label || id, times: t }] : [];
  });
}

/** Only a model on the list is ever used: none picked, or one no longer listed, is the list's first; no list, none (ENGINE_MODEL*). */
export const pickModel = (id: unknown): ModelChoice | null => { const all = modelChoices(); return all.find((c) => c.id === id) ?? all[0] ?? null; };
