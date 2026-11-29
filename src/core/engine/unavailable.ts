// The model cannot be reached for a reason no retry this second fixes: the account is out of credit, the key is refused, the API is
// overloaded or down (2026-10-27 prod: "Your credit balance is too low" made every Studio turn "No answer was reached"). Each caller then
// answers through its rules instead, as with no key, and an operator is told once an hour in Faults.
import { ownKey } from "./keys";
import { recordFault } from "../faults";
import { log } from "../log";

export class ModelUnavailable extends Error {
  constructor(readonly status: number, readonly why: string) { super(`anthropic ${status}: ${why}`); }
}

let toldAt = 0;

/** A failed response as an error: ModelUnavailable when the model is out of reach, a plain Error for a request of ours that was wrong. */
export async function modelError(res: Response): Promise<Error> {
  const text = (await res.text().catch(() => "")).slice(0, 300);
  const out = res.status === 401 || res.status === 402 /* OpenRouter out of credit (user 2026-11-17) */ || res.status === 403 || res.status === 429 || res.status === 529 || res.status >= 500 || (res.status === 400 && /credit balance|billing/i.test(text))
    || (!!ownKey() && (res.status === 404 || (res.status === 400 && /not a valid model|invalid model|model\W{0,3}\S*\W{0,3}(not found|does not exist)/i.test(text)))); // an own key's unknown model (review 2026-11-17)
  if (!out) return new Error(`anthropic ${res.status}: ${text}`);
  const e = new ModelUnavailable(res.status, text);
  if (ownKey()) { log.warn({ status: res.status }, "company's own model key out of reach; answering through the rules"); return e; } // not a platform fault
  if (/daily_budget_spent/.test(text)) { log.warn({ status: res.status }, "daily model budget spent; answering through the rules"); return e; } // told in Faults by anthropic.ts at 80%
  log.error({ status: res.status, err: text }, "model unavailable; answering through the rules");
  if (Date.now() - toldAt > 3600_000) { toldAt = Date.now(); void recordFault({ route: "engine.model", message: `The model is out of reach (${res.status}), so answers come from the rules: ${text}` }).catch(() => {}); }
  return e;
}

export const isUnavailable = (e: unknown): e is ModelUnavailable => e instanceof ModelUnavailable;

/** Why the model was out of reach, as a turn's reason: "no-model", or "no-model:budget:<when it frees up>" when Pantara's own daily budget
 *  is spent (core/engine/anthropic), so the member reads the real cause and the time to come back (user 2026-11-29). */
export function outReason(e: unknown): string {
  if (!isUnavailable(e) || e.status !== 429) return "no-model";
  try { const j = JSON.parse(e.why) as { error?: { code?: string; frees_at?: string | null } }; if (j.error?.code === "daily_budget_spent") return `no-model:budget:${j.error.frees_at ?? ""}`; } catch { /* a cut-off body */ }
  return "no-model";
}
