// Reports from anywhere enter one moderation queue (SPEC §Administration · 4, U3; §The feed · U4). The one writer of `reports`.
import type { Tx } from "./db/client";
import { uuidv7 } from "./ids";
import type { Actor } from "./session";

export type ReportKind = "company" | "post" | "conversation" | "job" | "claim";

/** `subjectCompanyId` is the company the report is about: it sees a decision against it on /help and can appeal it. */
export async function fileReport(t: Tx, actor: Actor, kind: ReportKind, subjectId: string, reason: string, evidence: Record<string, unknown> | null = null, subjectCompanyId: string | null = null): Promise<string> {
  const id = uuidv7();
  await t.insertInto("reports").values({ id, kind, subject_id: subjectId, by_company_id: actor.companyId!, by_person_id: actor.personId, reason, evidence: evidence ? JSON.stringify(evidence) : null, subject_company_id: subjectCompanyId }).execute();
  return id;
}
