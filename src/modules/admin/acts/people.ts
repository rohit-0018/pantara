// admin.setPersonState — an operator stops a person from signing in, or lets them back, with a reason they are told (SPEC §Administration · 5, U4; status report 2026-12-11, B11)
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { notify } from "@/core/notify";
import { revokeAllSessions } from "@/core/session";
import { PersonStateInput } from "../schema";

export const setPersonState = defineAct({
  name: "admin.setPersonState",
  input: PersonStateInput,
  requires: "operator",
  async run({ input, actor, tx, emit }) {
    may(actor, "operator", null);
    const p = await tx.selectFrom("persons").select(["id", "name", "email", "state", "is_operator", "suspended_at"]).where("id", "=", input.personId).forUpdate().executeTakeFirst();
    if (!p || p.state === "deleted") throw new Refused("No such person.", "not-found");
    if (p.is_operator) throw new Refused("An operator's account is not suspended from here.", "is-operator");
    const stop = input.state === "suspended", who = p.name ?? p.email;
    if (stop === !!p.suspended_at) throw new Refused(stop ? `${who} is already suspended.` : `${who} is not suspended.`, "same-state");
    await tx.updateTable("persons").set({ suspended_at: stop ? new Date() : null, suspended_reason: stop ? input.reason : null }).where("id", "=", p.id).execute();
    if (stop) await revokeAllSessions(tx, p.id, "suspended by an operator");
    await audit(tx, actor, "admin.setPersonState", "person", p.id, input.reason, { from: stop ? "active" : "suspended", to: input.state });
    const ev = await emit({ name: "person.state_changed", subjectType: "person", subjectId: p.id, data: { to: input.state, reason: input.reason } });
    await notify(tx, { personId: p.id, category: "security", kind: `person.${input.state}`, title: stop ? "Your Pantara account is suspended" : "Your Pantara account is active again",
      body: `${input.reason.replace(/[.!?]+$/, "")}.${stop ? " You cannot sign in while it is suspended. If you think this is wrong, write to support from Help." : " You can sign in again."}`, href: "/help#reach", eventId: ev.id });
    return did(stop ? `${who} is suspended, signed out everywhere and told why.` : `${who} can sign in again, and was told.`, { href: `/ops/people/${p.id}` });
  },
});
