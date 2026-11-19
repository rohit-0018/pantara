// A company's own model key (0085, Jamie 2026-11-16): its model calls run with its key, base and default model, not Pantara's.
import { AsyncLocalStorage } from "node:async_hooks";
import { db, type Tx, type Db } from "../db/client";
import { env } from "../env";
import { openSecret } from "../secret";
import { log } from "../log";

export type ModelKey = { key: string; base?: string; model?: string };
export const PROVIDER_BASE = { openrouter: "https://openrouter.ai/api", anthropic: undefined } as const;

/** What a member reads when the company's own key failed, wherever Pantara AI answered or made nothing. */
export const OWN_KEY_FAILED = "Your company's own model key did not answer: it was refused, is out of credit, names a model its provider does not have, or the provider is busy.";
export const OWN_KEY_CHECK = "An owner can check the key in Settings → Your own model key.";

const scope = new AsyncLocalStorage<ModelKey>();
const toldUnreadable = new Set<string>();
export const withKey = <T>(k: ModelKey, fn: () => T): T => scope.run(k, fn);
export const ownKey = (): ModelKey | null => scope.getStore() ?? null;
/** The company's own key, else Pantara's; null when no model is set up. */
export const modelKey = (): ModelKey | null => ownKey() ?? (env().ANTHROPIC_API_KEY ? { key: env().ANTHROPIC_API_KEY!, base: env().ANTHROPIC_BASE_URL } : null);

/** A key that will not open (APP_KEY changed) is no key: priced, charged and called as Pantara's (review 2026-11-17). */
export async function companyKey(companyId: string, q: Tx | Db = db()): Promise<ModelKey | null> {
  const r = await q.selectFrom("company_model_keys").select(["provider", "key_enc", "model"]).where("company_id", "=", companyId).executeTakeFirst();
  const key = r ? openSecret(r.key_enc) : null;
  if (r && !key && !toldUnreadable.has(companyId)) { toldUnreadable.add(companyId); log.error({ companyId }, "company model key unreadable; counted as no own key"); }
  if (key) toldUnreadable.delete(companyId); // a key that opens again is told again if it breaks later (review 2026-11-17)
  return r && key ? { key, base: PROVIDER_BASE[r.provider as keyof typeof PROVIDER_BASE], model: r.model } : null;
}
export const hasOwnKey = async (q: Tx | Db, companyId: string): Promise<boolean> => !!(await companyKey(companyId, q));

const get = (url: string, headers: Record<string, string>) => fetch(url, { headers, redirect: "error", signal: AbortSignal.timeout(10_000) });
const ANTHROPIC_HEADERS = (key: string) => ({ "x-api-key": key, "anthropic-version": "2023-06-01" });

/** A free call that only a working key answers: OpenRouter's key info, Anthropic's model list. Only 401/403 (and 402, no credit) say the key is wrong. */
export async function keyWorks(provider: keyof typeof PROVIDER_BASE, key: string): Promise<"ok" | "refused" | "no-credit" | "unreachable"> {
  const res = provider === "openrouter" ? await get("https://openrouter.ai/api/v1/key", { authorization: `Bearer ${key}` }) : await get("https://api.anthropic.com/v1/models", ANTHROPIC_HEADERS(key));
  return res.ok ? "ok" : res.status === 401 || res.status === 403 ? "refused" : res.status === 402 ? "no-credit" : "unreachable";
}

/** Whether the provider has that model, by its free model list (review 2026-11-17). */
export async function modelKnown(provider: keyof typeof PROVIDER_BASE, key: string, model: string): Promise<"ok" | "unknown" | "unreachable"> {
  if (provider === "anthropic") {
    const res = await get(`https://api.anthropic.com/v1/models/${encodeURIComponent(model)}`, ANTHROPIC_HEADERS(key));
    return res.ok ? "ok" : res.status === 404 || res.status === 400 ? "unknown" : "unreachable";
  }
  const res = await get("https://openrouter.ai/api/v1/models", {});
  if (!res.ok) return "unreachable";
  const list = (await res.json().catch(() => null)) as { data?: { id?: unknown }[] } | null;
  if (!Array.isArray(list?.data)) return "unreachable";
  return list.data.some((m) => m.id === model) ? "ok" : "unknown";
}
