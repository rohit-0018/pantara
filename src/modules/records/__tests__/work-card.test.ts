// The work card (Checklist 78-79, design/58): fields of work, what they sell and at what price, licences, past work with receipts, what
// clients wrote, the trust score and badges; each line with its own who-sees-it setting; a work card stands without a Pantara Life card.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "../events";
import "@/modules/money/events";
import { post } from "@/modules/jobs/acts/post";
import { deliver, confirm } from "@/modules/jobs/acts/move";
import { workCardFor, myWorkCard, workAudiences } from "../work-card";
import { setWorkCard, addOffer, removeOffer } from "../acts/work-card";
import { actorFor, makeCompany, makePerson, shows, acceptNow } from "../../../../tests/setup/helpers";

async function fields() { await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute(); }
async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().updateTable("persons").set({ name: `${name} owner` }).where("id", "=", p.id).execute();
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { p, co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("the work card", () => {
  it("opens every line to anyone by default", () => {
    expect(workAudiences(null)).toEqual({ fields: "anyone", sells: "anyone", licences: "anyone", past_work: "anyone", clients_wrote: "anyone", score: "anyone", badges: "anyone" });
  });

  // @spec Checklist 78 · what they sell and at what price, past work with receipts, what clients wrote
  it("shows what they sell, their past work with receipts and what the client wrote, with no Pantara Life card", async () => {
    await fields();
    const maker = await company("Oak Joinery"); const client = await company("Corner Cafe");
    expect(await addOffer({ title: "Kitchen fit", price: "a lot", unit: "job" }, { actor: maker.actor })).toMatchObject({ ok: false, code: "input" });
    expect(await addOffer({ title: "Kitchen fit", price: "2400", unit: "job" }, { actor: maker.actor })).toMatchObject({ ok: true, says: "Added: Kitchen fit, £2,400 a job." });
    shows(await addOffer({ title: "Joiner's day", price: "320.50", currency: "EUR", unit: "day" }, { actor: maker.actor }));
    const j = shows(await post({ title: "Counter for the cafe", description: "", fieldId: "PR", price: "1000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Fitted" }],
      paymentTerms: { hold: "none", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" }, { actor: client.actor }));
    await acceptNow({ jobId: j.jobId }, { actor: maker.actor }); await deliver({ jobId: j.jobId }, { actor: maker.actor });
    await confirm({ jobId: j.jobId }, { actor: maker.actor }); await confirm({ jobId: j.jobId, note: "On time and tidy." }, { actor: client.actor });

    const w = (await workCardFor(maker.p.id, null))!;
    expect(w.lifeHref).toBeNull(); // a work card without a social card
    expect(w.sells).toEqual([expect.objectContaining({ title: "Kitchen fit", price: "£2,400", unit: "a job" }), expect.objectContaining({ title: "Joiner's day", unit: "a day" })]);
    expect(w.pastWork).toEqual([expect.objectContaining({ code: j.code, title: "Counter for the cafe", client: "Corner Cafe", receipt: `/jobs/${j.code}/receipt` })]);
    expect(w.clientsWrote).toEqual([{ code: j.code, client: "Corner Cafe", note: "On time and tidy." }]);
    expect(w.identity).toBe(true);
    expect(w.badges).toMatchObject({ identity: true });

    const mine = await myWorkCard(maker.p.id);
    expect(await removeOffer({ offerId: mine.offers[0]!.id }, { actor: maker.actor })).toMatchObject({ ok: true });
    expect(await removeOffer({ offerId: mine.offers[0]!.id }, { actor: client.actor })).toMatchObject({ ok: false, code: "not-found" }); // only your own
    expect((await myWorkCard(maker.p.id)).offers.map((o) => o.title)).toEqual(["Joiner's day"]);
  });

  // @spec Checklist 79 · each line has its own who-sees-it setting
  it("keeps each line to whom the member chose: anyone, members, or themselves", async () => {
    const s = await company("Sun Studio"); const reader = await company("Reader Ltd");
    await addOffer({ title: "Logo", price: "500", unit: "job" }, { actor: s.actor });
    expect(await setWorkCard({ shown: { sells: "members", badges: "me" } }, { actor: s.actor })).toMatchObject({ ok: true });
    const guest = (await workCardFor(s.p.id, null))!;
    expect(guest.sells).toBeNull();
    expect(guest.badges).toBeNull();
    expect(guest.pastWork).toEqual([]); // open, nothing in it yet
    const member = (await workCardFor(s.p.id, reader.actor))!;
    expect(member.sells?.map((x) => x.title)).toEqual(["Logo"]);
    expect(member.badges).toBeNull();
    const own = (await workCardFor(s.p.id, s.actor))!;
    expect(own.badges).not.toBeNull();
    // a later change keeps the lines it does not name
    await setWorkCard({ shown: { score: "me" } }, { actor: s.actor });
    expect((await myWorkCard(s.p.id)).shown).toMatchObject({ sells: "members", badges: "me", score: "me", fields: "anyone" });
    expect((await workCardFor(s.p.id, reader.actor))!.score).toBeNull();
  });

  // @spec Checklist 78 · what they sell: up to twelve things
  it("holds twelve offers even when several are added at once (QA 18 Dec E-CR3)", async () => {
    const me = await company("Busy Seller");
    for (let i = 0; i < 11; i++) shows(await addOffer({ title: `Offer ${i}`, price: "10", unit: "job" }, { actor: me.actor }));
    const all = await Promise.all(Array.from({ length: 4 }, (_, i) => addOffer({ title: `Late ${i}`, price: "10", unit: "job" }, { actor: me.actor })));
    expect(all.filter((r) => r.ok)).toHaveLength(1);
    expect(await db().selectFrom("work_offers").select("id").where("person_id", "=", me.p.id).execute()).toHaveLength(12);
  });
});
