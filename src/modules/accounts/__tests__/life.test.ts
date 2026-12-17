// Pantara Life (Checklist 78-79, 82-83, design/58): the six first-time questions, each skippable; Pantara AI's draft of the card from the
// answers and the links; each line's own audience; investments kept to the investor unless they choose; looking at a card tells no one,
// only an introduction request does; the same identity check and trust score as the work card.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { draftLine, readableLife, lifeAudiences, type LifeCard } from "../cards";
import { answerLife, saveLife, draftLife, setCofounding, askIntro } from "../acts/life";
import { postSocialCard } from "../acts/cards";
import { myLife, lifeCardFor, lifePeople } from "../life-queries";
import { workCardFor } from "@/modules/records/work-card";
import { actorFor, makePerson, makeCompany } from "../../../../tests/setup/helpers";

const empty: LifeCard = { line: null, lookingFor: [], introTo: null, building: null, joinSomething: false, offer: null, commit: { hours: null, from: null, money: null, wouldMove: null },
  style: { pace: null, risk: null, setting: null, roles: [] }, hobbies: [], causes: [], sports: [], places: [], cofounding: false, investments: [] };

async function person(name: string) {
  const p = await makePerson(); await db().updateTable("persons").set({ name }).where("id", "=", p.id).execute();
  return { ...p, actor: await actorFor(p.id) };
}
const count = async (table: "notifications" | "events", personId: string) =>
  Number((await db().selectFrom(table).select(db().fn.countAll().as("n")).$if(table === "notifications", (q) => q.where("person_id" as never, "=", personId as never)).executeTakeFirstOrThrow()).n);

describe("the card's rules", () => {
  it("drafts the line only from what was said and the links added", () => {
    expect(draftLine(empty)).toBeNull();
    expect(draftLine({ ...empty, building: "a bakery chain", lookingFor: ["cofounder", "investors"], style: { ...empty.style, roles: ["building"] } }, [{ kind: "x" }, { kind: "instagram" }]))
      .toBe("Building a bakery chain; looking for a co-founder, investors; likes building; more on X and Instagram.");
    expect(draftLine({ ...empty, joinSomething: true, cofounding: true })).toBe("Looking to join something; open to co-founding.");
  });
  it("gives every line members by default and the investments to the investor alone", () => {
    expect(lifeAudiences({})).toMatchObject({ line: "members", building: "members", investments: "me" });
    const card = { ...empty, line: "Hi", building: "A farm", investments: [{ name: "Acme", year: 2024, note: null }] };
    expect(readableLife(card, { line: "anyone" }, "guest")).toEqual(["line"]);
    expect(readableLife(card, { line: "anyone" }, "member")).toEqual(["line", "building"]);
    expect(readableLife(card, { line: "anyone" }, "owner")).toEqual(["line", "building", "investments"]);
    expect(readableLife(card, { investments: "members" }, "member")).toContain("investments"); // shown only if they choose
  });
});

