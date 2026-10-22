// companies.requestToJoin / decideJoinRequest — "a company that's already on Pantara": ask, the owner answers (Kirill 2026-10-21, stage 3)
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notify, notifyCompany } from "@/core/notify";
import { RequestToJoinInput, DecideJoinRequestInput } from "../schema";

export const requestToJoin = defineAct({
  name: "companies.requestToJoin",
  input: RequestToJoinInput,
  requires: "verified",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    // a company found in the directory gets the request; one not found keeps what was typed, so Pantara can look for it later
    const company = input.companyId
      ? await tx.selectFrom("companies").select(["id", "name"]).where("id", "=", input.companyId).where("kind", "=", "company").where("state", "=", "active").executeTakeFirst()
      : null;
    if (input.companyId && !company) throw new Refused("That company is not on Pantara.", "not-found");
    if (company) {
      const on = await tx.selectFrom("memberships").select("id").where("person_id", "=", actor.personId).where("company_id", "=", company.id).where("removed_at", "is", null).executeTakeFirst();
      if (on) throw new Refused(`You are already on ${company.name}.`, "already-member");
      const open = await tx.selectFrom("join_requests").select("id").where("person_id", "=", actor.personId).where("company_id", "=", company.id).where("state", "=", "open").executeTakeFirst();
      if (open) return did(`Your request is with ${company.name} already.`, { href: "/start?step=sectors" });
    }
    const mine = await tx.selectFrom("join_requests").select(["company_id", "state", "decided_at"]).where("person_id", "=", actor.personId).execute();
    if (mine.filter((m) => m.state === "open").length >= 5) throw new Refused("You have five requests waiting already. Wait for an answer to one of them first.", "too-many");
    const week = Date.now() - 7 * 86_400_000;
    if (company && mine.some((m) => m.company_id === company.id && m.state === "declined" && m.decided_at && m.decided_at.getTime() > week)) throw new Refused(`${company.name} said no this week. You can ask again after seven days.`, "declined-recently");
    const id = uuidv7();
    await tx.insertInto("join_requests").values({ id, person_id: actor.personId, company_id: company?.id ?? null, typed_name: company ? null : input.typedName || null, typed_website: company ? null : input.typedWebsite || null }).execute();
    const ev = await emit({ name: "join_request.made", subjectType: company ? "company" : "person", subjectId: company?.id ?? actor.personId, data: { requestId: id, personId: actor.personId } });
    if (company) await notifyCompany(tx, company.id, { category: "system", kind: "join_request.made", title: `${actor.personName ?? actor.email} asks to join ${company.name}`, href: `/inbox/requests#${id}`, eventId: ev.id, names: [company.name] }, { roles: ["owner"] });
    const says = company ? `Request sent. You're on Pantara as yourself until ${company.name} answers.` : "Saved. Pantara looks for that company; you're on Pantara as yourself meanwhile.";
    return did(says, { href: "/start?step=sectors", shows: { requestId: id } });
  },
});

export const decideJoinRequest = defineAct({
  name: "companies.decideJoinRequest",
  input: DecideJoinRequestInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.manage_members", null);
    const r = await tx.selectFrom("join_requests").selectAll().where("id", "=", input.requestId).where("company_id", "=", actor.companyId!).forUpdate().executeTakeFirst();
    if (!r) throw new Refused("That request is not for this company.", "not-found");
    if (r.state !== "open") throw new Refused("That request has been answered already.", "gone");
    const who = await tx.selectFrom("persons").select("state").where("id", "=", r.person_id).executeTakeFirst();
    if (who?.state !== "active") throw new Refused("That account is no longer on Pantara.", "gone");
    if (input.accept) {
      const existing = await tx.selectFrom("memberships").select(["id", "removed_at"]).where("person_id", "=", r.person_id).where("company_id", "=", actor.companyId!).executeTakeFirst();
      if (existing && existing.removed_at) await tx.updateTable("memberships").set({ role: input.role, removed_at: null, created_by: actor.personId }).where("id", "=", existing.id).execute();
      else if (!existing) await tx.insertInto("memberships").values({ id: uuidv7(), person_id: r.person_id, company_id: actor.companyId!, role: input.role, created_by: actor.personId }).execute();
    }
    await tx.updateTable("join_requests").set({ state: input.accept ? "accepted" : "declined", role: input.accept ? input.role : null, decided_by: actor.personId, decided_at: new Date() }).where("id", "=", r.id).execute();
    const ev = await emit({ name: input.accept ? "member.joined" : "join_request.declined", subjectType: "company", subjectId: actor.companyId!, data: { personId: r.person_id, requestId: r.id, role: input.accept ? input.role : null } });
    await notify(tx, { personId: r.person_id, category: "system", kind: input.accept ? "join_request.accepted" : "join_request.declined", title: input.accept ? `You are on ${actor.companyName} as ${input.role}` : `${actor.companyName} said no to your request`, href: input.accept ? `/record/${actor.companyHandle}` : "/start?step=find", eventId: ev.id, names: [actor.companyName ?? ""] });
    return did(input.accept ? `Added as ${input.role}.` : "Declined.", { href: "/inbox/requests" });
  },
});
