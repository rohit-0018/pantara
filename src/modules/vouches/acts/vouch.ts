// Vouches (Checklist 86-88; design/56). Two kinds:
//   a confirmation (vouches.confirmClaim): one fact on someone's card, with how the voucher knows it. Its link must be checkable (a receipt
//     between them, both checked at the same company, or the voucher checked at the company the claim is about); without one it shows as
//     "a contact says" and changes no mark. No limit.
//   a recommendation (vouches.recommend): praise in a field, only from someone with a confirmed link; at most 3 live a field on a record,
//     a new one replacing the oldest ("Replaced"). Shows on the card and counts in Synergy; adds no points.
// Asking (vouches.ask / answerAsk / takeCorrection): a member picks a line and a person; the request arrives filled in; that person confirms,
// corrects or declines, and declining is private. The voucher is always named; vouching for yourself or your own company is refused; a
// voucher whose confirmed claim was proven false can't vouch for a year (vouches/events.ts). vouches.confirm / ignore answer an offer still
// waiting from before (0165); vouches.withdraw takes back any vouch.
import { sql } from "kysely";
import { defineAct, did } from "@/core/act";
import { Refused, isDbError } from "@/core/errors";
import { may } from "@/core/authz";
import { uuidv7 } from "@/core/ids";
import { fmtDate } from "@/core/when";
import { notify, notifyCompany } from "@/core/notify";
import { registerOnly, RECOMMENDATIONS_PER_FIELD, LINK_WORDS } from "@/core/claims";
import type { Tx } from "@/core/db/client";
import type { Actor } from "@/core/session";
import { ConfirmClaimInput, RecommendInput, VouchIdInput, AskInput, AnswerAskInput, AskIdInput } from "../schema";
import { linkFor, barredUntil, recommendLink } from "../queries";

type Emit = (e: { name: string; subjectType: string; subjectId: string; data?: Record<string, unknown> }) => Promise<{ id: string }>;
type Claim = { id: string; company_id: string; person_id: string | null; kind: string; line: string; state: string; org_company_id: string | null; org_name: string | null };

/** Whether this person may vouch for this record at all: not their own company, not themselves, not while barred. */
async function mayVouch(tx: Tx, voucher: { personId: string; companyId: string; settings?: Actor["settings"] }, toCompanyId: string, toPersonId: string | null) {
  if (toPersonId === voucher.personId) throw new Refused("You can't vouch for yourself.", "self");
  if (toCompanyId === voucher.companyId) throw new Refused("You can't vouch for your own company.", "own-company");
  const member = await tx.selectFrom("memberships").select("person_id").where("person_id", "=", voucher.personId).where("company_id", "=", toCompanyId).where("removed_at", "is", null).executeTakeFirst();
  if (member) throw new Refused("You are on that company's account: you can't vouch for your own company.", "own-company");
  const until = await barredUntil(voucher.personId, tx);
  if (until) throw new Refused(`A line you confirmed was proven false, so you can't vouch again until ${fmtDate(until, voucher.settings ?? null)}.`, "barred");
}

/** One confirmation: the voucher's word on one claim, with the link worked out now. Shared by confirmClaim, answerAsk and takeCorrection. */
async function confirmation(tx: Tx, emit: Emit, voucher: { personId: string; companyId: string; name: string | null; companyName: string | null; settings?: Actor["settings"] }, c: Claim, howKnown: string) {
  if (c.state !== "live") throw new Refused("That line is not there any more.", "not-found");
  // a register can check it, so only the register marks it (item 85)
  if (registerOnly(c.kind)) throw new Refused("Only the register can mark a licence or a directorship; a vouch can't stand in for it.", "register-only");
  await mayVouch(tx, voucher, c.company_id, c.person_id);
  const again = await tx.selectFrom("vouches").select("id").where("claim_id", "=", c.id).where("offered_by_person_id", "=", voucher.personId).where("state", "=", "confirmed").executeTakeFirst();
  if (again) throw new Refused("You already confirmed this line.", "already");
  const link = await linkFor(tx, voucher, c);
  const id = uuidv7();
  try {
    await tx.insertInto("vouches").values({ id, kind: "confirmation", claim_id: c.id, from_company_id: voucher.companyId, to_company_id: c.company_id, to_person_id: c.person_id,
      offered_by_person_id: voucher.personId, how_known: howKnown, link, state: "confirmed", confirmed_at: new Date() }).execute();
  } catch (e) {
    if (isDbError(e, { code: "23505" })) throw new Refused("You already confirmed this line.", "already");
    throw e;
  }
  const ev = await emit({ name: "vouch.given", subjectType: "vouch", subjectId: id, data: { kind: "confirmation", claimId: c.id, toCompanyId: c.company_id, fromCompanyId: voucher.companyId, link } });
  const who = voucher.name ?? voucher.companyName ?? "Someone";
  const n = { category: "vouches" as const, kind: "vouch.given", names: [voucher.name, voucher.companyName], eventId: ev.id, href: "/vouches#lines",
    title: `${who} confirmed "${c.line.slice(0, 60)}"`, body: link ? `They know it: ${howKnown}. It now shows as confirmed by people.` : `They say: ${howKnown}. Pantara can't check how they know it yet, so it shows as "a contact says" and the line keeps its mark.` };
  if (c.person_id) await notify(tx, { ...n, personId: c.person_id, companyId: c.company_id }); else await notifyCompany(tx, c.company_id, n);
  return { id, link };
}

