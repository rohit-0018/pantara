// The one writer of a company's score and its history (design/04 §The score). Called by the record listeners inside the acting transaction.
import type { Tx } from "@/core/db/client";
import { sql } from "kysely";
import { uuidv7 } from "@/core/ids";
import { computeScore, SCORE_RULES, RULE_CHANGES, type Components } from "../score";

/** Recompute and, when the value moved, write history naming the cause (SPEC §A company record · U6). When the rules changed since the
 *  last count (SCORE_RULES), the move is split in two: what the cause did, counted under the old rules, credited to the cause; then what the
 *  rule change did, as its own row with no cause and the change in words. A confirmed job never reads as lowering a score (27 R-3). */
export async function recomputeScore(tx: Tx, companyId: string, causeEventId: string | null): Promise<number> {
  const { score, components } = await computeScore(tx, companyId);
  const before = await tx.selectFrom("companies").select(["score", "score_components"]).where("id", "=", companyId).forUpdate().executeTakeFirstOrThrow();
  await tx.updateTable("companies").set({ score, score_components: JSON.stringify(components) }).where("id", "=", companyId).execute();
  const write = (s: number, c: Components, cause: string | null, after = false) => tx.insertInto("score_history").values({ id: uuidv7(), company_id: companyId, score: s, components: JSON.stringify(c), cause_event_id: cause, ...(after ? { at: sql<Date>`now() + interval '1 millisecond'` } : {}) }).execute();
  const was = Number((before.score_components as { rules?: number } | null)?.rules ?? 1);
  // the first count holds everything on the record anyway, so only a company already counted gets the split
  const stale = was < SCORE_RULES && !!(await tx.selectFrom("score_history").select("id").where("company_id", "=", companyId).limit(1).executeTakeFirst());
  if (stale) {
    const old = await computeScore(tx, companyId, was);
    if (old.score !== before.score) await write(old.score, old.components, causeEventId);
    if (old.score !== score) await write(score, { ...components, recomputed: RULE_CHANGES[SCORE_RULES] ?? "the scoring rules changed" }, null, true);
  } else if (before.score !== score) await write(score, components, causeEventId);
  return score;
}
