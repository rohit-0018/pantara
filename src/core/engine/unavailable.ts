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
    || (!!ownKey() && (res.status === 404 || (res.status === 400 && /not a valid model|invalid model|model\W{0,3}\S*\W{0,3}(not found|does not exist)/i.test(text)))); // the own key's model is unknown to its provider (review 2026-11-17)
  if (!out) return new Error(`anthropic ${res.status}: ${text}`);
  const e = new ModelUnavailable(res.status, text);
  if (ownKey()) { log.warn({ status: res.status }, "company's own model key out of reach; answering through the rules"); return e; } // a tenant's key is not a platform fault
  log.error({ status: res.status, err: text }, "model unavailable; answering through the rules");
  if (Date.now() - toldAt > 3600_000) { toldAt = Date.now(); void recordFault({ route: "engine.model", message: `The model is out of reach (${res.status}), so answers come from the rules: ${text}` }).catch(() => {}); }
  return e;
}

export const isUnavailable = (e: unknown): e is ModelUnavailable => e instanceof ModelUnavailable;