const said = (link: string | null) => (link ? `Confirmed, with your name on it: you ${LINK_WORDS[link as keyof typeof LINK_WORDS]}, so it marks the line confirmed by people.` : "Confirmed, with your name on it. Pantara can't check how you know it yet (no job together, and neither of you checked at the same company), so it shows as \"a contact says\" and the line keeps its mark.");

export const confirmClaim = defineAct({
  name: "vouches.confirmClaim",
  input: ConfirmClaimInput,
  requires: "company",
  rate: { gate: "vouches.confirm", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const c = await tx.selectFrom("claims").select(["id", "company_id", "person_id", "kind", "line", "state", "org_company_id", "org_name"]).where("id", "=", input.claimId).forShare().executeTakeFirst();
    if (!c) throw new Refused("That line is not there any more.", "not-found");
    const { id, link } = await confirmation(tx, emit, { personId: actor.personId, companyId: actor.companyId!, name: actor.personName, companyName: actor.companyName, settings: actor.settings }, c, input.howKnown);
    // an ask from them for this line is answered by it
    await tx.updateTable("vouch_asks").set({ state: "confirmed", vouch_id: id, how_known: input.howKnown, decided_at: new Date() }).where("claim_id", "=", c.id).where("to_person_id", "=", actor.personId).where("state", "=", "open").execute();
    return did(said(link), { shows: { vouchId: id } });
  },
});

