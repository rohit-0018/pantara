// accounts.endSession / endOtherSessions / signOut / switchCompany — SPEC §Account · 7, §Settings · 3, §People · 7
import { z } from "zod";
import { defineAct, did, type ActContext } from "@/core/act";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { revokeAllSessions, revokeSession } from "@/core/session";
import { EndSessionInput, SwitchCompanyInput } from "../schema";

type Emit = ActContext<unknown>["emit"];

export const endSession = defineAct({
  name: "accounts.endSession",
  input: EndSessionInput,
  requires: "session",
  async run({ input, actor, tx, emit }) {
    const s = await tx.selectFrom("sessions").select(["id", "person_id", "revoked_at"]).where("id", "=", input.sessionId).executeTakeFirst();
    if (!s || s.revoked_at) throw new Refused("That session is already over.", "gone");
    may(actor, "session.end", { personId: s.person_id });
    await revokeSession(tx, s.id, "ended by the member");
    await emit({ name: "session.ended", subjectType: "session", subjectId: s.id, data: { byOwner: true } });
    return did(s.id === actor.sessionId ? "Signed out." : "That device is signed out.", { href: s.id === actor.sessionId ? "/enter" : "/settings#sessions" });
  },
});

export const endOtherSessions = defineAct({
  name: "accounts.endOtherSessions",
  input: z.object({}),
  requires: "session",
  async run({ actor, tx, emit }) {
    may(actor, "person.self", null);
    await revokeAllSessions(tx, actor.personId, "ended by the member", actor.sessionId);
    await emit({ name: "sessions.ended_others", subjectType: "person", subjectId: actor.personId });
    return did("Every other device is signed out.", { href: "/settings#sessions" });
  },
});

export const signOut = defineAct({
  name: "accounts.signOut",
  input: z.object({}),
  requires: "session",
  async run({ actor, tx, emit }) {
    may(actor, "session.own", null);
    await revokeSession(tx, actor.sessionId, "signed out");
    await emit({ name: "session.ended", subjectType: "session", subjectId: actor.sessionId, data: { byOwner: true } });
    return did("Signed out.", { href: "/welcome" });
  },
});

/** Put the session on a company, by the one rule: only a company the person is an active member of, and only one that may act (active or
 *  restricted). Used by Switch and by opening a notice for another company (26 N-2). Throws Refused otherwise. */
export async function actAs(tx: Tx, actor: Actor, companyId: string, emit?: Emit): Promise<{ companyId: string; name: string }> {
  const m = await tx.selectFrom("memberships").innerJoin("companies", "companies.id", "memberships.company_id")
    .select(["memberships.company_id", "companies.name", "companies.state"])
    .where("person_id", "=", actor.personId).where("company_id", "=", companyId).where("removed_at", "is", null).executeTakeFirst();
  if (!m) throw new Refused("You are not on that company's account.", "not-member");
  // the same filter sign-in's finish() uses: a suspended, removed or closed company cannot be switched back onto (24 A-1)
  if (m.state !== "active" && m.state !== "restricted") throw new Refused(`${m.name} is ${m.state}; you cannot act as it. Help has the appeal.`, "company-" + m.state);
  await tx.updateTable("sessions").set({ company_id: m.company_id, moved_from_company_id: null }).where("id", "=", actor.sessionId).execute(); // a chosen company: the "moved" note has done its work (27 P-2)
  if (emit) await emit({ name: "session.switched", subjectType: "session", subjectId: actor.sessionId, data: { companyId: m.company_id } });
  return { companyId: m.company_id, name: m.name };
}

export const switchCompany = defineAct({
  name: "accounts.switchCompany",
  input: SwitchCompanyInput,
  requires: "session",
  async run({ input, actor, tx, emit }) {
    may(actor, "session.own", null);
    const m = await actAs(tx, actor, input.companyId, emit);
    return did(`You are now acting as ${m.name}.`, { href: "/" });
  },
});

/** "Got it" on the note that this device was moved off a company it acted as (27 P-2). */
export const dismissMoved = defineAct({
  name: "accounts.dismissMoved",
  input: z.object({}),
  requires: "session",
  async run({ actor, tx }) {
    may(actor, "session.own", null);
    await tx.updateTable("sessions").set({ moved_from_company_id: null }).where("id", "=", actor.sessionId).execute();
    return did("Noted.");
  },
});
