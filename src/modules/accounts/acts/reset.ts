// accounts.requestReset / resetPassword — SPEC §Account · 6, U6 (reset invalidates every session)
import "../mail";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { within } from "@/core/rate";
import { hashPassword, isWeakPassword } from "@/core/secret";
import { revokeAllSessions } from "@/core/session";
import { notify } from "@/core/notify";
import { RequestResetInput, ResetInput } from "../schema";
import { issueCode, spendCode } from "@/core/codes";
import { rememberPassword } from "./credentials";

const SAME_ANSWER = "If that address has an account, a code is on its way.";

export const requestReset = defineAct({
  name: "accounts.requestReset",
  input: RequestResetInput,
  requires: "none",
  async run({ input, tx, emit }) {
    const v = await within("reset.email", input.email);
    if (!v.ok) throw new Refused(v.says, "rate-limited");
    const person = await tx.selectFrom("persons").select(["id", "state"]).where("email", "=", input.email).executeTakeFirst();
    if (person && person.state !== "deleted") {
      await issueCode(tx, person.id, "reset", input.email, "reset-code");
      await emit({ name: "password.reset_requested", subjectType: "person", subjectId: person.id });
    }
    return did(SAME_ANSWER, { href: `/reset?email=${encodeURIComponent(input.email)}` }); // the address they typed, carried over; known or not
  },
});

export const resetPassword = defineAct({
  name: "accounts.resetPassword",
  input: ResetInput,
  requires: "none",
  async run({ input, tx, emit }) {
    const person = await tx.selectFrom("persons").select(["id", "verified_at"]).where("email", "=", input.email).executeTakeFirst();
    // code.person is keyed on the person everywhere, so a reset and a verify share one budget; an unknown address is keyed on itself (24 L-17)
    const v = await within("code.person", person?.id ?? input.email);
    if (!v.ok) throw new Refused(v.says, "rate-limited");
    if (isWeakPassword(input.password)) throw new Refused("That password is on the common list. Pick a longer, rarer one.", "weak-password");
    if (!person) throw new Refused("That code is not right.", "wrong-code");
    await spendCode(tx, person.id, "reset", input.code);
    await rememberPassword(tx, person.id); // the undo window still accepts the one replaced (28 K-1)
    await tx.updateTable("persons").set({ password_hash: await hashPassword(input.password), verified_at: person.verified_at ?? new Date() }).where("id", "=", person.id).execute();
    await revokeAllSessions(tx, person.id, "password reset");
    const ev = await emit({ name: "password.reset", subjectType: "person", subjectId: person.id });
    await notify(tx, { personId: person.id, category: "security", kind: "security.password_reset", title: "Your Pantara password was reset", body: "Every device was signed out. If that was not you, reset it again and reach support.", href: "/settings#security", eventId: ev.id,
      mail: { to: input.email, template: "password-reset-done", data: {} } }); // through the one path, keeping its own mail (gap P4-7)
    return did("Password reset. Every device was signed out; sign in again.", { href: "/enter" });
  },
});
