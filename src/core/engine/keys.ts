// A company's own model key (0085, Jamie 2026-11-16): a model call made for it runs with its key, base and default model, not Pantara's.
import { AsyncLocalStorage } from "node:async_hooks";
import { db, type Tx, type Db } from "../db/client";
import { env } from "../env";
import { openSecret } from "../secret";
import { log } from "../log";

export type ModelKey = { key: string; base?: string; model?: string };
export const PROVIDER_BASE = { openrouter: "https://openrouter.ai/api", anthropic: undefined } as const;

const scope = new AsyncLocalStorage<ModelKey>();
export const withKey = <T>(k: ModelKey, fn: () => T): T => scope.run(k, fn);
/** The company's own key when the call runs under one, else null. */
export const ownKey = (): ModelKey | null => scope.getStore() ?? null;
/** The key a model call uses: the company's own, else Pantara's; null, no model is set up. */
export const modelKey = (): ModelKey | null => ownKey() ?? (env().ANTHROPIC_API_KEY ? { key: env().ANTHROPIC_API_KEY!, base: env().ANTHROPIC_BASE_URL } : null);

/** Whether the company has its own key, read without opening it: its AI takes no Pantara credits (user 2026-11-17). */
export const hasOwnKey = async (q: Tx | Db, companyId: string): Promise<boolean> =>
  !!(await q.selectFrom("company_model_keys").select("company_id").where("company_id", "=", companyId).executeTakeFirst());
export async function companyKey(companyId: string): Promise<ModelKey | null> {
  const r = await db().selectFrom("company_model_keys").select(["provider", "key_enc", "model"]).where("company_id", "=", companyId).executeTakeFirst();
  const key = r ? openSecret(r.key_enc) : null;
  if (r && !key) log.error({ companyId }, "company model key unreadable; Pantara's key used"); // APP_KEY changed since it was saved
  return r && key ? { key, base: PROVIDER_BASE[r.provider as keyof typeof PROVIDER_BASE], model: r.model ?? undefined } : null;
}

/** A free call that only a working key answers: OpenRouter's key info, Anthropic's model list. Only 401/403 (and 402, no credit) say the key is wrong. */
export async function keyWorks(provider: keyof typeof PROVIDER_BASE, key: string): Promise<"ok" | "refused" | "no-credit" | "unreachable"> {
  const res = provider === "openrouter"
    ? await fetch("https://openrouter.ai/api/v1/key", { headers: { authorization: `Bearer ${key}` }, redirect: "error", signal: AbortSignal.timeout(10_000) })
    : await fetch("https://api.anthropic.com/v1/models", { headers: { "x-api-key": key, "anthropic-version": "2023-06-01" }, redirect: "error", signal: AbortSignal.timeout(10_000) });
  return res.ok ? "ok" : res.status === 401 || res.status === 403 ? "refused" : res.status === 402 ? "no-credit" : "unreachable";
}
