// The per-form operation id (24 L-18): ActForm draws a fresh one into every form, a server action hands it on with `opFrom(d)`, and the
// first act that action runs takes it, so a form sent twice (a double click, a network retry) is done once and the second gets the replay.
import { AsyncLocalStorage } from "node:async_hooks";
import { OP_FIELD } from "./op-field";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const g = globalThis as unknown as { __pantaraOp?: AsyncLocalStorage<{ op: string | null }> };
const store: AsyncLocalStorage<{ op: string | null }> = (g.__pantaraOp ??= new AsyncLocalStorage());

/** First line of a server action: the form's op id, if it sent a well-formed one, belongs to the rest of this call. */
export function opFrom(d: FormData): void {
  const v = d.get(OP_FIELD);
  store.enterWith({ op: typeof v === "string" && UUID.test(v) ? v.toLowerCase() : null });
}

/** Taken once: the first act a server action runs owns the op id; a second act in the same call runs without one, never as a replay. */
export function takeOp(): string | null {
  const s = store.getStore();
  if (!s) return null;
  const op = s.op; s.op = null;
  return op;
}
