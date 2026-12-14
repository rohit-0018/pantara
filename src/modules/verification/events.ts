// Stripe Identity's result on a person check (identity.provider_result, from the Stripe webhook in money/jobs.ts): verified passes the check,
// requires_input or canceled does not pass it, the reason kept for the member's Settings. Only a started check of provider stripe with that
// session is touched, once; the member is told in the same fixed words an operator's decision uses. When Stripe cannot decide (its
// "unverified_other" reasons), the check waits for a person at Pantara instead of failing (Checklist 17: "A person at Pantara only steps
// in when Stripe can't decide"). A payee's finished Stripe sign-up to get paid is their identity check (Checklist 16.1).
import { sql } from "kysely";
import { onEvent, emitEvent } from "@/core/events";
import { notify, notifyCompany } from "@/core/notify";
import { uuidv7 } from "@/core/ids";
import { KIND_LABEL } from "./schema";

const REASON: Record<string, string> = {
  document_expired: "the document has expired", document_unverified_other: "the document could not be verified", document_type_not_supported: "that kind of document is not accepted",
  selfie_face_mismatch: "the selfie did not match the document", selfie_unverified_other: "the selfie could not be verified", consent_declined: "consent was declined",
  under_supported_age: "the person is under the supported age", country_not_supported: "that country is not supported yet",
};

/** Stripe's reasons that mean it could not decide, not that the document or selfie failed: these go to a person. */
const UNDECIDED = new Set(["document_unverified_other", "selfie_unverified_other", "id_number_unverified_other"]);

onEvent("identity.provider_result", "verification.stripeResult", async (e, tx) => {
  const d = e.data as { provider?: string; ref?: string; status?: string; reason?: string };
  if (d.provider !== "stripe" || !d.ref) return;
  const row = await tx.selectFrom("identity_checks").selectAll().where("provider", "=", "stripe").where("provider_ref", "=", d.ref).where("state", "=", "started").forUpdate().executeTakeFirst();
  if (!row) return; // decided already, or not ours: a repeated webhook changes nothing
  if (d.status === "requires_input" && UNDECIDED.has(d.reason ?? "")) {
    if (row.needs_review) return;
    await tx.updateTable("identity_checks").set({ needs_review: true, notes: `Stripe could not decide: ${REASON[d.reason!]}. A person at Pantara looks at it in Stripe.` }).where("id", "=", row.id).execute();
    const n = { category: "security" as const, kind: "identity.review", title: `${KIND_LABEL[row.kind as keyof typeof KIND_LABEL]}: a person at Pantara is looking at it`,
      body: "Stripe could not decide on its own, so a person at Pantara checks what you sent. You hear when it is decided; there is nothing to do now.", href: "/settings#verification" };
    if (row.company_id) await notifyCompany(tx, row.company_id, n);
    else await notify(tx, { ...n, personId: row.person_id! });
    return;
  }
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

/** Checklist 16.1: Stripe checked who the payee is when they signed up to get paid, so that counts as their identity check; they are not
 *  checked twice. The person is whoever opened the account (the actor on payout_destination.added). Once: nothing when they passed already. */
onEvent("payout_destination.ready", "verification.connectChecked", async (e, tx) => {
  const d = e.data as { destinationId?: string; rail?: string };
  if (d.rail !== "stripe" || !d.destinationId) return;
  const added = await tx.selectFrom("events").select("actor_person_id").where("name", "=", "payout_destination.added").where(sql<boolean>`data->>'destinationId' = ${d.destinationId}`).where("actor_person_id", "is not", null).orderBy("at", "asc").executeTakeFirst();
  const personId = added?.actor_person_id;
  if (!personId) return;
  const done = await tx.selectFrom("identity_checks").select("id").where("kind", "=", "person").where("state", "=", "passed").where("person_id", "=", personId).executeTakeFirst();
  if (done) return;
  const id = uuidv7();
  await tx.insertInto("identity_checks").values({ id, person_id: personId, company_id: e.subjectId, kind: "person", provider: "stripe", state: "passed", checked_by: "stripe", checked_at: new Date(),
    notes: "Stripe checked who you are when you signed up to get paid." }).execute();
  // a check they started and never finished is no longer needed
  await tx.updateTable("identity_checks").set({ state: "expired", checked_by: "stripe", checked_at: new Date(), notes: "Not needed: Stripe checked who you are when you signed up to get paid." })
    .where("kind", "=", "person").where("person_id", "=", personId).where("state", "=", "started").execute();
  const ev = await emitEvent(tx, null, { name: "identity.passed", subjectType: "person", subjectId: personId, data: { checkId: id, kind: "person", provider: "stripe", via: "connect" } });
  await notify(tx, { personId, category: "security", kind: "identity.passed", title: "Identity check passed", body: "Stripe checked who you are when you signed up to get paid, so that is your identity check. Accept opens on every job.", href: "/settings#verification", eventId: ev.id });
});
