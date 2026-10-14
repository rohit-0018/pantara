// Every administrative action writes an immutable audit row naming the actor (SPEC §Administration · 7, U5).
import type { Tx } from "./db/client";
import { uuidv7 } from "./ids";
import type { Actor } from "./session";

export async function audit(t: Tx, actor: Actor, action: string, subjectType: string, subjectId: string, reason: string | null, data: Record<string, unknown> = {}): Promise<string> {
  const id = uuidv7();
  await t.insertInto("admin_actions").values({ id, actor_person_id: actor.personId, action, subject_type: subjectType, subject_id: subjectId, reason, data: JSON.stringify(data) }).execute();
  return id;
}
