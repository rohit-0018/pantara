// Everything that can move a score recomputes it inside the same transaction (design/04 §The score).
import { onEvent, afterEvent, type Emitted } from "@/core/events";
import { tx as inTx, type Tx } from "@/core/db/client";
import { recomputeScore } from "./acts/score";

async function forCompanies(e: Emitted, tx: Tx, ids: (string | null | undefined)[]) {
  for (const id of [...new Set(ids.filter((x): x is string => !!x))]) await recomputeScore(tx, id, e.id);
}
const d = (e: Emitted) => (e.data ?? {}) as Record<string, string | undefined>;

onEvent("job.confirmed", "records.score", (e, tx) => forCompanies(e, tx, [d(e).posterCompanyId, d(e).holderCompanyId]));
onEvent("job.paid", "records.score", async (e, tx) => { const j = await tx.selectFrom("jobs").select(["company_id", "holder_company_id"]).where("id", "=", e.subjectId).executeTakeFirst(); await forCompanies(e, tx, [j?.company_id, j?.holder_company_id]); });
onEvent("job.handed_back", "records.score", (e, tx) => forCompanies(e, tx, [d(e).holderCompanyId]));
onEvent("dispute.decided", "records.score", async (e, tx) => { const j = await tx.selectFrom("jobs").select(["company_id", "holder_company_id"]).where("id", "=", e.subjectId).executeTakeFirst(); await forCompanies(e, tx, [j?.company_id, j?.holder_company_id]); });
onEvent("identity.passed", "records.score", async (e, tx) => {
  const ids = e.subjectType === "company" ? [e.subjectId] : (await tx.selectFrom("memberships").select("company_id").where("person_id", "=", e.subjectId).where("removed_at", "is", null).execute()).map((m) => m.company_id);
  await forCompanies(e, tx, ids);
});
// person.verified: a confirmed email is 8 points, and a new record otherwise read 0 / "not counted" until something else moved it
for (const name of ["company.created", "company.changed", "company.fields_changed", "licence.confirmed", "document.uploaded", "document.removed", "record.changed", "person.profile_changed", "person.verified", "password.reset", "member.joined", "member.removed", "member.left"]) {
  onEvent(name, "records.score", async (e, tx) => {
    const ids = e.subjectType === "company" ? [e.subjectId] : (await tx.selectFrom("memberships").select("company_id").where("person_id", "=", e.subjectId).where("removed_at", "is", null).execute()).map((m) => m.company_id);
    await forCompanies(e, tx, ids);
  });
}
// an account's erasure only writes member.left; its recount runs after the commit, a failure is a fault (QA W3-5)
afterEvent("member.left", "records.scoreAfterErasure", async (e) => { if (d(e).by === "account-deleted") await inTx((t) => recomputeScore(t, e.subjectId, e.id)); });
