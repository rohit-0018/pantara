// records.reportsAge — daily: a report about a message stops counting a year after it was upheld, and the score says so (Capital Tab p4)
import "./events";
import { sql } from "kysely";
import { registerJob } from "@/core/jobs";
import { db, tx } from "@/core/db/client";
import { emitEvent } from "@/core/events";
import { computeScore } from "./score";

registerJob("records.reportsAge", async () => {
  const counted = await db().selectFrom("companies").select(["id", sql<number>`(score_components->'conduct'->>'upheld')::int`.as("upheld")]).where(sql<boolean>`(score_components->'conduct'->>'upheld')::int > 0`).execute();
  for (const c of counted) {
    await tx(async (t) => {
      const now = (await computeScore(t, c.id)).components.conduct?.upheld ?? 0;
      if (now < c.upheld) await emitEvent(t, null, { name: "report.aged_out", subjectType: "company", subjectId: c.id, data: { was: c.upheld, now } });
    });
  }
});
