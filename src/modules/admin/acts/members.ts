// admin.setMemberState — SPEC §Administration · 5, U4 "transitions that record a reason", shown to them
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { notify } from "@/core/notify";
import { MemberStateInput } from "../schema";

const ALLOWED: Record<string, string[]> = {
  active: ["restricted", "suspended", "removed"],
  restricted: ["active", "suspended", "removed"],
  suspended: ["active", "restricted", "removed"],
  removed: ["active"],
};

const TOLD: Record<string, string> = {
  active: "Your company is active again",
  restricted: "Your company is restricted",
  suspended: "Your company is suspended",
  removed: "Your company was removed",
};

export const setMemberState = defineAct({
  name: "admin.setMemberState",
  input: MemberStateInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const co = await tx.selectFrom("companies").select(["id", "name", "state"]).where("id", "=", input.companyId).forUpdate().executeTakeFirst();
    if (!co) throw new Refused("No such company.", "not-found");
    if (co.state === input.state) throw new Refused(`${co.name} is already ${input.state}.`, "same-state");
    if (!ALLOWED[co.state]?.includes(input.state)) throw new Refused(`${co.state} cannot become ${input.state}.`, "bad-transition");
    await tx.updateTable("companies").set({ state: input.state, state_reason: input.reason }).where("id", "=", co.id).execute();
    if (input.state === "suspended" || input.state === "removed") {
      // Acting sessions on this company stop at the next request; people keep their personal sign-in.
      await tx.updateTable("sessions").set({ company_id: null }).where("company_id", "=", co.id).where("revoked_at", "is", null).execute();
    }
    if (co.state === "suspended" && (input.state === "active" || input.state === "restricted")) {
      // restored: its people are back in it on their next request, without signing out and in (QA row 33)
      await tx.updateTable("sessions").set({ company_id: co.id }).where("company_id", "is", null).where("revoked_at", "is", null)
        .where("person_id", "in", tx.selectFrom("memberships").select("person_id").where("company_id", "=", co.id).where("removed_at", "is", null)).execute();
    }
    await audit(tx, actor, "admin.setMemberState", "company", co.id, input.reason, { from: co.state, to: input.state });
    const ev = await emit({ name: "company.state_changed", subjectType: "company", subjectId: co.id, data: { from: co.state, to: input.state, reason: input.reason } });
    const owners = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", co.id).where("removed_at", "is", null).where("role", "in", ["owner", "manager"]).execute();
    for (const o of owners) {
      await notify(tx, { personId: o.person_id, companyId: co.id, category: "security", kind: `company.${input.state}`, title: TOLD[input.state]!, body: input.reason, href: "/help", eventId: ev.id });
    }
    return did(`${co.name} is now ${input.state}. The owners were told why.`, { href: `/ops/members/${co.id}` });
  },
});
