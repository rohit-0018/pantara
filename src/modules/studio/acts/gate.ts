// studio.decideGate: the member records whether a plan's test of demand passed (client feedback 2026-11-29, "kill gates"). Passed opens the
// rows that wait on it for posting; not passed keeps them closed and says so, so money is not spent past a failed test.
import { z } from "zod";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";

export const DecideGateInput = z.object({ planId: z.string().uuid(), seq: z.number().int().min(1).max(60), passed: z.boolean() });

export const decideGate = defineAct({
  name: "studio.decideGate",
  input: DecideGateInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    const p = await tx.selectFrom("studio_plans").select(["id", "company_id", "rows", "project_id"]).where("id", "=", input.planId).forUpdate().executeTakeFirst();
    if (!p) throw new Refused("No such plan.", "not-found");
    may(actor, "job.poster", { companyId: p.company_id });
    const rows = p.rows as { seq: number; title: string; dependsOn: number[]; gate?: { measure: string; pass: string; result?: string | null } }[];
    const row = rows.find((r) => r.seq === input.seq);
    if (!row) throw new Refused(`This plan has no row ${input.seq}.`, "not-found");
    if (!row.gate) throw new Refused(`Row ${input.seq} is not a test: there is no result to record.`, "no-gate");
    const result = input.passed ? "passed" : "failed";
    const next = rows.map((r) => (r.seq === input.seq ? { ...r, gate: { ...r.gate!, result } } : r));
    await tx.updateTable("studio_plans").set({ rows: JSON.stringify(next), updated_at: new Date() }).where("id", "=", p.id).execute();
    await emit({ name: "studio.gate_decided", subjectType: "studio_plan", subjectId: p.id, data: { seq: input.seq, result } });
    const opened = rows.filter((r) => r.dependsOn.includes(input.seq)).length;
    return did(input.passed
      ? `"${row.title}" passed: ${opened ? `the ${opened === 1 ? "row" : `${opened} rows`} after it can be posted now` : "nothing waited on it"}.`
      : `"${row.title}" did not pass, so the rows after it stay closed. Change the plan before spending on them.`, { shows: { seq: input.seq, result } });
  },
});