describe("the first-time questions", () => {
  // @spec Checklist 83 · six questions, each skippable, asked when Pantara Life is first opened
  it("asks six questions one at a time, each skippable, then drafts the card", async () => {
    const a = await person("Ana");
    expect(await myLife(a.id)).toBeNull(); // nothing is asked at sign-up: there is no card until Pantara Life is opened
    await db().insertInto("social_links").values({ id: uuidv7(), person_id: a.id, kind: "instagram", url: "https://instagram.com/ana" }).execute();
    expect(await answerLife({ question: "looking", lookingFor: ["cofounder"] }, { actor: a.actor })).toMatchObject({ ok: true, says: "Saved." });
    expect((await myLife(a.id))?.next).toBe("building");
    expect(await answerLife({ question: "building", skip: true }, { actor: a.actor })).toMatchObject({ ok: true, says: "Skipped." });
    expect(await answerLife({ question: "offer", offer: "Ten years of retail" }, { actor: a.actor })).toMatchObject({ ok: true });
    expect(await answerLife({ question: "commit", hours: 20, from: "2027-03-01", moneyMinor: "500000", currency: "EUR", wouldMove: true }, { actor: a.actor })).toMatchObject({ ok: true });
    expect(await answerLife({ question: "style", pace: "fast", risk: "some", setting: "remote", roles: ["selling"] }, { actor: a.actor })).toMatchObject({ ok: true });
    const mid = await myLife(a.id);
    expect(mid).toMatchObject({ next: "outside", askedAt: null, posted: false });
    expect(mid?.card).toMatchObject({ building: null, offer: "Ten years of retail", commit: { hours: 20, from: "2027-03-01", money: { minor: "500000", currency: "EUR" }, wouldMove: true }, style: { pace: "fast", roles: ["selling"] } });
    const done = await answerLife({ question: "outside", hobbies: ["Climbing"], places: ["Lisbon"] }, { actor: a.actor });
    expect(done).toMatchObject({ ok: true, says: expect.stringMatching(/Pantara AI drafted your card/) });
    const after = await myLife(a.id);
    expect(after).toMatchObject({ next: null, posted: false, card: { line: "Looking for a co-founder; likes selling; more on Instagram.", hobbies: ["Climbing"] } });
    expect(after?.askedAt).toBeInstanceOf(Date);
    // once done, the questions are not asked again
    expect(await answerLife({ question: "looking", lookingFor: ["mentor"] }, { actor: a.actor })).toMatchObject({ ok: true, says: expect.stringMatching(/questions are done/) });
    expect((await myLife(a.id))?.card.lookingFor).toEqual(["cofounder"]);
  });

  it("skips the rest at once, and refuses answering the rest in one go", async () => {
    const b = await person("Ben");
    expect(await answerLife({ question: "rest" }, { actor: b.actor })).toMatchObject({ ok: false, code: "input" });
    expect(await answerLife({ question: "building", building: "A rowing club app" }, { actor: b.actor })).toMatchObject({ ok: true });
    expect(await answerLife({ question: "rest", skip: true }, { actor: b.actor })).toMatchObject({ ok: true, says: expect.stringMatching(/drafted/) });
    expect(await myLife(b.id)).toMatchObject({ next: null, card: { building: "A rowing club app", line: "Building A rowing club app." } });
  });

  it("drafts nothing from nothing, and keeps a line the member typed", async () => {
    const c = await person("Cy");
    expect(await draftLife({}, { actor: c.actor })).toMatchObject({ ok: false, code: "empty" });
    expect(await saveLife({ line: "My own words", building: "A tea shop" }, { actor: c.actor })).toMatchObject({ ok: true, says: expect.stringMatching(/Only you see it/) });
    expect(await answerLife({ question: "rest", skip: true }, { actor: c.actor })).toMatchObject({ ok: true, says: expect.not.stringMatching(/drafted/) });
    expect((await myLife(c.id))?.card.line).toBe("My own words");
    expect(await draftLife({}, { actor: c.actor })).toMatchObject({ ok: true, says: expect.stringMatching(/Building A tea shop/) });
  });
});