export const recommend = defineAct({
  name: "vouches.recommend",
  input: RecommendInput,
  requires: "company",
  rate: { gate: "vouches.recommend", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const to = await tx.selectFrom("companies").select(["id", "name", "state"]).where("id", "=", input.toCompanyId).executeTakeFirst();
    if (!to || to.state !== "active") throw new Refused("That record can't receive a recommendation right now.", "bad-company");
    if (input.toPersonId) {
      const on = await tx.selectFrom("memberships").select("person_id").where("person_id", "=", input.toPersonId).where("company_id", "=", to.id).where("removed_at", "is", null).executeTakeFirst();
      if (!on) throw new Refused("That person is not on that record.", "bad-person");
    }
    const field = await tx.selectFrom("fields").select(["id", "name"]).where("id", "=", input.fieldId).executeTakeFirst();
    if (!field) throw new Refused(`"${input.fieldId}" is not a field on Pantara. Pick one from the list.`, "bad-field");
    await mayVouch(tx, { personId: actor.personId, companyId: actor.companyId!, settings: actor.settings }, to.id, input.toPersonId ?? null);
    // praise only from someone with a confirmed link (item 86)
    const link = await recommendLink(tx, { personId: actor.personId, companyId: actor.companyId! }, to.id, input.toPersonId ?? null);
    if (!link) throw new Refused(`Only someone who can be shown to know ${to.name} can recommend them: a job together on Pantara, or both of you checked at the same company. Confirm a line on their card instead; that needs no link.`, "no-link");
    // two recommendations at once must not both read the field under the limit
    await sql`select pg_advisory_xact_lock(hashtext(${`recommend:${to.id}:${field.id}`}))`.execute(tx);
    // your own earlier one for them in this field is replaced by this one
    await tx.updateTable("vouches").set({ state: "superseded", ended_at: new Date() }).where("kind", "=", "recommendation").where("state", "=", "confirmed").where("to_company_id", "=", to.id).where("field_id", "=", field.id).where("offered_by_person_id", "=", actor.personId).execute();
    const live = await tx.selectFrom("vouches").select(["id"]).where("kind", "=", "recommendation").where("state", "=", "confirmed").where("to_company_id", "=", to.id).where("field_id", "=", field.id)
      .orderBy("confirmed_at").orderBy("offered_at").forUpdate().execute();
    // at most 3 live a field, the same on every plan: the oldest makes room and reads "Replaced"
    const over = live.slice(0, Math.max(0, live.length - (RECOMMENDATIONS_PER_FIELD - 1)));
    if (over.length) await tx.updateTable("vouches").set({ state: "superseded", ended_at: new Date() }).where("id", "in", over.map((o) => o.id)).execute();
    const id = uuidv7();
    await tx.insertInto("vouches").values({ id, kind: "recommendation", from_company_id: actor.companyId!, to_company_id: to.id, to_person_id: input.toPersonId ?? null, field_id: field.id, year: new Date().getFullYear(),
      offered_by_person_id: actor.personId, body: input.body, link, state: "confirmed", confirmed_at: new Date() }).execute();
    const ev = await emit({ name: "vouch.given", subjectType: "vouch", subjectId: id, data: { kind: "recommendation", toCompanyId: to.id, fromCompanyId: actor.companyId, fieldId: field.id, replaced: over.length } });
    const n = { category: "vouches" as const, kind: "vouch.recommended", names: [actor.personName, actor.companyName], eventId: ev.id, href: "/vouches#given",
      title: `${actor.personName ?? actor.companyName ?? "Someone"} recommends you in ${field.name}`, body: input.body, quoted: true };
    if (input.toPersonId) await notify(tx, { ...n, personId: input.toPersonId, companyId: to.id }); else await notifyCompany(tx, to.id, n);
    return did(`Recommended, with your name on it. It shows on their card and counts in Synergy; it adds no points.${over.length ? ` ${to.name} had ${RECOMMENDATIONS_PER_FIELD} in ${field.name}, so the oldest now reads Replaced.` : ""}`, { shows: { vouchId: id } });
  },
});

export const ask = defineAct({
  name: "vouches.ask",
  input: AskInput,
  requires: "company",
  rate: { gate: "vouches.ask", subject: (_, a) => a.personId },
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const c = await tx.selectFrom("claims").select(["id", "company_id", "person_id", "kind", "line", "state"]).where("id", "=", input.claimId).forShare().executeTakeFirst();
    if (!c || c.state !== "live") throw new Refused("That line is not there any more.", "not-found");
    if (c.person_id ? c.person_id !== actor.personId : c.company_id !== actor.companyId) throw new Refused("You can ask about your own lines only.", "not-yours");
    if (!c.person_id) may(actor, "company.record", null);
    if (registerOnly(c.kind)) throw new Refused("Only the register can mark a licence or a directorship, so nobody can be asked to confirm it.", "register-only");
    if (input.toPersonId === actor.personId) throw new Refused("You can't vouch for yourself.", "self");
    // the person and the company they act for: the first company they are on, as their vouch would be given from it
    const to = await tx.selectFrom("persons as p").innerJoin("memberships as m", (j) => j.onRef("m.person_id", "=", "p.id").on("m.removed_at", "is", null)).innerJoin("companies as co", "co.id", "m.company_id")
      .select(["p.id", "p.name", "co.id as company_id", "co.name as company_name"]).where("p.id", "=", input.toPersonId).where("co.state", "=", "active").orderBy("m.created_at").limit(1).executeTakeFirst();
    if (!to) throw new Refused("That person is not on Pantara.", "bad-person");
    const same = await tx.selectFrom("memberships").select("person_id").where("person_id", "=", to.id).where("company_id", "=", c.company_id).where("removed_at", "is", null).executeTakeFirst();
    if (same) throw new Refused("They are on your own company's account, and a vouch from your own company is refused. Ask someone outside it.", "own-company");
    const done = await tx.selectFrom("vouches").select("id").where("claim_id", "=", c.id).where("offered_by_person_id", "=", to.id).where("state", "=", "confirmed").executeTakeFirst();
    if (done) throw new Refused(`${to.name ?? "They"} already confirmed this line.`, "already");
    // one ask per line and person; a declined one reads as waiting, so it blocks a second the same way and the decline stays private
    const open = await tx.selectFrom("vouch_asks").select(["id"]).where("claim_id", "=", c.id).where("to_person_id", "=", to.id).where("state", "in", ["open", "declined"]).executeTakeFirst();
    if (open) throw new Refused(`You already asked ${to.name ?? "them"} about this line; it waits on them.`, "already-asked");
    const id = uuidv7();
    await tx.insertInto("vouch_asks").values({ id, claim_id: c.id, asker_person_id: actor.personId, asker_company_id: actor.companyId!, to_person_id: to.id, to_company_id: to.company_id, note: input.note ?? null }).execute();
    const ev = await emit({ name: "vouch.asked", subjectType: "vouch_ask", subjectId: id, data: { claimId: c.id, toPersonId: to.id } });
    await notify(tx, { personId: to.id, companyId: to.company_id, category: "vouches", kind: "vouch.asked", names: [actor.personName, actor.companyName], eventId: ev.id, href: `/vouches#ask-${id}`,
      title: `${actor.personName ?? actor.companyName ?? "Someone"} asks you to confirm a line`, body: `"${c.line}"${input.note ? ` · ${input.note}` : ""}. Confirm it, correct it, or decline; declining is private.`, quoted: true });
    return did(`Asked ${to.name ?? to.company_name}. The line arrives filled in; they confirm it, correct it, or decline.`, { href: "/vouches#asked", shows: { askId: id } });
  },
});

