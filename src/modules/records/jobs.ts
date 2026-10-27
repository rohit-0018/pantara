// records.reportsAge — daily: a report about a message stops counting a year after it was upheld, and the score says so (Capital Tab p4)
// records.rulesRecount — hourly, and once at every release: a company still counted under older rules is counted under the current ones,
// with the rule change as its own history row (recomputeScore). Without it a quiet company kept its old score in the directory's sort and
// filters until something else moved it (review W3-close: no 50 base once verified, unverified posters' jobs still counted).
import "./events";
import { sql } from "kysely";
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { emitEvent } from "@/core/events";
import { computeScore, SCORE_RULES } from "./score";
import { recomputeScore } from "./acts/score";

registerJob("records.reportsAge", async () => {
  const counted = await db().selectFrom("companies").select(["id", sql<number>`(score_components->'conduct'->>'upheld')::int`.as("upheld")]).where(sql<boolean>`(score_components->'conduct'->>'upheld')::int > 0`).execute();
  for (const c of counted) {
    await tx(async (t) => {
      const now = (await computeScore(t, c.id)).components.conduct?.upheld ?? 0;
      if (now < c.upheld) await emitEvent(t, null, { name: "report.aged_out", subjectType: "company", subjectId: c.id, data: { was: c.upheld, now } });
    });
  }
});

registerJob("records.rulesRecount", async () => {
  const stale = await db().selectFrom("companies").select("id").where(sql<boolean>`coalesce((score_components->>'rules')::int, 1) < ${SCORE_RULES}`).limit(2000).execute();
  for (const c of stale) await tx((t) => recomputeScore(t, c.id, null)); // one transaction a company: one failure never holds back the rest
});
