// Every request to the Messages API goes through here (2026-10-27: the key's credit ran out). A day's spend past ENGINE_DAILY_TOKENS answers
// as the API does when it is out of reach (a 429), so every caller falls to its rules exactly as with no credit, and Faults says so.
import { sql } from "kysely";
import { db } from "../db/client";
import { env } from "../env";
import { log } from "../log";
import { modelKey, ownKey } from "./keys";

/** Output costs about five times input on every current model. */
export const OUTPUT_WEIGHT = 5;

/** A response's input as billed: a cache write costs 1.25 times an input token, a cache read a tenth (engine_calls.input_tokens). */
export function billedInput(u?: { input_tokens?: number; cache_creation_input_tokens?: number; cache_read_input_tokens?: number }): number {
  return (u?.input_tokens ?? 0) + Math.ceil((u?.cache_creation_input_tokens ?? 0) * 1.25) + Math.ceil((u?.cache_read_input_tokens ?? 0) / 10);
}

let spent: { at: number; units: number; calls: { at: Date; units: number }[] } | null = null;

/** The last 24 hours of model calls, in input-token units, read at most once a minute, with each call's share for when the day frees up. */
async function spentToday(): Promise<{ units: number; calls: { at: Date; units: number }[] }> {
  if (spent && Date.now() - spent.at < 60_000) return spent;
  const r = await sql<{ at: Date; units: string }>`select date_trunc('minute', created_at) as at, sum(input_tokens + ${OUTPUT_WEIGHT} * output_tokens)::text as units from engine_calls
    where adapter = 'claude' and created_at > now() - interval '24 hours' group by 1 order by 1`.execute(db());
  const calls = r.rows.map((x) => ({ at: new Date(x.at), units: Number(x.units) }));
  spent = { at: Date.now(), units: calls.reduce((t, c) => t + c.units, 0), calls };
  return spent;
}

export function _resetSpendForTests() { spent = null; warnedAt = 0; }

/** When the rolling day is back under `limit`: the oldest calls leave the window 24 hours after they were made. */
export function freesAt(calls: { at: Date; units: number }[], units: number, limit: number): Date | null {
  let left = units;
  for (const c of calls) { left -= c.units; if (left < limit) return new Date(c.at.getTime() + 86_400_000 + 60_000); }
  return null;
}

/** Background work (AI-answer runs, their readings, suggestions, scans) stops at this share of the day, so the last of it is kept for the
 *  member in a conversation (user 2026-11-29: a day's GEO runs spent the budget and every Studio turn fell to the rules). */
export const BACKGROUND_SHARE = 0.8;
let warnedAt = 0;
/** The day's budget, said as the API would: a 429 whose message carries when it frees up (`frees_at`), so a turn can say so in words. */
export const BUDGET_SPENT = "daily_budget_spent";

export async function anthropic(body: unknown, signal?: AbortSignal, o: { /** work no member is waiting on in a conversation */ background?: boolean } = {}): Promise<Response> {
  const cap = env().ENGINE_DAILY_TOKENS;
  const own = ownKey(), k = modelKey();
  if (cap > 0 && !own) { // a company's own key spends its own credit, not Pantara's day (Jamie 2026-11-16)
    // a ledger we cannot read is not a reason to stop answering: the cap is a guard, the credit balance is the hard stop
    const day = await spentToday().catch((e) => { log.error({ err: String(e) }, "model spend unreadable"); return { units: 0, calls: [] }; });
    const limit = o.background ? Math.floor(cap * BACKGROUND_SHARE) : cap;
    if (day.units >= cap * BACKGROUND_SHARE && Date.now() - warnedAt > 3600_000) { // told before anyone is turned away, at most once an hour
      warnedAt = Date.now();
      void import("../faults").then((f) => f.recordFault({ route: "engine.budget", message: `Pantara has used ${Math.round((100 * day.units) / cap)}% of its daily model budget (${day.units} of ${cap} units, ENGINE_DAILY_TOKENS). Background work stops at ${Math.round(BACKGROUND_SHARE * 100)}%; conversations stop at 100%.` })).catch(() => {});
    }
    if (day.units >= limit) {
      const at = freesAt(day.calls, day.units, limit);
      return new Response(JSON.stringify({ type: "error", error: { type: "rate_limit_error", code: BUDGET_SPENT, frees_at: at?.toISOString() ?? null, message: `Pantara's daily model budget is spent (${day.units} of ${limit} units in 24 hours${o.background ? ", background share" : ""}; ENGINE_DAILY_TOKENS)` } }), { status: 429 });
    }
  }
  const base = k?.base; // OpenRouter (env.ts) reads the key as a bearer token
  return fetch(`${(base ?? "https://api.anthropic.com").replace(/\/$/, "")}/v1/messages`, {
    method: "POST", signal, redirect: "error",
    headers: { "x-api-key": k?.key ?? "", ...(base ? { authorization: `Bearer ${k?.key ?? ""}` } : {}), "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify(own?.model ? { ...(body as object), model: own.model } : body),
  });
}

/** The conversation so far is cached too: each round of a tool loop then re-reads it at a tenth of the price instead of paying for it again. */
export function cacheTail<M extends { role: string; content: unknown }>(messages: M[]): M[] {
  if (!messages.length) return messages;
  const last = messages[messages.length - 1]!;
  const blocks = typeof last.content === "string" ? [{ type: "text", text: last.content }] : [...(last.content as Record<string, unknown>[])];
  if (!blocks.length) return messages;
  blocks[blocks.length - 1] = { ...blocks[blocks.length - 1], cache_control: { type: "ephemeral" } };
  return [...messages.slice(0, -1), { ...last, content: blocks }];
}