describe("who reads which line", () => {
  // @spec Checklist 79 · each line has its own who-sees-it setting
  it("gives a visitor, a member and the owner each only their lines, and never an unposted card", async () => {
    const d = await person("Dee"); const m = await person("Max");
    await saveLife({ line: "Making boats", building: "A boatyard", offer: "Woodwork", cofounding: true, investments: [{ name: "Acme", year: 2023, note: null }],
      shown: { line: "anyone", offer: "me", cofounding: "members" } }, { actor: d.actor });
    expect(await lifeCardFor(d.id, m.actor)).toBeNull(); // kept to themselves until posted
    expect((await lifePeople(m.actor)).people.map((x) => x.personId)).not.toContain(d.id);
    expect(await postSocialCard({ post: true }, { actor: d.actor })).toMatchObject({ ok: true });

    const guest = await lifeCardFor(d.id, null);
    expect(guest?.lines).toEqual(["line"]);
    expect(guest?.card).toMatchObject({ line: "Making boats", building: null, offer: null, cofounding: false, investments: [] });
    const member = await lifeCardFor(d.id, m.actor);
    expect(member?.lines).toEqual(["line", "cofounding", "building"]);
    expect(member?.card).toMatchObject({ offer: null, investments: [] }); // the offer is theirs alone; the investments are theirs unless they choose
    const own = await lifeCardFor(d.id, d.actor);
    expect(own?.lines).toEqual(expect.arrayContaining(["offer", "investments"]));

    // the list applies the same audiences in its query
    const listed = (await lifePeople(m.actor, { cofounding: true })).people.find((x) => x.personId === d.id);
    expect(listed).toMatchObject({ line: "Making boats", building: "A boatyard", cofounding: true });
    await setCofounding({ on: false }, { actor: d.actor });
    expect((await lifePeople(m.actor, { cofounding: true })).people.map((x) => x.personId)).not.toContain(d.id);
    await saveLife({ line: "Making boats", building: "A boatyard", shown: { building: "me" } }, { actor: d.actor });
    expect((await lifePeople(m.actor)).people.find((x) => x.personId === d.id)?.building).toBeNull();
  });

  // @spec Checklist 78 · one identity check and one trust score behind both cards; a work card without a social card
  it("shows the same identity check and trust score as the work card, and links to it for proof", async () => {
    const o = await person("Ola"); const co = await makeCompany(o.id, { name: "Ola Works" });
    await db().insertInto("identity_checks").values({ id: uuidv7(), person_id: o.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
    const work = await workCardFor(o.id, null);
    expect(work).not.toBeNull(); // the work card stands without a social card
    expect(work?.lifeHref).toBeNull();
    await saveLife({ line: "Open to ideas", shown: { line: "anyone" } }, { actor: await actorFor(o.id, co.id) });
    await postSocialCard({ post: true }, { actor: await actorFor(o.id, co.id) });
    const life = await lifeCardFor(o.id, null);
    expect(life?.trust.badges).toEqual(work?.badges);
    expect(life?.trust.score).toBe(work?.score);
    expect(life?.trust.identity).toBe(true);
    expect(life?.workHref).toBe(`/record/${co.handle}/people/${o.id}`);
    expect((await workCardFor(o.id, null))?.lifeHref).toBe(`/life/${o.id}`);
  });
});

describe("looking tells no one", () => {
  // @spec Checklist 83 · looking at someone never notifies them; only an introduction request does
  it("writes nothing when a card is read or listed, and notifies on an introduction request", async () => {
    const e = await person("Eve"); const f = await person("Fin");
    await saveLife({ building: "A clinic", lookingFor: ["investors"], shown: { building: "members" } }, { actor: e.actor });
    await postSocialCard({ post: true }, { actor: e.actor });
    const [n0, ev0] = [await count("notifications", e.id), await count("events", e.id)];
    await lifeCardFor(e.id, f.actor); await lifeCardFor(e.id, null); await lifePeople(f.actor, { looking: "investors" });
    expect(await count("notifications", e.id)).toBe(n0);
    expect(await count("events", e.id)).toBe(ev0);

    expect(await askIntro({ personId: f.id }, { actor: f.actor })).toMatchObject({ ok: false, code: "self" });
    expect(await askIntro({ personId: e.id, note: "I fund clinics." }, { actor: f.actor })).toMatchObject({ ok: true });
    const told = await db().selectFrom("notifications").selectAll().where("person_id", "=", e.id).where("kind", "=", "life.intro_asked").execute();
    expect(told).toHaveLength(1);
    expect(told[0]).toMatchObject({ title: "Fin would like to be introduced", href: `/life/${f.id}` });
    // a card kept to its owner cannot be reached
    const g = await person("Gil");
    await saveLife({ building: "Secret", shown: { building: "me" } }, { actor: g.actor }); await postSocialCard({ post: true }, { actor: g.actor });
    expect(await askIntro({ personId: g.id }, { actor: f.actor })).toMatchObject({ ok: false, code: "not-found" });
  });
});
