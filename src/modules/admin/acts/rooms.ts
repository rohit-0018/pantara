// admin.transferRoom — a room whose running company is suspended, removed or closed, and that had no admin to take it over, is handed by
// an operator to one of its live members (27 S-6; SPEC §Societies L331 "a room cannot be left ownerless", §Administration · 7 audited)
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { handRoomOver, LIVE_STATES } from "@/modules/societies/events";
import { TransferRoomInput } from "../schema";

export const transferRoom = defineAct({
  name: "admin.transferRoom",
  input: TransferRoomInput,
  requires: "operator",
  async run({ input, actor, tx }) {
    may(actor, "operator", null);
    const s = await tx.selectFrom("societies as s").innerJoin("companies as c", "c.id", "s.owner_company_id").select(["s.id", "s.slug", "s.name", "s.owner_company_id", "c.state as owner_state", "c.name as owner_name"]).where("s.id", "=", input.societyId).forUpdate().executeTakeFirst();
    if (!s) throw new Refused("No such room.", "not-found");
    // a live owner runs its own room: an operator moves it only when nobody can act for it (the room's own hand-over stays the owner's)
    if ((LIVE_STATES as readonly string[]).includes(s.owner_state)) throw new Refused(`${s.owner_name} is ${s.owner_state} and still runs ${s.name}; only it can hand the running over.`, "owner-live");
    if (input.companyId === s.owner_company_id) throw new Refused("That company already holds the room and cannot act.", "same");
    const heir = await tx.selectFrom("society_members as m").innerJoin("companies as c", "c.id", "m.company_id").select(["c.name", "c.state"]).where("m.society_id", "=", s.id).where("m.company_id", "=", input.companyId).where("m.left_at", "is", null).executeTakeFirst();
    if (!heir) throw new Refused("That company is not a member of the room. Only a member can run it.", "not-member");
    if (!(LIVE_STATES as readonly string[]).includes(heir.state)) throw new Refused(`${heir.name} is ${heir.state}, so it cannot run a room either.`, "heir-not-live");
    await audit(tx, actor, "admin.transferRoom", "society", s.id, input.reason, { from: s.owner_company_id, to: input.companyId });
    await handRoomOver(tx, actor, s, input.companyId, `An operator handed you the running of the room: ${input.reason.replace(/[.!?]+$/, "")}.`);
    return did(`${heir.name} runs ${s.name} now, and is told. The hand-over is in the audit log.`, { href: "/ops/rooms" });
  },
});
