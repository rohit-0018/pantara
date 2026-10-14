// The event log every act writes to, inside its transaction (design/03 §Events).
import { afterCommit as onCommit, type Tx } from "./db/client";
import { uuidv7 } from "./ids";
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
// Kept on globalThis: Next bundles instrumentation, routes and actions separately, and a registry that lives in one
// module instance is empty in another (the week-2 journey found no hold listener in the server-action bundle).
const g = globalThis as unknown as { __pantaraInTx?: Map<string, Handler[]>; __pantaraAfter?: Map<string, ((e: Emitted) => Promise<void>)[]> };
const inTx: Map<string, Handler[]> = (g.__pantaraInTx ??= new Map());
const afterCommit: Map<string, ((e: Emitted) => Promise<void>)[]> = (g.__pantaraAfter ??= new Map());

/** Runs inside the emitting transaction (e.g. score recompute, job room creation). */
export function onEvent(name: string, h: Handler) {
  const list = inTx.get(name) ?? [];
  if (list.some((x) => x.toString() === h.toString())) return; // the same listener registered twice (HMR, two bundles) runs once
  inTx.set(name, [...list, h]);
}

/** Runs after the transaction committed (e.g. notifications, enqueue jobs). */
export function afterEvent(name: string, h: (e: Emitted) => Promise<void>) {
  const list = afterCommit.get(name) ?? [];
  if (list.some((x) => x.toString() === h.toString())) return;
  afterCommit.set(name, [...list, h]);
}

export async function dispatchInTx(e: Emitted, t: Tx) {
  for (const h of inTx.get(e.name) ?? []) await h(e, t);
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
  for (const h of afterCommit.get(e.name) ?? []) {
    try { await h(e); } catch (err) { console.error(`after-commit handler for ${e.name} failed`, err); }
  }
}

export function _resetHandlersForTests() { inTx.clear(); afterCommit.clear(); }
