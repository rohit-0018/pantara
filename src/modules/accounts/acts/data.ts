// accounts.requestExport / requestDeletion / cancelDeletion — SPEC §Account · 13, 14, U7 (jobs that complete and report)
import { z } from "zod";
import { sql } from "kysely";
import { fmtDate } from "@/core/when";
import { notify } from "@/core/notify";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { enqueue } from "@/core/jobs";
import { queueMail } from "@/core/ports/mailer";
import { closingPlan, closingBlocked } from "../closing";
import { NO_PASSWORD_YET } from "../login-words";

export const DELETION_GRACE_DAYS = 7;
export const CLOSE_PHRASE = "delete my account";

export const requestExport = defineAct({
  name: "accounts.requestExport",
  input: z.object({}),
  requires: "verified",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    const running = await tx.selectFrom("data_exports").select("id").where("person_id", "=", actor.personId).where("state", "in", ["queued", "running"]).executeTakeFirst();
    if (running) return did("Your export is already being built; an email follows when it is ready.", { href: "/settings#data" });
    const id = uuidv7();
    await tx.insertInto("data_exports").values({ id, person_id: actor.personId }).execute();
    await enqueue("accounts.export", { exportId: id, personId: actor.personId }, { tx });
    await emit({ name: "export.requested", subjectType: "person", subjectId: actor.personId, data: { exportId: id } });
    return did("Building your file. The link arrives by email.", { href: "/settings#data", shows: { exportId: id } });
  },
});

/** Closing (and keeping) your own account needs your password, not a confirmed address: an account made with a mistyped one could never be
 *  closed (status report 2026-12-11, B07). */
export const requestDeletion = defineAct({
  name: "accounts.requestDeletion",
  input: z.object({ password: z.string().min(1, "Enter your password.").max(200), confirm: z.literal(CLOSE_PHRASE, { errorMap: () => ({ message: `Type "${CLOSE_PHRASE}" exactly, in small letters, to close the account.` }) }) }),
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const p = await tx.selectFrom("persons").select(["password_hash", "state", "email"]).where("id", "=", actor.personId).executeTakeFirstOrThrow();
    const { verifyPassword, hasPassword } = await import("@/core/secret");
    if (!hasPassword(p.password_hash)) throw new Refused(NO_PASSWORD_YET, "no-password");
    if (!(await verifyPassword(input.password, p.password_hash))) throw new Refused("Your password is not right.", "wrong-password");
    if (p.state === "deletion_requested") throw new Refused("Your account is already closing.", "already");
    // a company the person alone is on closes with them; one with other people on it waits for a new owner; live work waits to finish
    const plan = await closingPlan(tx, actor.personId);
    const why = closingBlocked(plan);
    if (why) throw new Refused(why, plan.handOver.length ? "sole-owner" : "live-work");
    const closes = plan.closes.map((c) => c.kind === "individual" ? `your record @${c.handle}` : c.name);
    const when = new Date(Date.now() + DELETION_GRACE_DAYS * 86400_000);
    const id = uuidv7();
    await tx.insertInto("deletion_requests").values({ id, person_id: actor.personId, scheduled_for: when }).execute();
    await tx.updateTable("persons").set({ state: "deletion_requested" }).where("id", "=", actor.personId).execute();
    await enqueue("accounts.delete", { requestId: id, personId: actor.personId }, { tx, runAt: when });
    const ev = await emit({ name: "deletion.requested", subjectType: "person", subjectId: actor.personId, data: { scheduledFor: when.toISOString() } });
    // through the one path, so it stands on the notifications page too (26 N-25); the date in the person's own zone and format (26 N-17)
    const day = fmtDate(when, actor.settings);
    await notify(tx, { personId: actor.personId, category: "security", kind: "account.deletion_scheduled", title: `Your Pantara account closes on ${day}`, body: "Sign in before then and cancel from Settings if you change your mind.", href: "/settings#data", eventId: ev.id,
      mail: { to: p.email, template: "deletion-scheduled", data: { when: day, closes: closes.join(", ") } } });
    return did(`Your account closes on ${fmtDate(when, actor.settings)}. Completed work stays on the record; everything personal is removed${closes.length ? `, and ${closes.join(", ")} closes with it` : ""}. Sign in before then to cancel.`, { href: "/settings#data" });
  },
});

export const cancelDeletion = defineAct({
  name: "accounts.cancelDeletion",
  input: z.object({}),
  requires: "session",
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
