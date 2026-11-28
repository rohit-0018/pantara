// Stripe Identity's result on a person check (identity.provider_result, from the Stripe webhook in money/jobs.ts): verified passes the check,
// requires_input or canceled does not pass it, the reason kept for the member's Settings. Only a started check of provider stripe with that
// session is touched, once; the member is told in the same fixed words an operator's decision uses.
import { onEvent, emitEvent } from "@/core/events";
import { notify, notifyCompany } from "@/core/notify";
import { KIND_LABEL } from "./schema";

const REASON: Record<string, string> = {
  document_expired: "the document has expired", document_unverified_other: "the document could not be verified", document_type_not_supported: "that kind of document is not accepted",
  selfie_face_mismatch: "the selfie did not match the document", selfie_unverified_other: "the selfie could not be verified", consent_declined: "consent was declined",
  under_supported_age: "the person is under the supported age", country_not_supported: "that country is not supported yet",
};

onEvent("identity.provider_result", "verification.stripeResult", async (e, tx) => {
  const d = e.data as { provider?: string; ref?: string; status?: string; reason?: string };
  if (d.provider !== "stripe" || !d.ref) return;
  const row = await tx.selectFrom("identity_checks").selectAll().where("provider", "=", "stripe").where("provider_ref", "=", d.ref).where("state", "=", "started").forUpdate().executeTakeFirst();
  if (!row) return; // decided already, or not ours: a repeated webhook changes nothing
  const passed = d.status === "verified";
  const why = d.status === "canceled" ? "The check was cancelled before it finished." : `Stripe could not verify it: ${REASON[d.reason ?? ""] ?? "the document or selfie could not be verified"}.`;
  await tx.updateTable("identity_checks").set({ state: passed ? "passed" : "failed", checked_by: "stripe", checked_at: new Date(), notes: passed ? row.notes : why }).where("id", "=", row.id).execute();
  const ev = await emitEvent(tx, null, { name: passed ? "identity.passed" : "identity.failed", subjectType: row.company_id ? "company" : "person", subjectId: row.company_id ?? row.person_id!, data: { checkId: row.id, kind: row.kind, provider: "stripe" } });
  const label = KIND_LABEL[row.kind as keyof typeof KIND_LABEL];
  const n = { category: "security" as const, kind: `identity.${passed ? "passed" : "failed"}`, title: passed ? `${label} passed` : `${label} did not pass`,
    body: passed ? "It is recorded with the date and who checked it." : "The reason is on your Settings page, under Verification. Start another check from there, or reach support from Help.",
    href: "/settings#verification", eventId: ev.id };
  if (row.company_id) await notifyCompany(tx, row.company_id, n);
  else await notify(tx, { ...n, personId: row.person_id! });
});
