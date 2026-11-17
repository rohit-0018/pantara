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

let spent: { at: number; units: number } | null = null;

/** The last 24 hours of model calls, in input-token units, read at most once a minute. */
async function spentToday(): Promise<number> {
  if (spent && Date.now() - spent.at < 60_000) return spent.units;
  const r = await sql<{ units: string | null }>`select sum(input_tokens + ${OUTPUT_WEIGHT} * output_tokens)::text as units from engine_calls where adapter = 'claude' and created_at > now() - interval '24 hours'`.execute(db());
  spent = { at: Date.now(), units: Number(r.rows[0]?.units ?? 0) };
  return spent.units;
}

export function _resetSpendForTests() { spent = null; }

export async function anthropic(body: unknown, signal?: AbortSignal): Promise<Response> {
  const cap = env().ENGINE_DAILY_TOKENS;
  const own = ownKey(), k = modelKey();
  if (cap > 0 && !own) { // a company's own key spends its own credit, not Pantara's day (Jamie 2026-11-16)
    // a ledger we cannot read is not a reason to stop answering: the cap is a guard, the credit balance is the hard stop
    const units = await spentToday().catch((e) => { log.error({ err: String(e) }, "model spend unreadable"); return 0; });
    if (units >= cap) return new Response(JSON.stringify({ type: "error", error: { type: "rate_limit_error", message: `Pantara's daily model budget is spent (${units} of ${cap} units in 24 hours; ENGINE_DAILY_TOKENS)` } }), { status: 429 });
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
