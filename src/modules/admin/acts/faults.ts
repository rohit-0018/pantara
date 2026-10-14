// admin.markFaultSeen / clearFault — SPEC §Administration · 1, 2, U1
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { FaultCodeInput } from "../schema";

export const markFaultSeen = defineAct({
  name: "admin.markFaultSeen",
  input: FaultCodeInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const f = await tx.selectFrom("faults").select(["id", "seen_at"]).where("code", "=", input.code).forUpdate().executeTakeFirst();
    if (!f) throw new Refused(`No fault ${input.code}.`, "not-found");
    if (f.seen_at) return did(`${input.code} was already seen.`);
    await tx.updateTable("faults").set({ seen_at: new Date() }).where("id", "=", f.id).execute();
    await audit(tx, actor, "admin.markFaultSeen", "fault", f.id, null, { code: input.code });
    await emit({ name: "fault.seen", subjectType: "fault", subjectId: f.id, data: { code: input.code } });
    return did(`${input.code} marked seen.`);
  },
});

export const clearFault = defineAct({
  name: "admin.clearFault",
  input: FaultCodeInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const f = await tx.selectFrom("faults").select(["id", "cleared_at"]).where("code", "=", input.code).forUpdate().executeTakeFirst();
    if (!f) throw new Refused(`No fault ${input.code}.`, "not-found");
    if (f.cleared_at) return did(`${input.code} was already cleared.`);
    await tx.updateTable("faults").set({ cleared_at: new Date(), cleared_by: actor.personId, seen_at: new Date() }).where("id", "=", f.id).execute();
    await audit(tx, actor, "admin.clearFault", "fault", f.id, null, { code: input.code });
    await emit({ name: "fault.cleared", subjectType: "fault", subjectId: f.id, data: { code: input.code } });
    return did(`${input.code} cleared.`);
  },
});
