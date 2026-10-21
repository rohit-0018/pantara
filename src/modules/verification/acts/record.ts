// verification.recordResult — SPEC §Account · U4 "a dated row naming who checked it, not a true-or-false flag"
import { fmtDate } from "@/core/when";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { notify, notifyCompany } from "@/core/notify";
import { RecordResultInput, KIND_LABEL } from "../schema";

export const recordResult = defineAct({
  name: "verification.recordResult",
  input: RecordResultInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const row = await tx.selectFrom("identity_checks").selectAll().where("id", "=", input.checkId).forUpdate().executeTakeFirst();
    if (!row) throw new Refused("No such check.", "not-found");
    if (row.state !== "started") throw new Refused(`That check was already ${row.state} on ${fmtDate(row.checked_at, actor.settings)} by ${row.checked_by}.`, "already-decided");
    const now = new Date();
    await tx.updateTable("identity_checks").set({ state: input.result, checked_by: actor.personId, checked_at: now, notes: input.notes || row.notes }).where("id", "=", row.id).execute();
    // the operator's own remarks stay in the audit trail; only the reason written for the member is kept on the check (26 N-11)
    await audit(tx, actor, "verification.recordResult", row.company_id ? "company" : "person", row.company_id ?? row.person_id!, input.internal || input.notes || null, { checkId: row.id, kind: row.kind, result: input.result });
    const ev = await emit({ name: input.result === "passed" ? "identity.passed" : "identity.failed", subjectType: row.company_id ? "company" : "person", subjectId: row.company_id ?? row.person_id!, data: { checkId: row.id, kind: row.kind } });

    const label = KIND_LABEL[row.kind as keyof typeof KIND_LABEL];
    // the notice and its mail carry a fixed sentence, never what an operator typed: the reason is read on the Settings page, signed in (26 N-11)
    const n = {
      category: "security" as const, kind: `identity.${input.result}`,
      title: input.result === "passed" ? `${label} passed` : `${label} did not pass`,
      body: input.result === "passed" ? "It is recorded with the date and who checked it." : "The reason is on your Settings page, under Verification. Start another check from there, or reach support from Help.",
      href: "/settings#verification", eventId: ev.id,
    };
    if (row.company_id) await notifyCompany(tx, row.company_id, n);
    else await notify(tx, { ...n, personId: row.person_id! });
    return did(`Recorded as ${input.result}.`, { href: "/ops/checks" });
  },
});
