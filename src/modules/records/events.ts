// Everything that can move a score recomputes it inside the same transaction (design/04 §The score).
import { onEvent, afterEvent, type Emitted } from "@/core/events";
import { tx as inTx, type Tx } from "@/core/db/client";
import { recomputeScore } from "./acts/score";

async function forCompanies(e: Emitted, tx: Tx, ids: (string | null | undefined)[]) {
  for (const id of [...new Set(ids.filter((x): x is string => !!x))]) await recomputeScore(tx, id, e.id);
}
/** The companies and everyone they posted settled work for: whether a poster is verified moves its holders' delivery (Milestones p1 §5, rules 3). */
async function withHolders(tx: Tx, ids: string[]) {
  const held = ids.length ? await tx.selectFrom("jobs").select("holder_company_id").distinct().where("company_id", "in", ids).where("state", "in", ["confirmed", "paid"]).where("holder_company_id", "is not", null).execute() : [];
  return [...ids, ...held.map((j) => j.holder_company_id)];
}
const d = (e: Emitted) => (e.data ?? {}) as Record<string, string | undefined>;

onEvent("job.confirmed", "records.score", (e, tx) => forCompanies(e, tx, [d(e).posterCompanyId, d(e).holderCompanyId]));
onEvent("job.paid", "records.score", async (e, tx) => { const j = await tx.selectFrom("jobs").select(["company_id", "holder_company_id"]).where("id", "=", e.subjectId).executeTakeFirst(); await forCompanies(e, tx, [j?.company_id, j?.holder_company_id]); });
onEvent("job.handed_back", "records.score", (e, tx) => forCompanies(e, tx, [d(e).holderCompanyId]));
onEvent("dispute.decided", "records.score", async (e, tx) => { const j = await tx.selectFrom("jobs").select(["company_id", "holder_company_id"]).where("id", "=", e.subjectId).executeTakeFirst(); await forCompanies(e, tx, [j?.company_id, j?.holder_company_id]); });
onEvent("identity.passed", "records.score", async (e, tx) => {
  const ids = e.subjectType === "company" ? [e.subjectId] : (await tx.selectFrom("memberships").select("company_id").where("person_id", "=", e.subjectId).where("removed_at", "is", null).execute()).map((m) => m.company_id);
  await forCompanies(e, tx, await withHolders(tx, ids));
});
// an upheld report about a message, or about a raise (rules 5), counts against the company that sent or posted it, and an appeal upheld
// against it takes that back (Capital Tab p4, "Reviews and reports")
async function messageReported(e: Emitted, tx: Tx, reportId: string | null | undefined) {
  const r = reportId ? await tx.selectFrom("reports").select("subject_company_id").where("id", "=", reportId).where("kind", "in", ["conversation", "job", "claim"]).executeTakeFirst() : null;
  await forCompanies(e, tx, [r?.subject_company_id]);
}
onEvent("report.decided", "records.score", (e, tx) => messageReported(e, tx, e.subjectId));
onEvent("appeal.decided", "records.score", async (e, tx) => messageReported(e, tx, (await tx.selectFrom("appeals").select("report_id").where("id", "=", e.subjectId).executeTakeFirst())?.report_id));
// Checklist 70: what takes points off. A job withdrawn after asks, a cancel after approval, a raise taken down: the poster's score. An
// invoice paid or voided stops counting against the company it was to; a daily count (records.deductionsAge) catches one falling due.
const jobPoster = async (tx: Tx, id: string) => (await tx.selectFrom("jobs").select("company_id").where("id", "=", id).executeTakeFirst())?.company_id;
for (const name of ["job.withdrawn", "job.cancelled", "job.taken_down"]) onEvent(name, "records.score", async (e, tx) => forCompanies(e, tx, [await jobPoster(tx, e.subjectId)]));
for (const name of ["invoice.paid", "invoice.voided"]) onEvent(name, "records.score", (e, tx) => forCompanies(e, tx, [d(e).toCompanyId]));
// Checklist 69, 87: claims and vouches. A confirmation given, taken back or newly linked moves the score of the record the claim is on; a
// claim checked officially or removed moves its own; a claim proven false moves its record and every voucher's (they lose what it gave)
for (const name of ["vouch.given", "vouch.withdrawn", "vouch.linked", "claim.checked", "claim.removed", "claim.added", "deduction.changed"]) {
  onEvent(name, "records.score", (e, tx) => forCompanies(e, tx, [d(e).toCompanyId, d(e).companyId, e.subjectType === "company" ? e.subjectId : null]));
}
onEvent("claim.proven_false", "records.score", (e, tx) => forCompanies(e, tx, [d(e).companyId, ...(((e.data ?? {}) as { voucherCompanyIds?: string[] }).voucherCompanyIds ?? [])]));
// person.verified: a confirmed email is 8 points, and a new record otherwise read 0 / "not counted" until something else moved it
for (const name of ["company.created", "company.changed", "company.fields_changed", "licence.confirmed", "document.uploaded", "document.removed", "record.changed", "person.profile_changed", "person.verified", "password.reset", "member.joined", "member.removed", "member.left", "report.aged_out"]) {
  onEvent(name, "records.score", async (e, tx) => {
    const ids = e.subjectType === "company" ? [e.subjectId] : (await tx.selectFrom("memberships").select("company_id").where("person_id", "=", e.subjectId).where("removed_at", "is", null).execute()).map((m) => m.company_id);
    await forCompanies(e, tx, name.startsWith("member.") ? await withHolders(tx, ids) : ids);
  });
}
// an account's erasure only writes member.left; its recount runs after the commit, a failure is a fault (QA W3-5)
afterEvent("member.left", "records.scoreAfterErasure", async (e) => { if (d(e).by === "account-deleted") await inTx((t) => recomputeScore(t, e.subjectId, e.id)); });
