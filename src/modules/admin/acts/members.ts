// admin.setMemberState — SPEC §Administration · 5, U4 "transitions that record a reason", shown to them
import { defineAct, did, type ActContext } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { audit } from "@/core/audit";
import { notifyCompany } from "@/core/notify";
import { MemberStateInput } from "../schema";

export type MemberState = "active" | "restricted" | "suspended" | "removed";

const ALLOWED: Record<string, string[]> = {
  active: ["restricted", "suspended", "removed"],
  restricted: ["active", "suspended", "removed"],
  suspended: ["active", "restricted", "removed"],
  removed: ["active"],
};

const TOLD: Record<string, string> = {
  active: "Your company is active again",
  restricted: "Your company is restricted",
  suspended: "Your company is suspended",
  removed: "Your company was removed",
};

/** What each state stops, said with the notice (26 N-10). */
export const SAYS: Record<string, string> = {
  restricted: "While it is restricted it can finish and be paid for work it holds, but cannot post jobs or Wire posts.",
  suspended: "While it is suspended nobody can act as it.",
  removed: "It no longer lists or acts.",
};

/** The one path a company changes state by: the row and its reason, its sessions, the audit row, the event and the owners told.
 *  An upheld appeal lifts a restriction through here too, so the two can never drift apart (G.md D1). */
export async function changeMemberState(
  { actor, tx, emit }: Pick<ActContext<unknown>, "actor" | "tx" | "emit">,
  companyId: string, state: MemberState, reason: string, data: Record<string, unknown> = {},
): Promise<{ name: string; from: string }> {
  const co = await tx.selectFrom("companies").select(["id", "name", "state"]).where("id", "=", companyId).forUpdate().executeTakeFirst();
  if (!co) throw new Refused("No such company.", "not-found");
  if (co.state === state) throw new Refused(`${co.name} is already ${state}.`, "same-state");
  if (!ALLOWED[co.state]?.includes(state)) throw new Refused(`${co.state} cannot become ${state}.`, "bad-transition");
  await tx.updateTable("companies").set({ state, state_reason: reason }).where("id", "=", co.id).execute();
  if (state === "suspended" || state === "removed") {
    // Acting sessions on this company stop at the next request; people keep their personal sign-in.
    await tx.updateTable("sessions").set({ company_id: null }).where("company_id", "=", co.id).where("revoked_at", "is", null).execute();
  }
  if (co.state === "suspended" && (state === "active" || state === "restricted")) {
    // restored: its people are back in it on their next request, without signing out and in (QA row 33)
    await tx.updateTable("sessions").set({ company_id: co.id }).where("company_id", "is", null).where("revoked_at", "is", null)
      .where("person_id", "in", tx.selectFrom("memberships").select("person_id").where("company_id", "=", co.id).where("removed_at", "is", null)).execute();
  }
  await audit(tx, actor, "admin.setMemberState", "company", co.id, reason, { from: co.state, to: state, ...data });
  const ev = await emit({ name: "company.state_changed", subjectType: "company", subjectId: co.id, data: { from: co.state, to: state, reason } });
  // the appeal of this company, wherever it sits on Help for someone on several (26 N-27); the reason is the operator's sentence to the member
  await notifyCompany(tx, co.id, { category: "security", kind: `company.${state}`, title: `${TOLD[state]!}: ${co.name}`, body: `${reason.replace(/[.!?]+$/, "")}.${SAYS[state] ? ` ${SAYS[state]} You can appeal from Help.` : ""}`, href: `/help?for=${co.id}#appeal-${co.id}`, names: [co.name], eventId: ev.id });
  if ((state === "suspended" || state === "removed") && co.state !== "suspended" && co.state !== "removed") await tellCounterparties(tx, co, state, ev.id);
  return { name: co.name, from: co.state };
}

/** A company that can no longer act leaves live work on both sides: each counterparty is told, once, with what it can do now (27 S-2).
 *  The poster of a job it holds can take an undelivered job back at once (jobs.takeBack), or dispute a delivered one. */
async function tellCounterparties(tx: Pick<ActContext<unknown>, "tx">["tx"], co: { id: string; name: string }, state: "suspended" | "removed", eventId: string) {
  const live = await tx.selectFrom("jobs").select(["code", "title", "state", "company_id", "holder_company_id"]).where("state", "in", ["accepted", "delivered", "disputed"])
    .where((eb) => eb.or([eb("holder_company_id", "=", co.id), eb("company_id", "=", co.id)])).execute();
  for (const j of live) {
    const held = j.holder_company_id === co.id; // it holds this one; otherwise it posted it
    const to = held ? j.company_id : j.holder_company_id!;
    const now = held ? (j.state === "accepted" ? "You can take the job back from its page now; any held money goes back to you." : j.state === "delivered" ? "It was delivered: confirm it, or dispute it and an operator decides." : "An operator still decides the dispute.")
      : (j.state === "accepted" ? "You can still deliver it or hand it back. If it is not settled, an operator decides; ask from Help." : "Its confirmation or dispute waits on an operator now; ask from Help.");
    await notifyCompany(tx, to, { category: "jobs", kind: "job.counterparty_gone", names: [co.name], title: `${co.name} was ${state} · ${j.code} ${j.title.slice(0, 30)}`, body: `${co.name} can no longer act on Pantara. ${now}`, href: `/jobs/${j.code}`, eventId });
  }
}

export const setMemberState = defineAct({
  name: "admin.setMemberState",
  input: MemberStateInput,
  requires: "operator",
  async run(ctx) {
    may(ctx.actor, "operator", null);
    const { name } = await changeMemberState(ctx, ctx.input.companyId, ctx.input.state, ctx.input.reason);
    return did(`${name} is now ${ctx.input.state}. The owners were told why.`, { href: `/ops/members/${ctx.input.companyId}` });
  },
});