export const answerAsk = defineAct({
  name: "vouches.answerAsk",
  input: AnswerAskInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const a = await tx.selectFrom("vouch_asks").selectAll().where("id", "=", input.askId).forUpdate().executeTakeFirst();
    if (!a || a.to_person_id !== actor.personId) throw new Refused("That ask was not made to you.", "not-yours");
    if (a.state !== "open") throw new Refused("You already answered that ask.", "answered");
    const c = await tx.selectFrom("claims").select(["id", "company_id", "person_id", "kind", "line", "state", "org_company_id", "org_name"]).where("id", "=", a.claim_id).forShare().executeTakeFirstOrThrow();
    if (input.answer === "decline") {
      // private: the asker reads it as still waiting, and nobody is told
      await tx.updateTable("vouch_asks").set({ state: "declined", decided_at: new Date() }).where("id", "=", a.id).execute();
      await emit({ name: "vouch.ask_answered", subjectType: "vouch_ask", subjectId: a.id, data: { answer: "decline" } });
      return did("Declined. They are not told.", { href: "/vouches#asks" });
    }
    if (input.answer === "correct") {
      if (registerOnly(c.kind)) throw new Refused("Only the register can mark a licence or a directorship.", "register-only");
      await mayVouch(tx, { personId: actor.personId, companyId: actor.companyId!, settings: actor.settings }, c.company_id, c.person_id);
      await tx.updateTable("vouch_asks").set({ state: "corrected", correction: input.correction!, how_known: input.howKnown!, decided_at: new Date() }).where("id", "=", a.id).execute();
      const ev = await emit({ name: "vouch.ask_answered", subjectType: "vouch_ask", subjectId: a.id, data: { answer: "correct" } });
      await notify(tx, { personId: a.asker_person_id, companyId: a.asker_company_id, category: "vouches", kind: "vouch.corrected", names: [actor.personName], eventId: ev.id, href: `/vouches#asked-${a.id}`,
        title: `${actor.personName ?? "They"} would confirm it as: "${input.correction!.slice(0, 80)}"`, body: `Your line read "${c.line}". Use their wording and it is confirmed with their name on it.`, quoted: true });
      return did("Sent. If they take your wording, the line is confirmed with your name on it.", { href: "/vouches#asks" });
    }
    const { id, link } = await confirmation(tx, emit, { personId: actor.personId, companyId: actor.companyId!, name: actor.personName, companyName: actor.companyName, settings: actor.settings }, c, input.howKnown!);
    await tx.updateTable("vouch_asks").set({ state: "confirmed", vouch_id: id, how_known: input.howKnown!, decided_at: new Date() }).where("id", "=", a.id).execute();
    await emit({ name: "vouch.ask_answered", subjectType: "vouch_ask", subjectId: a.id, data: { answer: "confirm" } });
    return did(said(link), { href: "/vouches#asks", shows: { vouchId: id } });
  },
});

