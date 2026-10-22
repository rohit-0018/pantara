// accounts.verifyEmail / resendCode / correctEmail — SPEC §Account · 2, 3
import "../mail";
import { safePath } from "@/core/public-routes";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { within } from "@/core/rate";
import { may } from "@/core/authz";
import { VerifyInput, CorrectEmailInput } from "../schema";
import { issueCode, spendCode } from "@/core/codes";
import { queueMail } from "@/core/ports/mailer";
import type { Tx } from "@/core/db/client";
import { takeClaimedInvites, tellJoined } from "@/modules/companies/acts/invite-seats";
import { z } from "zod";

/** Sends the confirmation code to `target`. An address that already has another account gets no code (the person cannot confirm
 *  it, as they could not anyway) and its owner gets the "already registered" mail; on screen both read the same (design/22 A2). */
async function sendCode(tx: Tx, personId: string, target: string) {
  const taken = await tx.selectFrom("persons").select("id").where("email", "=", target).where("id", "<>", personId).executeTakeFirst();
  await issueCode(tx, personId, "verify", target, "verify-code", { withhold: !!taken });
  if (taken) await queueMail(tx, { to: target, template: "already-registered", data: {} });
}

/** The address the newest code went to: the person's own, or one they corrected to that turned out to have an account. */
async function lastTarget(tx: Tx, personId: string, email: string): Promise<string> {
  const row = await tx.selectFrom("email_codes").select("target_email").where("person_id", "=", personId).where("purpose", "=", "verify").orderBy("created_at", "desc").limit(1).executeTakeFirst();
  return row?.target_email ?? email;
}

export const verifyEmail = defineAct({
  name: "accounts.verifyEmail",
  input: VerifyInput,
  requires: "session",
  rate: { gate: "code.person", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    if (actor.verified) {
      const destination = actor.companyId ? safePath(input.to, "/") : (input.to && input.to !== "/" ? safePath(input.to) : "/start?step=who");
      return did("Your address is already confirmed.", { href: destination });
    }
    const { targetEmail } = await spendCode(tx, actor.personId, "verify", input.code);
    if (targetEmail && targetEmail.toLowerCase() !== actor.email.toLowerCase()) throw new Refused("That code is not right.", "wrong-code");
    await tx.updateTable("persons").set({ verified_at: new Date() }).where("id", "=", actor.personId).execute();
    await emit({ name: "person.verified", subjectType: "person", subjectId: actor.personId });
    // a colleague's invitation held a seat for this person: it is theirs now that the address is proved (SPEC §People · 2)
    const seats = await takeClaimedInvites(tx, actor.personId, actor.email, actor.sessionId);
    for (const j of seats.joined) {
      const ev = await emit({ name: "member.joined", subjectType: "company", subjectId: j.companyId, data: { personId: actor.personId, role: j.role } });
      await tellJoined(tx, j, { personId: actor.personId, name: actor.personName ?? actor.email }, ev.id); // owners hear a join at sign-up too (27 P-8)
    }
    const destination = seats.joined.length
      ? safePath(input.to, "/")
      : (input.to && input.to !== "/" ? safePath(input.to) : "/start?step=who");
    return did(seats.says ? `Confirmed. ${seats.says}` : "Confirmed. You can act now.", { href: destination });
  },
});

export const resendCode = defineAct({
  name: "accounts.resendCode",
  input: z.object({}),
  requires: "session",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    if (actor.verified) return did("Your address is already confirmed.", { href: "/" });
    const v = await within("code.person", actor.personId);
    if (!v.ok) throw new Refused(v.says, "rate-limited");
    const target = await lastTarget(tx, actor.personId, actor.email);
    await sendCode(tx, actor.personId, target);
    await emit({ name: "code.resent", subjectType: "person", subjectId: actor.personId });
    return did(`A new code is on its way to ${target}.`, { href: "/verify" });
  },
});

/** Before the first code is entered, the address can be corrected (SPEC §Account · 3). */
export const correctEmail = defineAct({
  name: "accounts.correctEmail",
  input: CorrectEmailInput,
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    if (actor.verified) throw new Refused("Your address is confirmed; change it from Settings instead.", "already-verified");
    const v = await within("code.person", actor.personId);
    if (!v.ok) throw new Refused(v.says, "rate-limited");
    // the same answer whether or not the address has an account (sign-in, join and reset all keep that secret); when it has one,
    // this person's own address stays as it was and the code goes nowhere, and the address's owner is told by email instead
    const taken = await tx.selectFrom("persons").select("id").where("email", "=", input.email).where("id", "<>", actor.personId).executeTakeFirst();
    if (!taken) await tx.updateTable("persons").set({ email: input.email }).where("id", "=", actor.personId).execute();
    await sendCode(tx, actor.personId, input.email);
    await emit({ name: "email.corrected", subjectType: "person", subjectId: actor.personId, data: { to: input.email } }); // nothing here says whether it had an account: the export hands this row back
    return did(`Updated. A code is on its way to ${input.email}.`, { href: "/verify" });
  },
});
