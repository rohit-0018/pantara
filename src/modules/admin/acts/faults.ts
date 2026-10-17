// admin.markFaultSeen / clearFault — SPEC §Administration · 1, 2, U1
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { FaultCodeInput } from "../schema";
import type { Tx } from "@/core/db/client";

/** The fault and every row of the same fault (same place, same words): the list shows them as one, so seen and clear act on all. */
const repeats = (tx: Tx, f: { id: string; route: string | null; message: string }) =>
  tx.selectFrom("faults").select("id").where("message", "=", f.message).where((e) => f.route === null ? e("route", "is", null) : e("route", "=", f.route));

export const markFaultSeen = defineAct({
  name: "admin.markFaultSeen",
  input: FaultCodeInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const f = await tx.selectFrom("faults").select(["id", "seen_at", "route", "message"]).where("code", "=", input.code).forUpdate().executeTakeFirst();
    if (!f) throw new Refused(`No fault ${input.code}.`, "not-found");
    if (f.seen_at) return did(`${input.code} was already seen.`);
    const n = await repeats(tx, f).where("seen_at", "is", null).execute();
    await tx.updateTable("faults").set({ seen_at: new Date() }).where("id", "in", n.map((r) => r.id)).execute(); // the fault and its repeats, as the list shows them
    await audit(tx, actor, "admin.markFaultSeen", "fault", f.id, null, { code: input.code, repeats: n.length });
    await emit({ name: "fault.seen", subjectType: "fault", subjectId: f.id, data: { code: input.code } });
    return did(n.length > 1 ? `${input.code} and its ${n.length - 1} repeats marked seen.` : `${input.code} marked seen.`);
  },
});

export const clearFault = defineAct({
  name: "admin.clearFault",
  input: FaultCodeInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const f = await tx.selectFrom("faults").select(["id", "cleared_at", "route", "message"]).where("code", "=", input.code).forUpdate().executeTakeFirst();
    if (!f) throw new Refused(`No fault ${input.code}.`, "not-found");
    if (f.cleared_at) return did(`${input.code} was already cleared.`);
    const n = await repeats(tx, f).where("cleared_at", "is", null).execute();
    await tx.updateTable("faults").set({ cleared_at: new Date(), cleared_by: actor.personId, seen_at: new Date() }).where("id", "in", n.map((r) => r.id)).execute();
    await audit(tx, actor, "admin.clearFault", "fault", f.id, null, { code: input.code, repeats: n.length });
    await emit({ name: "fault.cleared", subjectType: "fault", subjectId: f.id, data: { code: input.code } });
    return did(n.length > 1 ? `${input.code} and its ${n.length - 1} repeats cleared.` : `${input.code} cleared.`);
  },
});
