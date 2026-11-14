// The per-form operation id (24 L-18): ActForm draws a fresh one into every form, a server action hands it on with `opFrom(d)`, and the
// first act that action runs takes it, so a form sent twice (a double click, a network retry) is done once and the second gets the replay.
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import { OP_FIELD, AS_FIELD } from "./op-field";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Held = { op: string | null; as: string | null };
const g = globalThis as unknown as { __pantaraOp?: AsyncLocalStorage<Held> };
const store: AsyncLocalStorage<Held> = (g.__pantaraOp ??= new AsyncLocalStorage());

/** First line of a server action: the form's op id, if it sent a well-formed one, belongs to the rest of this call, and so does the
 *  company the form was drawn for (27 P-1): empty or missing (a personal form, a form drawn signed out) is never checked. */
export function opFrom(d: FormData): void {
  const v = d.get(OP_FIELD), as = d.get(AS_FIELD);
  store.enterWith({ op: typeof v === "string" && UUID.test(v) ? v.toLowerCase() : null, as: typeof as === "string" && UUID.test(as) ? as.toLowerCase() : null });
}

/** The company the submitting form was drawn for, or null. Not taken: every act of the call is held to it. */
export function formCompany(): string | null {
  return store.getStore()?.as ?? null;
}

/** Taken once: the first act a server action runs owns the op id; a second act in the same call runs without one, never as a replay. */
export function takeOp(): string | null {
  const s = store.getStore();
  if (!s) return null;
  const op = s.op; s.op = null;
  return op;
}

/** A second act in the same server action gets its own op id, fixed by the form's, so a form sent twice runs it once too (review 2026-11-13). */
export function opFor(d: FormData, part: string): string | undefined {
  const v = d.get(OP_FIELD);
  if (typeof v !== "string" || !UUID.test(v)) return undefined;
  const h = createHash("sha256").update(`${v.toLowerCase()}:${part}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16]!, 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
