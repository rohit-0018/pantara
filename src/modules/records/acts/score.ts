// The one writer of a company's score and its history (design/04 §The score). Called by the record listeners inside the acting transaction.
import type { Tx } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { computeScore } from "../score";

/** Recompute and, when the value moved, write history naming the cause (SPEC §A company record · U6). */
export async function recomputeScore(tx: Tx, companyId: string, causeEventId: string | null): Promise<number> {
  const { score, components } = await computeScore(tx, companyId);
  const before = await tx.selectFrom("companies").select("score").where("id", "=", companyId).forUpdate().executeTakeFirstOrThrow();
  await tx.updateTable("companies").set({ score, score_components: JSON.stringify(components) }).where("id", "=", companyId).execute();
  if (before.score !== score) await tx.insertInto("score_history").values({ id: uuidv7(), company_id: companyId, score, components: JSON.stringify(components), cause_event_id: causeEventId }).execute();
  return score;
}
