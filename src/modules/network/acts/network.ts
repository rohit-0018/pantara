// network.askIntroduction / setAvailability — SPEC §The network · 5, 7, U4, U5; Pantara-Plans.pdf p3-p4 (introductions by plan, routes)
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notifyCompany } from "@/core/notify";
import { mayWrite, noteWhy } from "@/modules/messages/contact";
import { AskIntroductionInput, AvailabilityInput } from "../schema";
import { fmtDate } from "@/core/when";
import { linkBetween, introAllowance, introRefusal } from "../routes";

export const askIntroduction = defineAct({
  name: "network.askIntroduction",
  input: AskIntroductionInput,
  requires: "company",
  rate: { gate: "invites", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    if (input.viaCompanyId === actor.companyId || input.toCompanyId === actor.companyId || input.viaCompanyId === input.toCompanyId) throw new Refused("An introduction needs three different companies.", "self");
    await tx.selectFrom("companies").select("id").where("id", "=", actor.companyId!).forUpdate().execute(); // two asks at once count one after the other
    const allow = await introAllowance(tx, actor.companyId!);
    const no = introRefusal(allow, fmtDate(allow.resets, { ...actor.settings, timezone: "UTC" }));
    if (no) throw new Refused(no, allow.allowance === 0 ? "plan" : "cap");
    // the middle party is linked to both as routes are drawn, never over a private job between two others (Plans p4; QA W3-3)
    if (!(await linkBetween(tx, actor.companyId!, actor.companyId!, input.viaCompanyId))) throw new Refused("Ask somebody you have worked with, vouched with or share a society with.", "not-counterparty");
    if (!(await linkBetween(tx, actor.companyId!, input.viaCompanyId, input.toCompanyId))) throw new Refused("They have no link with that company that you can see: a route is drawn from real work, confirmed vouches and shared societies only.", "no-path");
    const open = await tx.selectFrom("requests").select("id").where("kind", "=", "introduction").where("from_company_id", "=", actor.companyId!).where("to_company_id", "=", input.viaCompanyId).where("subject_id", "=", input.toCompanyId).where("state", "=", "open").executeTakeFirst();
    if (open) throw new Refused("That request is already waiting for them.", "already");
    // the middle party's contact rule decides whether the note travels; the request itself still arrives (27 S-9; SPEC §Messages · U1)
    const toVia = await mayWrite(tx, actor.companyId!, input.viaCompanyId);
    const toTarget = await mayWrite(tx, actor.companyId!, input.toCompanyId);
    const body = toVia.ok ? input.body || null : null;
    const id = uuidv7();
    await tx.insertInto("requests").values({ id, kind: "introduction", from_company_id: actor.companyId!, to_company_id: input.viaCompanyId, via_company_id: input.toCompanyId, subject_type: "company", subject_id: input.toCompanyId, body }).execute();
    const ev = await emit({ name: "request.made", subjectType: "request", subjectId: id, data: { kind: "introduction", via: input.viaCompanyId, to: input.toCompanyId } });
    const target = await tx.selectFrom("companies").select("name").where("id", "=", input.toCompanyId).executeTakeFirstOrThrow();
    await notifyCompany(tx, input.viaCompanyId, { category: "messages", kind: "request.introduction", title: `${actor.companyName ?? "A company"} asks you for an introduction to ${target.name}`, body: body ?? "Open the request to agree or decline.", href: `/inbox/requests#${id}`, names: [actor.companyName, target.name], quoted: !!body, eventId: ev.id });
    const count = allow.allowance === null ? "" : ` That is ${allow.used + 1} of ${allow.allowance} this month.`;
    const held = !input.body ? "" : !toVia.ok ? ` Your note was left off: ${noteWhy(toVia.rule)}.` : !toTarget.ok ? ` If they pass it on, ${target.name} gets the request without your note: ${noteWhy(toTarget.rule)}.` : "";
    return did(`Asked. It arrives in their inbox as one request; if they pass it on and the company you want to reach says yes, a room with the three of you opens.${held}${count}`, { href: `/inbox/requests#sent-${id}`, shows: { requestId: id } } /* lands on the request as sent, under Sent by you (25 T-13) */);
  },
});

export const setAvailability = defineAct({
  name: "network.setAvailability",
  input: AvailabilityInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    await tx.insertInto("availability").values({ company_id: actor.companyId!, available: input.available, note: input.note || null, fields: input.fields ?? null, until: input.until ?? null, updated_at: new Date() })
      .onConflict((oc) => oc.column("company_id").doUpdateSet({ available: input.available, note: input.note || null, fields: input.fields ?? null, until: input.until ?? null, updated_at: new Date() })).execute();
    await emit({ name: "availability.changed", subjectType: "company", subjectId: actor.companyId!, data: { available: input.available, until: input.until?.toISOString() ?? null } });
    return did(input.available ? "Shown as available on your record, your directory card, in Available now and on job supplier lists, if you are listed in the directory." : "Marked as not available.", { href: "/network" });
  },
});
