// network.askIntroduction / setAvailability — SPEC §The network · 5, 7, U4, U5
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notify } from "@/core/notify";
import { AskIntroductionInput, AvailabilityInput } from "../schema";

export const askIntroduction = defineAct({
  name: "network.askIntroduction",
  input: AskIntroductionInput,
  requires: "company",
  rate: { gate: "invites", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.act", null);
    if (input.viaCompanyId === actor.companyId || input.toCompanyId === actor.companyId || input.viaCompanyId === input.toCompanyId) throw new Refused("An introduction needs three different companies.", "self");
    // the middle party must be a real counterparty of both (SPEC · 5: "a shared counterparty")
    const worked = async (x: string, y: string) => !!(await tx.selectFrom("jobs").select("id").where("state", "in", ["accepted", "delivered", "confirmed", "paid"]) /* the same line the map and the path draw */.where((eb) => eb.or([eb.and([eb("company_id", "=", x), eb("holder_company_id", "=", y)]), eb.and([eb("company_id", "=", y), eb("holder_company_id", "=", x)])])).executeTakeFirst());
    if (!(await worked(actor.companyId!, input.viaCompanyId))) throw new Refused("Ask somebody you have actually worked with.", "not-counterparty");
    if (!(await worked(input.viaCompanyId, input.toCompanyId))) throw new Refused("They have not worked with that company; the path on the map is drawn from real jobs only.", "no-path");
    const open = await tx.selectFrom("requests").select("id").where("kind", "=", "introduction").where("from_company_id", "=", actor.companyId!).where("to_company_id", "=", input.viaCompanyId).where("subject_id", "=", input.toCompanyId).where("state", "=", "open").executeTakeFirst();
    if (open) throw new Refused("That request is already waiting for them.", "already");
    const id = uuidv7();
    await tx.insertInto("requests").values({ id, kind: "introduction", from_company_id: actor.companyId!, to_company_id: input.viaCompanyId, via_company_id: input.toCompanyId, subject_type: "company", subject_id: input.toCompanyId, body: input.body }).execute();
    const ev = await emit({ name: "request.made", subjectType: "request", subjectId: id, data: { kind: "introduction", via: input.viaCompanyId, to: input.toCompanyId } });
    const target = await tx.selectFrom("companies").select("name").where("id", "=", input.toCompanyId).executeTakeFirstOrThrow();
    const people = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", input.viaCompanyId).where("removed_at", "is", null).where("role", "in", ["owner", "manager"]).execute();
    for (const p of people) await notify(tx, { personId: p.person_id, companyId: input.viaCompanyId, category: "messages", kind: "request.introduction", title: `${actor.companyName ?? "A company"} asks you for an introduction to ${target.name}`, body: input.body, href: `/inbox/requests#${id}`, eventId: ev.id });
    return did("Asked. It arrives in their inbox as one request; if they pass it on and the company you want to reach says yes, a room with the three of you opens.", { href: `/inbox/requests#sent-${id}`, shows: { requestId: id } } /* lands on the request as sent, under Sent by you (25 T-13) */);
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
    return did(input.available ? "The market can see you are available for work." : "Marked as not available.", { href: "/network" });
  },
});
