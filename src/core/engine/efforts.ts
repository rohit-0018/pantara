// The reasoning efforts each chat model accepts, read from OpenRouter's public model list (reasoning.supported_efforts) at most every
// six hours, so the menu offers only a model's own levels and the turn sends only one it takes (user 2026-12-09).
import { log } from "../log";
import { modelKey } from "./keys";
import { modelChoices, type ModelChoice } from "./models";
import { effortOf, effortFor, type Effort } from "./model-pick";

type Levels = Record<string, { efforts: Effort[]; def?: Effort }>;
const TTL_MS = 6 * 3600_000, RETRY_MS = 10 * 60_000, PICKER_WAIT_MS = 300;
let cache: { at: number; levels: Levels } | null = null;

/** supported_efforts null takes every gateway level; omitted, the model offers no choice; "none" and "minimal" are not offered. */
export function levelsFrom(list: unknown): Levels {
  const rows = (list as { data?: unknown })?.data;
  if (!Array.isArray(rows)) return {};
  const out: Levels = {};
  for (const m of rows as { id?: unknown; reasoning?: { supported_efforts?: unknown; default_effort?: unknown } }[]) {
    const r = m?.reasoning;
    if (typeof m?.id !== "string" || !r || !("supported_efforts" in r)) continue;
    const efforts = r.supported_efforts === null ? (["high", "medium", "low"] as Effort[]) : Array.isArray(r.supported_efforts) ? r.supported_efforts.flatMap((e) => effortOf(e) ?? []) : [];
    if (efforts.length) out[m.id] = { efforts, def: efforts.find((e) => e === r.default_effort) };
  }
  return out;
}

export async function effortLevels(): Promise<Levels> {
  if (!/openrouter\.ai/i.test(modelKey()?.base ?? "")) return {};
  if (cache && Date.now() - cache.at < TTL_MS) return cache.levels;
  try {
    const res = await fetch("https://openrouter.ai/api/v1/models", { redirect: "error", signal: AbortSignal.timeout(8_000) });
    if (!res.ok) throw new Error(`models ${res.status}`);
    cache = { at: Date.now(), levels: levelsFrom(await res.json()) };
  } catch (e) {
    log.warn({ err: String(e) }, "model efforts unreadable; the menu offers none until it reads");
    cache = { at: Date.now() - TTL_MS + RETRY_MS, levels: cache?.levels ?? {} };
  }
  return cache.levels;
}

/** The picker's models, each with the efforts it accepts. */
export async function pickerChoices(): Promise<ModelChoice[]> {
  // a page never waits on the models list: past PICKER_WAIT_MS it offers no efforts now, and the read fills the cache for the next (QA 15 Dec perf)
  const levels = await Promise.race([effortLevels(), new Promise<Levels>((r) => setTimeout(() => r({}), PICKER_WAIT_MS))]);
  return modelChoices().map((c) => (levels[c.id] ? { ...c, efforts: levels[c.id]!.efforts, ...(levels[c.id]!.def && { effortDefault: levels[c.id]!.def }) } : c));
}

/** The effort a turn sends: the one kept for this model, and only if the model takes it. */
export async function effortToSend(cookie: string | null | undefined, model: string | null | undefined): Promise<Effort | undefined> {
  const e = effortFor(cookie, model);
  return e && model && (await effortLevels())[model]?.efforts.includes(e) ? e : undefined;
}

export function _resetEffortsForTests() { cache = null; }
