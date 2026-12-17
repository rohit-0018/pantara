// records.reportsAge — daily: a report about a message stops counting a year after it was upheld, and the score says so (Capital Tab p4)
// records.rulesRecount — hourly, and once at every release: a company still counted under older rules is counted under the current ones,
// with the rule change as its own history row (recomputeScore). Without it a quiet company kept its old score in the directory's sort and
// filters until something else moved it (review W3-close: no 50 base once verified, unverified posters' jobs still counted).
import "./events";
import { sql } from "kysely";
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { emitEvent } from "@/core/events";
import { computeScore, SCORE_RULES, type Components } from "./score";
import { recomputeScore } from "./acts/score";

registerJob("records.reportsAge", async () => {
  // a deduction stops counting a year on, and an unpaid invoice starts counting the day it falls due (Checklist 70): every company with
  // something taken off, or an invoice past due, is counted again; one whose points off changed gets the change as its own history row
  const counted = await db().selectFrom("companies").select(["id", "score_components"]).where((eb) => eb.or([
    sql<boolean>`coalesce((score_components->'conduct'->>'points')::int, 0) < 0`,
    eb.exists(eb.selectFrom("invoices").select("invoices.id").whereRef("invoices.to_company_id", "=", "companies.id").where("invoices.state", "=", "issued").where("invoices.due_at", "<", sql<Date>`now()`)),
  ])).execute();
  for (const c of counted) {
    await tx(async (t) => {
      const was = (c.score_components as Components | null)?.conduct;
      const now = (await computeScore(t, c.id)).components.conduct;
      if ((was?.points ?? 0) === (now?.points ?? 0)) return;
      // an upheld report turning a year old keeps its own words; anything else taken off or given back says what changed
      if ((now?.upheld ?? 0) < (was?.upheld ?? 0)) await emitEvent(t, null, { name: "report.aged_out", subjectType: "company", subjectId: c.id, data: { was: was?.upheld ?? 0, now: now?.upheld ?? 0 } });
      else await emitEvent(t, null, { name: "deduction.changed", subjectType: "company", subjectId: c.id, data: { was: was?.points ?? 0, now: now?.points ?? 0 } });
    });
  }
});

registerJob("records.rulesRecount", async () => {
  const stale = await db().selectFrom("companies").select("id").where(sql<boolean>`coalesce((score_components->>'rules')::int, 1) < ${SCORE_RULES}`).limit(2000).execute();
  for (const c of stale) await tx((t) => recomputeScore(t, c.id, null)); // one transaction a company: one failure never holds back the rest
});
