// vouches.offer / confirm / ignore / withdraw — SPEC §Vouches · 1–7, 9, U1–U4
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { notify } from "@/core/notify";
import { OfferInput, VouchIdInput, MONTHLY_CEILING, REOFFER_DAYS } from "../schema";

export const offer = defineAct({
  name: "vouches.offer",
  input: OfferInput,
  requires: "company",
  rate: { gate: "vouches.offer", subject: (_, a) => a.companyId ?? a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    if (input.toCompanyId === actor.companyId) throw new Refused("You cannot vouch for your own company.", "self");
    const to = await tx.selectFrom("companies").select(["id", "name", "state"]).where("id", "=", input.toCompanyId).executeTakeFirst();
    if (!to || to.state !== "active") throw new Refused("That company cannot receive a vouch right now; its account is paused until an operator lifts that.", "bad-company");
    const field = await tx.selectFrom("fields").select("id").where("id", "=", input.fieldId).executeTakeFirst();
    if (!field) throw new Refused(`"${input.fieldId}" is not a field on Pantara. Pick one from the list.`, "bad-field");
    // offers to different companies at once must not both read the count under the ceiling: the offering company is locked first,
    // then the unordered pair, always in that order so two companies offering each other cannot deadlock (gap P1-7, P1-5)
    await sql`select pg_advisory_xact_lock(hashtext(${`vouch-ceiling:${actor.companyId}`}))`.execute(tx);
    // two presses at once: the pair is locked, so the second reads the first's row and gets the same words (review 2026-10-17 C5)
    const [lo, hi] = [actor.companyId!, to.id].sort();
    await sql`select pg_advisory_xact_lock(hashtext(${`vouch:${lo}:${hi}`}))`.execute(tx);
    // one vouch per pair in either direction (SPEC §Vouches L136, gap P1-5): their live offer or vouch for us is the same fact
    const theirs = await tx.selectFrom("vouches").select(["id", "state"]).where("from_company_id", "=", to.id).where("to_company_id", "=", actor.companyId!).where("state", "in", ["offered", "ignored", "confirmed"]).executeTakeFirst();
    if (theirs) throw new Refused(theirs.state === "confirmed" ? `You and ${to.name} already vouch for each other: one vouch per pair.` : `${to.name} has already offered to vouch for you. Confirm theirs from your requests; one vouch per pair.`, "already-pair");
    // an ignored offer still reads as waiting to the offerer, so it blocks a second one with the same words (SPEC §Vouches · 4, 7)
    const live = await tx.selectFrom("vouches").select(["id", "state"]).where("from_company_id", "=", actor.companyId!).where("to_company_id", "=", to.id).where("state", "in", ["offered", "ignored", "confirmed"]).executeTakeFirst();
    if (live) throw new Refused(live.state === "confirmed" ? `You already vouch for ${to.name}.` : `Your vouch for ${to.name} is waiting for them.`, "already");
    // offer, withdraw, offer again would put a fresh request and email in front of them each time; a withdrawn vouch rests for
    // REOFFER_DAYS before the same pair can be offered again, so the recipient is asked at most once a month
    const rested = new Date(Date.now() - REOFFER_DAYS * 86400_000);
    const recent = await tx.selectFrom("vouches").select("ended_at").where("from_company_id", "=", actor.companyId!).where("to_company_id", "=", to.id).where("state", "=", "withdrawn").where("ended_at", ">", rested).orderBy("ended_at", "desc").executeTakeFirst();
    if (recent?.ended_at) throw new Refused(`You withdrew a vouch for ${to.name} recently. A new offer to them opens ${REOFFER_DAYS} days after that, on ${new Date(recent.ended_at.getTime() + REOFFER_DAYS * 86400_000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}.`, "resting");
    const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
    const n = await tx.selectFrom("vouches").select((eb) => eb.fn.countAll<number>().as("n")).where("from_company_id", "=", actor.companyId!).where("offered_at", ">=", monthStart).executeTakeFirstOrThrow();
    if (Number(n.n) >= MONTHLY_CEILING) throw new Refused(`${MONTHLY_CEILING} vouches a month is the ceiling; the next month opens on the 1st.`, "ceiling");
    const id = uuidv7();
    await tx.insertInto("vouches").values({ id, from_company_id: actor.companyId!, to_company_id: to.id, field_id: input.fieldId, year: input.year, offered_by_person_id: actor.personId }).execute();
    // the offer reaches the recipient as one request in their inbox, and nobody else sees it (SPEC §Vouches · 2, 3)
    const requestId = uuidv7();
    await tx.insertInto("requests").values({ id: requestId, kind: "vouch", from_company_id: actor.companyId!, to_company_id: to.id, subject_type: "vouch", subject_id: id }).execute();
    const ev = await emit({ name: "vouch.offered", subjectType: "vouch", subjectId: id, data: { toCompanyId: to.id, fieldId: input.fieldId, year: input.year } });
    const people = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", to.id).where("removed_at", "is", null).where("role", "in", ["owner", "manager"]).execute();
    for (const p of people) await notify(tx, { personId: p.person_id, companyId: to.id, category: "vouches", kind: "vouch.offered", title: `${actor.companyName ?? "A company"} offers to vouch for you`, body: "Confirm it and it shows on both records; ignore it and they are never told.", href: `/inbox/requests#${requestId}`, eventId: ev.id });
    return did(`Offered. ${to.name} sees one request; nothing shows anywhere until they confirm.`, { shows: { vouchId: id } });
  },
});