/** The asker takes the voucher's corrected wording: the line reads as they would confirm it, and their confirmation is given as they said. */
export const takeCorrection = defineAct({
  name: "vouches.takeCorrection",
  input: AskIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const a = await tx.selectFrom("vouch_asks").selectAll().where("id", "=", input.askId).forUpdate().executeTakeFirst();
    if (!a || a.asker_person_id !== actor.personId) throw new Refused("That ask is not yours.", "not-yours");
    if (a.state !== "corrected") throw new Refused("There is no corrected wording waiting on that ask.", "no-correction");
    const c = await tx.selectFrom("claims").select(["id", "company_id", "person_id", "kind", "line", "state", "org_company_id", "org_name"]).where("id", "=", a.claim_id).forUpdate().executeTakeFirstOrThrow();
    if (c.state !== "live") throw new Refused("That line is not there any more.", "not-found");
    await tx.updateTable("claims").set({ line: a.correction!, updated_at: new Date() }).where("id", "=", c.id).execute();
    // anyone who confirmed the old wording confirmed something else: their confirmations come off, and they can confirm the new one
    await tx.updateTable("vouches").set({ state: "withdrawn", ended_at: new Date() }).where("claim_id", "=", c.id).where("state", "=", "confirmed").execute();
    const vp = await tx.selectFrom("persons").select("name").where("id", "=", a.to_person_id).executeTakeFirstOrThrow();
    const vc = await tx.selectFrom("companies").select("name").where("id", "=", a.to_company_id).executeTakeFirstOrThrow();
    const voucher = { name: vp.name, company_name: vc.name };
    const { id, link } = await confirmation(tx, emit, { personId: a.to_person_id, companyId: a.to_company_id, name: voucher.name, companyName: voucher.company_name }, { ...c, line: a.correction! }, a.how_known!);
    await tx.updateTable("vouch_asks").set({ state: "used", vouch_id: id }).where("id", "=", a.id).execute();
    await emit({ name: "claim.changed", subjectType: "claim", subjectId: c.id, data: { companyId: c.company_id, by: "correction" } });
    return did(`Your line now reads "${a.correction}", confirmed by ${voucher.name ?? voucher.company_name}${link ? "" : " (as a contact: no checkable link yet)"}.`, { href: "/vouches#lines", shows: { vouchId: id } });
  },
});

export const withdrawAsk = defineAct({
  name: "vouches.withdrawAsk",
  input: AskIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const a = await tx.selectFrom("vouch_asks").select(["id", "asker_person_id", "state"]).where("id", "=", input.askId).forUpdate().executeTakeFirst();
    if (!a || a.asker_person_id !== actor.personId) throw new Refused("That ask is not yours.", "not-yours");
    // a declined ask reads as waiting to its asker, so taking it back works the same way
    if (!["open", "declined", "corrected"].includes(a.state)) throw new Refused("That ask is already answered.", "answered");
    await tx.updateTable("vouch_asks").set({ state: "withdrawn", decided_at: new Date() }).where("id", "=", a.id).execute();
    await emit({ name: "vouch.ask_withdrawn", subjectType: "vouch_ask", subjectId: a.id });
    return did("Taken back.", { href: "/vouches#asked" });
  },
});

// ── an offer still waiting from before 0165: answered from Requests as it always was ──────────────────────────────────────────────

async function lockVouch(tx: Tx, id: string) {
  const v = await tx.selectFrom("vouches").selectAll().where("id", "=", id).forUpdate().executeTakeFirst();
  if (!v) throw new Refused("No such vouch.", "not-found");
  return v;
}

