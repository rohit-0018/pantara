// The event log every act writes to, inside its transaction (design/03 §Events).
import { afterCommit as onCommit, type Tx } from "./db/client";
import { uuidv7 } from "./ids";
import { log } from "./log";
import type { Actor } from "./session";

export type EventInput = {
  name: string;
  subjectType: string;
  subjectId: string;
  data?: Record<string, unknown>;
};

export type Emitted = EventInput & { id: string; at: Date; actorPersonId: string | null; actorCompanyId: string | null };

/** Who did it: an Actor, or just the two ids a listener carries forward from the event it reacts to. */
export type Who = Pick<Actor, "personId" | "companyId"> | null;

export async function writeEvent(t: Tx, actor: Who, e: EventInput, requestId: string | null, opId: string | null): Promise<Emitted> {
  const id = uuidv7();
  const at = new Date();
  await t.insertInto("events").values({
    id, at, name: e.name, subject_type: e.subjectType, subject_id: e.subjectId,
    actor_person_id: actor?.personId ?? null, actor_company_id: actor?.companyId ?? null,
    data: JSON.stringify(e.data ?? {}), request_id: requestId, op_id: opId,
  }).execute();
  return { ...e, id, at, actorPersonId: actor?.personId ?? null, actorCompanyId: actor?.companyId ?? null };
}

type Handler = (e: Emitted, t: Tx) => Promise<void>;
type After = (e: Emitted) => Promise<void>;
type Named<H> = { key: string; h: H };
// Kept on globalThis: Next bundles instrumentation, routes and actions separately, and a registry that lives in one
// module instance is empty in another (the week-2 journey found no hold listener in the server-action bundle).
const g = globalThis as unknown as { __pantaraInTxNamed?: Map<string, Named<Handler>[]>; __pantaraAfterNamed?: Map<string, Named<After>[]> };
const inTx: Map<string, Named<Handler>[]> = (g.__pantaraInTxNamed ??= new Map());
const afterCommit: Map<string, Named<After>[]> = (g.__pantaraAfterNamed ??= new Map());

/** One listener per (event, key): registering the same key again (HMR, a second bundle) replaces it in place, so an edited listener never
 *  runs beside its old copy, and two different listeners with the same source text both run (24 L-23). Order is registration order. */
function put<H>(m: Map<string, Named<H>[]>, name: string, key: string, h: H) {
  const list = m.get(name) ?? [];
  const at = list.findIndex((x) => x.key === key);
  m.set(name, at < 0 ? [...list, { key, h }] : list.map((x, i) => (i === at ? { key, h } : x)));
}

/** Runs inside the emitting transaction (e.g. score recompute, job room creation). `key` names the listener, e.g. "money.ensureHold". */
export function onEvent(name: string, key: string, h: Handler) { put(inTx, name, key, h); }

/** Runs after the transaction committed (e.g. notifications, enqueue jobs). */
export function afterEvent(name: string, key: string, h: After) { put(afterCommit, name, key, h); }

export async function dispatchInTx(e: Emitted, t: Tx) {
  for (const { h } of inTx.get(e.name) ?? []) await h(e, t);
}

/** From outside an act (a background job, a listener): write the event, run its in-transaction listeners now and its
 *  after-commit listeners once the transaction commits. `writeEvent` alone records without anybody reacting. */
export async function emitEvent(t: Tx, actor: Who, e: EventInput): Promise<Emitted> {
  const ev = await writeEvent(t, actor, e, null, null);
  await dispatchInTx(ev, t);
  onCommit(t, () => dispatchAfterCommit(ev));
  return ev;
}

export async function dispatchAfterCommit(e: Emitted) {
  for (const { h } of afterCommit.get(e.name) ?? []) {
    try { await h(e); } catch (err) {
      // structured and redacted, and a fault the operators see (26 Q-29); faults is loaded on demand so events stays at the bottom of core
      log.error({ event: e.name, err: String(err) }, "after-commit handler failed");
      await (await import("./faults")).recordFault({ route: `event:${e.name}`, message: `after-commit handler for ${e.name} failed: ${String(err)}`, stack: err instanceof Error ? err.stack ?? null : null }).catch(() => undefined);
    }
  }
}

