// The event log every act writes to, inside its transaction (design/03 §Events).
import type { Tx } from "./db/client";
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
const inTx: Map<string, Handler[]> = new Map();
const afterCommit: Map<string, ((e: Emitted) => Promise<void>)[]> = new Map();

/** Runs inside the emitting transaction (e.g. score recompute, job room creation). */
export function onEvent(name: string, h: Handler) {
  inTx.set(name, [...(inTx.get(name) ?? []), h]);
}

/** Runs after the transaction committed (e.g. notifications, enqueue jobs). */
export function afterEvent(name: string, h: (e: Emitted) => Promise<void>) {
  afterCommit.set(name, [...(afterCommit.get(name) ?? []), h]);
}

export async function dispatchInTx(e: Emitted, t: Tx) {
  for (const h of inTx.get(e.name) ?? []) await h(e, t);
}

export async function dispatchAfterCommit(e: Emitted) {
  for (const h of afterCommit.get(e.name) ?? []) {
    try { await h(e); } catch (err) { console.error(`after-commit handler for ${e.name} failed`, err); }
  }
}

export function _resetHandlersForTests() { inTx.clear(); afterCommit.clear(); }