async function lockVouch(tx: Parameters<Parameters<typeof defineAct>[0]["run"]>[0]["tx"], id: string) {
  const v = await tx.selectFrom("vouches").selectAll().where("id", "=", id).forUpdate().executeTakeFirst();
  if (!v) throw new Refused("No such vouch.", "not-found");
  return v;
}

export const confirm = defineAct({
  name: "vouches.confirm",
  input: VouchIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const v = await lockVouch(tx, input.vouchId);
    if (v.to_company_id !== actor.companyId) throw new Refused("That vouch was not offered to your company.", "not-yours");
    if (v.state !== "offered") throw new Refused(`That vouch is ${v.state}.`, "not-offered");
    try {
      await tx.updateTable("vouches").set({ state: "confirmed", confirmed_at: new Date(), confirmed_by_person_id: actor.personId }).where("id", "=", v.id).execute();
    } catch (e) {
      if (String(e).includes("vouches_confirmer")) throw new Refused("Only somebody on the receiving company confirms a vouch.", "confirmer");
      throw e;
    }
    await tx.updateTable("requests").set({ state: "accepted", decided_by: actor.personId, decided_at: new Date() }).where("subject_type", "=", "vouch").where("subject_id", "=", v.id).execute();
    const ev = await emit({ name: "vouch.confirmed", subjectType: "vouch", subjectId: v.id, data: { fromCompanyId: v.from_company_id, toCompanyId: v.to_company_id, fieldId: v.field_id } });
    const people = await tx.selectFrom("memberships").select("person_id").where("company_id", "=", v.from_company_id).where("removed_at", "is", null).where("role", "in", ["owner", "manager"]).execute();
    for (const p of people) await notify(tx, { personId: p.person_id, companyId: v.from_company_id, category: "vouches", kind: "vouch.confirmed", title: `${actor.companyName ?? "They"} confirmed your vouch`, body: "It shows on both records now. It never moves the score.", href: actor.companyHandle ? `/record/${actor.companyHandle}` : "/inbox/requests", eventId: ev.id }); // never /record/null (review 23 R-6)
    return did("Confirmed. It shows on both records, drawn dotted on the network. It does not move the score.", { href: "/inbox/requests" });
  },
});

export const ignore = defineAct({
  name: "vouches.ignore",
  input: VouchIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const v = await lockVouch(tx, input.vouchId);
    if (v.to_company_id !== actor.companyId) throw new Refused("That vouch was not offered to your company.", "not-yours");
    if (v.state !== "offered") throw new Refused(`That vouch is ${v.state}.`, "not-offered");
    await tx.updateTable("vouches").set({ state: "ignored", ended_at: new Date() }).where("id", "=", v.id).execute();
    await tx.updateTable("requests").set({ state: "declined", decided_by: actor.personId, decided_at: new Date() }).where("subject_type", "=", "vouch").where("subject_id", "=", v.id).execute();
    await emit({ name: "vouch.ignored", subjectType: "vouch", subjectId: v.id, data: { toCompanyId: v.to_company_id } });
    // the offerer is never told (SPEC §Vouches · 4): no notification, and nothing on any record
    return did("Ignored. They are not told.", { href: "/inbox/requests" });
  },
});

export const withdraw = defineAct({
  name: "vouches.withdraw",
  input: VouchIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.edit", null);
    const v = await lockVouch(tx, input.vouchId);
    // either side may take a confirmed vouch back, since both stated it (SPEC §Vouches L126, gap P1-6); an unconfirmed offer is only
    // the offerer's to withdraw (the recipient ignores it instead)
    const mine = v.from_company_id === actor.companyId || (v.to_company_id === actor.companyId && v.state === "confirmed");
    if (!mine) throw new Refused("That is not your vouch.", "not-yours");
    // an ignored offer still shows as offered to its maker, so withdrawing it must work the same way (SPEC §Vouches · 4)
    if (v.state !== "offered" && v.state !== "ignored" && v.state !== "confirmed") throw new Refused(`That vouch is already ${v.state}.`, "ended");
    await tx.updateTable("vouches").set({ state: "withdrawn", ended_at: new Date() }).where("id", "=", v.id).execute();
    await tx.updateTable("requests").set({ state: "expired" }).where("subject_type", "=", "vouch").where("subject_id", "=", v.id).where("state", "=", "open").execute();
    await emit({ name: "vouch.withdrawn", subjectType: "vouch", subjectId: v.id, data: { toCompanyId: v.to_company_id } });
    return did("Withdrawn from both records.");
  },
});
