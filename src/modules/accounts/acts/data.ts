// accounts.requestExport / requestDeletion / cancelDeletion — SPEC §Account · 13, 14, U7 (jobs that complete and report)
import { z } from "zod";
import { sql } from "kysely";
import { fmtDate } from "@/core/when";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { enqueue } from "@/core/jobs";
import { queueMail } from "@/core/ports/mailer";

export const DELETION_GRACE_DAYS = 7;

export const requestExport = defineAct({
  name: "accounts.requestExport",
  input: z.object({}),
  requires: "verified",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const running = await tx.selectFrom("data_exports").select("id").where("person_id", "=", actor.personId).where("state", "in", ["queued", "running"]).executeTakeFirst();
    if (running) return did("An export is already being built. We will email you when it is ready.", { href: "/settings#data" });
    const id = uuidv7();
    await tx.insertInto("data_exports").values({ id, person_id: actor.personId }).execute();
    await enqueue("accounts.export", { exportId: id, personId: actor.personId }, { tx });
    await emit({ name: "export.requested", subjectType: "person", subjectId: actor.personId, data: { exportId: id } });
    return did("We are building your file. You will get an email with a link when it is ready.", { href: "/settings#data", shows: { exportId: id } });
  },
});

export const requestDeletion = defineAct({
  name: "accounts.requestDeletion",
  input: z.object({ password: z.string().min(1).max(200), confirm: z.literal("delete my account") }),
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const p = await tx.selectFrom("persons").select(["password_hash", "state", "email"]).where("id", "=", actor.personId).executeTakeFirstOrThrow();
    const { verifyPassword } = await import("@/core/secret");
    if (!(await verifyPassword(input.password, p.password_hash))) throw new Refused("Your password is not right.", "wrong-password");
    if (p.state === "deletion_requested") throw new Refused("Your account is already closing.", "already");
    const soleOwner = await tx.selectFrom("memberships as m").select("m.company_id")
      .where("m.person_id", "=", actor.personId).where("m.role", "=", "owner").where("m.removed_at", "is", null)
      .where((eb) => eb.not(eb.exists(eb.selectFrom("memberships as o").select("o.id").whereRef("o.company_id", "=", "m.company_id").where("o.role", "=", "owner").where("o.removed_at", "is", null).whereRef("o.person_id", "<>", "m.person_id"))))
      .execute();
    if (soleOwner.length) throw new Refused("You are the only owner of a company. Hand it over or close it first.", "sole-owner");
    const when = new Date(Date.now() + DELETION_GRACE_DAYS * 86400_000);
    const id = uuidv7();
    await tx.insertInto("deletion_requests").values({ id, person_id: actor.personId, scheduled_for: when }).execute();
    await tx.updateTable("persons").set({ state: "deletion_requested" }).where("id", "=", actor.personId).execute();
    await enqueue("accounts.delete", { requestId: id, personId: actor.personId }, { tx, runAt: when });
    await queueMail(tx, { to: p.email, template: "deletion-scheduled", data: { when: when.toISOString().slice(0, 10) } });
    await emit({ name: "deletion.requested", subjectType: "person", subjectId: actor.personId, data: { scheduledFor: when.toISOString() } });
    return did(`Your account closes on ${fmtDate(when, actor.settings)}. Completed work stays on the record; everything personal is removed. Sign in before then to cancel.`, { href: "/settings#data" });
  },
});

export const cancelDeletion = defineAct({
  name: "accounts.cancelDeletion",
  input: z.object({}),
  requires: "verified",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const r = await tx.selectFrom("deletion_requests").select("id").where("person_id", "=", actor.personId).where("state", "=", "scheduled").executeTakeFirst();
    if (!r) throw new Refused("Nothing is scheduled.", "nothing");
    await tx.updateTable("deletion_requests").set({ state: "cancelled" }).where("id", "=", r.id).execute();
    await tx.updateTable("persons").set({ state: "active" }).where("id", "=", actor.personId).execute();
    await tx.updateTable("jobs_queue").set({ done_at: new Date(), error: "cancelled" }).where("kind", "=", "accounts.delete").where("done_at", "is", null)
      .where(sql<boolean>`payload->>'requestId' = ${r.id}`).execute();
    await emit({ name: "deletion.cancelled", subjectType: "person", subjectId: actor.personId });
    return did("Cancelled. Your account stays.", { href: "/settings#data" });
  },
});
