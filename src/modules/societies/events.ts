// A room outlives the company running it (27 S-6; SPEC §Societies L311-312, L331 "a room cannot be left ownerless"). When that company is
// suspended, removed or closed, the running passes to the room's longest-standing runner whose company is still live; with none, the room
// waits for an operator (admin.transferRoom, /ops/rooms), who is told. Applications that wait on a runner are handed on with the running.
import { sql } from "kysely";
import { onEvent, emitEvent, type Emitted, type Who } from "@/core/events";
import { notify, notifyCompany } from "@/core/notify";
import type { Tx } from "@/core/db/client";

/** The company states that can still run a room: a restricted company keeps acting, so it keeps its rooms. */
export const LIVE_STATES = ["active", "restricted"] as const;

type Room = { id: string; slug: string; name: string; owner_company_id: string };

/** The running moves to `to`, a current member: its seat becomes the owner's, the old owner's seat a member's, and the new runner is told
 *  what waits for it. Shared by succession and the operator's transfer, so the two never drift apart. */
export async function handRoomOver(tx: Tx, who: Who, s: Room, to: string, why: string): Promise<void> {
  const from = s.owner_company_id;
  await tx.updateTable("society_members").set({ role: "owner" }).where("society_id", "=", s.id).where("company_id", "=", to).where("left_at", "is", null).execute();
  // the old seat steps down only now a live owner sits beside it (society_members_keep_an_owner)
  await tx.updateTable("society_members").set({ role: "member" }).where("society_id", "=", s.id).where("company_id", "=", from).where("role", "=", "owner").execute();
  await tx.updateTable("societies").set({ owner_company_id: to }).where("id", "=", s.id).execute();
  await emitEvent(tx, who, { name: "society.transferred", subjectType: "society", subjectId: s.id, data: { from, to, why } });
  const waiting = await tx.selectFrom("society_applications").select((eb) => eb.fn.countAll<number>().as("n")).where("society_id", "=", s.id).where("state", "=", "waiting").executeTakeFirstOrThrow();
  const n = Number(waiting.n);
  await notifyCompany(tx, to, { category: "societies", kind: "society.owner", title: `You run ${s.name} now`, body: `${why}${n ? ` ${n} ${n === 1 ? "application waits" : "applications wait"} for a decision in its queue.` : ""}`, href: `/societies/${s.slug}`, names: [s.name] });
}

/** Every room `companyId` runs passes to its longest-standing live runner (another owner first, then admins by when they joined).
 *  Returns the rooms nobody could take, which an operator now reassigns. */
export async function passRunning(tx: Tx, who: Who, companyId: string, state: string): Promise<string[]> {
  const rooms = await tx.selectFrom("societies").select(["id", "slug", "name", "owner_company_id"]).where("owner_company_id", "=", companyId).orderBy("id").forUpdate().execute();
  const adrift: string[] = [];
  for (const s of rooms) {
    const heir = await tx.selectFrom("society_members as m").innerJoin("companies as c", "c.id", "m.company_id").select(["m.company_id"])
      .where("m.society_id", "=", s.id).where("m.left_at", "is", null).where("m.company_id", "<>", companyId).where("m.role", "in", ["owner", "admin"]).where("c.state", "in", [...LIVE_STATES])
      .orderBy(sql`m.role = 'owner'`, "desc").orderBy("m.joined_at").orderBy("m.company_id").executeTakeFirst();
    if (heir) { await handRoomOver(tx, who, s, heir.company_id, `The company that ran it is ${state}, so the running passed to you as its longest-standing admin.`); continue; }
    adrift.push(s.id);
    const ops = await tx.selectFrom("persons").select("id").where("is_operator", "=", true).where("state", "=", "active").execute();
    for (const op of ops) await notify(tx, { personId: op.id, category: "ops", kind: "society.adrift", title: `${s.name} has nobody to run it`, body: `The company that ran it is ${state} and the room has no admin. Hand it to one of its members.`, href: `/ops/rooms` });
  }
  return adrift;
}

// an operator suspends or removes a company: its rooms pass on in the same transaction (closing an account calls passRunning itself)
onEvent("company.state_changed", "societies.passRunning", async (e: Emitted, tx: Tx) => {
  const to = (e.data as { to?: string } | undefined)?.to;
  if (to !== "suspended" && to !== "removed") return;
  await passRunning(tx, e.actorPersonId ? { personId: e.actorPersonId, companyId: e.actorCompanyId } : null, e.subjectId, to);
});
