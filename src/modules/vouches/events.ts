// What happens to vouches when something else happens (Checklist 86, 87; design/56).
import { onEvent, emitEvent } from "@/core/events";
import { notify } from "@/core/notify";
import { voucherWeight, claimPoints } from "@/core/claims";
import { personCheckedSql } from "@/core/claims-sql";
import { sql } from "kysely";

// A job both sides confirmed is a receipt between the two: a vouch either way between them that had no checkable link has one now, so a
// contact's word becomes a confirmation that marks the line (item 86). Before 0165 it ended the vouch instead.
onEvent("job.confirmed", "vouches.link", async (e, tx) => {
  const d = (e.data ?? {}) as { posterCompanyId?: string; holderCompanyId?: string };
  if (!d.posterCompanyId || !d.holderCompanyId) return;
  const linked = await tx.updateTable("vouches").set({ link: "receipt" }).where("state", "=", "confirmed").where("link", "is", null)
    .where((eb) => eb.or([
      eb.and([eb("from_company_id", "=", d.posterCompanyId!), eb("to_company_id", "=", d.holderCompanyId!)]),
      eb.and([eb("from_company_id", "=", d.holderCompanyId!), eb("to_company_id", "=", d.posterCompanyId!)]),
    ])).returning(["id", "to_company_id"]).execute();
  for (const to of [...new Set(linked.map((v) => v.to_company_id))]) await emitEvent(tx, null, { name: "vouch.linked", subjectType: "company", subjectId: to, data: { toCompanyId: to, by: e.id } });
});

// A report about a claim upheld: the claim is proven false (item 87). It comes off the card, and everyone who confirmed it loses the points
// it gave through them and can't vouch for a year. A contact's word (no link) gave nothing and costs nothing, but they are barred too:
// they put their name to it.
onEvent("report.decided", "vouches.provenFalse", async (e, tx) => {
  if ((e.data as { kind?: string; decision?: string } | undefined)?.kind !== "claim") return;
  const r = await tx.selectFrom("reports").select(["id", "subject_id", "decision", "subject_company_id"]).where("id", "=", e.subjectId).executeTakeFirst();
  if (!r) return;
  if (r.decision === "upheld") await provenFalse(tx, r.subject_id, r.id, e.id);
  else await restored(tx, r.subject_id, r.id, e.id); // decided again the other way
});
// an appeal upheld against that report gives it all back
onEvent("appeal.decided", "vouches.provenFalse", async (e, tx) => {
  const a = await tx.selectFrom("appeals").innerJoin("reports", "reports.id", "appeals.report_id").select(["appeals.decision", "reports.id", "reports.kind", "reports.subject_id"]).where("appeals.id", "=", e.subjectId).executeTakeFirst();
  if (a?.kind === "claim" && a.decision === "upheld") await restored(tx, a.subject_id, a.id, e.id);
});

type T = Parameters<Parameters<typeof onEvent>[2]>[1];

async function provenFalse(tx: T, claimId: string, reportId: string, cause: string) {
  const c = await tx.selectFrom("claims").select(["id", "company_id", "line", "state"]).where("id", "=", claimId).forUpdate().executeTakeFirst();
  if (!c || c.state === "false") return;
  await tx.updateTable("claims").set({ state: "false", false_at: new Date(), false_report_id: reportId, updated_at: new Date() }).where("id", "=", c.id).execute();
  const vouches = await tx.selectFrom("vouches as v").innerJoin("companies as vc", "vc.id", "v.from_company_id")
    .select(["v.id", "v.link", "v.from_company_id", "v.offered_by_person_id", "vc.score", personCheckedSql(sql.ref("v.offered_by_person_id")).as("checked")])
    .where("v.claim_id", "=", c.id).where("v.kind", "=", "confirmation").where("v.state", "=", "confirmed").where("v.proven_false_at", "is", null).forUpdate("v").execute();
  const now = new Date();
  for (const v of vouches) {
    // the same points the claim gave through this voucher, worked out as the score counts them
    const lost = v.link ? claimPoints(voucherWeight(!!v.checked, v.score)) : 0;
    await tx.updateTable("vouches").set({ proven_false_at: now, points_lost: String(lost) }).where("id", "=", v.id).execute();
    await notify(tx, { personId: v.offered_by_person_id, companyId: v.from_company_id, category: "security", kind: "vouch.proven_false", href: "/vouches#given", eventId: cause,
      title: "A line you confirmed was proven false", body: `"${c.line.slice(0, 100)}" was reported and Pantara upheld it.${lost ? ` Your score loses the ${Math.ceil(lost)} ${Math.ceil(lost) === 1 ? "point" : "points"} it gave, for a year,` : ""} and you can't vouch for a year. You can appeal it from Help.` });
  }
  await emitEvent(tx, null, { name: "claim.proven_false", subjectType: "claim", subjectId: c.id, data: { companyId: c.company_id, reportId, voucherCompanyIds: [...new Set(vouches.map((v) => v.from_company_id))] } });
}

async function restored(tx: T, claimId: string, reportId: string, cause: string) {
  const c = await tx.selectFrom("claims").select(["id", "company_id", "state", "false_report_id"]).where("id", "=", claimId).forUpdate().executeTakeFirst();
  if (!c || c.state !== "false" || c.false_report_id !== reportId) return;
  await tx.updateTable("claims").set({ state: "live", false_at: null, false_report_id: null, updated_at: new Date() }).where("id", "=", c.id).execute();
  const back = await tx.updateTable("vouches").set({ proven_false_at: null, points_lost: null }).where("claim_id", "=", c.id).where("proven_false_at", "is not", null).returning(["from_company_id"]).execute();
  await emitEvent(tx, null, { name: "claim.proven_false", subjectType: "claim", subjectId: c.id, data: { companyId: c.company_id, reportId, restored: true, cause, voucherCompanyIds: [...new Set(back.map((v) => v.from_company_id))] } });
}
