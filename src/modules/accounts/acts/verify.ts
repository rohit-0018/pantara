// accounts.verifyEmail / resendCode / correctEmail — SPEC §Account · 2, 3
import "../mail";
import { safePath } from "@/core/public-routes";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { within } from "@/core/rate";
import { may } from "@/core/authz";
import { VerifyInput, CorrectEmailInput } from "../schema";
import { issueCode, spendCode } from "@/core/codes";
import { z } from "zod";

export const verifyEmail = defineAct({
  name: "accounts.verifyEmail",
  input: VerifyInput,
  requires: "session",
  rate: { gate: "code.person", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    if (actor.verified) return did("Your address is already confirmed.", { href: "/" });
    await spendCode(tx, actor.personId, "verify", input.code);
    await tx.updateTable("persons").set({ verified_at: new Date() }).where("id", "=", actor.personId).execute();
    await emit({ name: "person.verified", subjectType: "person", subjectId: actor.personId });
    return did("Confirmed. You can act now.", { href: safePath(input.to) });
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
    await issueCode(tx, actor.personId, "verify", actor.email, "verify-code");
    await emit({ name: "code.resent", subjectType: "person", subjectId: actor.personId });
    return did(`A new code is on its way to ${actor.email}.`, { href: "/verify" });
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
    const taken = await tx.selectFrom("persons").select("id").where("email", "=", input.email).where("id", "<>", actor.personId).executeTakeFirst();
    if (taken) throw new Refused("That address already has an account. Sign in with it instead.", "taken");
    await tx.updateTable("persons").set({ email: input.email }).where("id", "=", actor.personId).execute();
    await issueCode(tx, actor.personId, "verify", input.email, "verify-code");
    await emit({ name: "email.corrected", subjectType: "person", subjectId: actor.personId, data: { to: input.email } });
    return did(`Updated. A code is on its way to ${input.email}.`, { href: "/verify" });
  },
});