export const confirm = defineAct({
  name: "vouches.confirm",
  input: VouchIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
    const v = await lockVouch(tx, input.vouchId);
    if (v.to_company_id !== actor.companyId) throw new Refused("That vouch was not offered to your company.", "not-yours");
    if (v.state !== "offered") throw new Refused(`That vouch is ${v.state}.`, "not-offered");
    try {
      await tx.updateTable("vouches").set({ state: "confirmed", confirmed_at: new Date(), confirmed_by_person_id: actor.personId, ended_at: null }).where("id", "=", v.id).execute();
    } catch (e) {
      if (isDbError(e, { code: "23514", constraint: "vouches_confirmer" })) throw new Refused("Only somebody on the receiving company confirms a vouch.", "confirmer");
      throw e;
    }
    await tx.updateTable("requests").set({ state: "accepted", decided_by: actor.personId, decided_at: new Date() }).where("subject_type", "=", "vouch").where("subject_id", "=", v.id).execute();
    const ev = await emit({ name: "vouch.confirmed", subjectType: "vouch", subjectId: v.id, data: { fromCompanyId: v.from_company_id, toCompanyId: v.to_company_id, fieldId: v.field_id } });
    await emit({ name: "vouch.given", subjectType: "vouch", subjectId: v.id, data: { kind: v.kind, toCompanyId: v.to_company_id, fromCompanyId: v.from_company_id, link: v.link } });
    await notifyCompany(tx, v.from_company_id, { category: "vouches", kind: "vouch.confirmed", names: [actor.companyName], title: `${actor.companyName ?? "They"} accepted your vouch`, body: "It shows on their record now.", href: actor.companyHandle ? `/record/${actor.companyHandle}` : "/inbox/requests", eventId: ev.id });
    return did("Accepted. It shows on your record now.", { href: "/inbox/requests" });
  },
});

export const ignore = defineAct({
  name: "vouches.ignore",
  input: VouchIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "company.record", null);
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

/** Take a vouch back: the person who gave it, anyone acting for the company that gave it, or an owner of the record it is on (who may keep
 *  praise off their own card). A claim's confirmation taken back stops counting at once. */
export const withdraw = defineAct({
  name: "vouches.withdraw",
  input: VouchIdInput,
  requires: "company",
  async run({ input, actor, tx, emit }) {
    may(actor, "person.self", null);
    const line = await tx.selectFrom("vouches").select("claim_id").where("id", "=", input.vouchId).executeTakeFirst();
    if (line?.claim_id) await tx.selectFrom("claims").select("id").where("id", "=", line.claim_id).forUpdate().execute(); // the line before its vouch, as prove and check lock (QA 18 Dec E-TR1)
    const v = await lockVouch(tx, input.vouchId);
    const giver = v.offered_by_person_id === actor.personId || v.from_company_id === actor.companyId;
    const receiver = v.to_company_id === actor.companyId && (v.state === "confirmed" || v.state === "superseded") && (!v.to_person_id || v.to_person_id === actor.personId);
    if (!giver && !receiver) throw new Refused("That is not your vouch.", "not-yours");
    if (!giver) may(actor, v.to_person_id ? "person.self" : "company.record", null);
    else if (v.offered_by_person_id !== actor.personId) may(actor, "company.act", null);
    if (v.proven_false_at) throw new Refused("This vouch was for a line proven false; it stays on the record of what happened.", "proven-false");
    // a confirmation taken back while its line is reported would escape what an upheld report costs (design/56; QA 18 Dec E-TR1)
    if (v.claim_id && await tx.selectFrom("reports").select("id").where("kind", "=", "claim").where("subject_id", "=", v.claim_id).where("state", "in", ["open", "in_review", "appealed"]).executeTakeFirst())
      throw new Refused("That line is reported and Pantara is checking it; the vouch can be taken back once it is decided.", "reported");
    if (!["offered", "ignored", "confirmed", "superseded"].includes(v.state)) throw new Refused(`That vouch is already ${v.state}.`, "ended");
    await tx.updateTable("vouches").set({ state: "withdrawn", ended_at: new Date() }).where("id", "=", v.id).execute();
    await tx.updateTable("requests").set({ state: "withdrawn" }).where("subject_type", "=", "vouch").where("subject_id", "=", v.id).where("state", "in", ["open", "declined"]).execute();
    await emit({ name: "vouch.withdrawn", subjectType: "vouch", subjectId: v.id, data: { toCompanyId: v.to_company_id, kind: v.kind } });
    return did(giver ? "Taken back. It no longer shows, and it no longer counts." : "Taken off your record.");
  },
});
