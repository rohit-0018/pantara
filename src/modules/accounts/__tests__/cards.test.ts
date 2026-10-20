// The social card (client call 2026-10-19, items 12–17): who reads which item, saving, posting, taking down, and the record's people.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { listFrom, readableItems, audiences, isEmptyCard, type SocialCard } from "../cards";
import { saveSocialCard, postSocialCard } from "../acts/cards";
import { updateProfile } from "../acts/settings";
import { socialCardOf } from "../queries";
import { recordFor } from "@/modules/records/queries";
import { actorFor, makePerson, makeCompany } from "../../../../tests/setup/helpers";

const card = (over: Partial<SocialCard> = {}): SocialCard => ({ line: "Weekend sailor", hobbies: ["Sailing", "Chess"], causes: [], charities: ["Ocean Trust"], goals: ["Net zero travel by 2030"], place: "Lisbon", ...over });

describe("the social card's rules", () => {
  it("reads a typed list one per line or by commas, trimmed, with repeats kept once", () => {
    expect(listFrom(" Sailing \n\nchess, Chess,  rock   climbing ")).toEqual(["Sailing", "chess", "rock climbing"]);
    expect(listFrom(undefined)).toEqual([]);
  });
  it("defaults every item to Pantara members and ignores an audience it does not know", () => {
    expect(audiences({ line: "anyone", place: "everyone" })).toMatchObject({ line: "anyone", place: "members", hobbies: "members" });
  });
  it("gives a guest only the items for anyone, a member those and the members' items, and the owner everything; empty items never", () => {
    const shown = { line: "anyone", hobbies: "members", charities: "me", goals: "anyone", place: "me" };
    expect(readableItems(card(), shown, "guest")).toEqual({ line: "Weekend sailor", goals: ["Net zero travel by 2030"] });
    expect(readableItems(card(), shown, "member")).toEqual({ line: "Weekend sailor", hobbies: ["Sailing", "Chess"], goals: ["Net zero travel by 2030"] });
    expect(Object.keys(readableItems(card(), shown, "owner")).sort()).toEqual(["charities", "goals", "hobbies", "line", "place"]);
    expect(isEmptyCard(card({ line: null, hobbies: [], charities: [], goals: [], place: "" }))).toBe(true);
  });
});

describe("accounts.saveSocialCard / postSocialCard", () => {
  it("saves a card that only its owner sees, posts it, and takes it down", async () => {
    const p = await makePerson(); const actor = await actorFor(p.id);
    expect(await postSocialCard({ post: true }, { actor })).toMatchObject({ ok: false, code: "empty" }); // nothing to post yet
    expect(await saveSocialCard({ ...card(), shown: { line: "anyone" } }, { actor })).toMatchObject({ ok: true, says: expect.stringMatching(/Only you/) });
    expect((await socialCardOf(p.id))?.posted_at).toBeNull(); // it starts switched off
    expect(await postSocialCard({ post: true }, { actor })).toMatchObject({ ok: true, says: expect.stringMatching(/Posted/) });
    expect((await socialCardOf(p.id))?.posted_at).toBeInstanceOf(Date);
    expect(await saveSocialCard({ ...card({ line: "Sailor and cook" }) }, { actor })).toMatchObject({ ok: true, says: expect.stringMatching(/posted card/) });
    expect(await postSocialCard({ post: false }, { actor })).toMatchObject({ ok: true, says: expect.stringMatching(/Taken down/) });
    expect((await socialCardOf(p.id))?.posted_at).toBeNull();
  });
  it("never leaves an emptied card posted", async () => {
    const p = await makePerson(); const actor = await actorFor(p.id);
    await saveSocialCard(card(), { actor }); await postSocialCard({ post: true }, { actor });
    expect(await saveSocialCard({ line: "", place: "" }, { actor })).toMatchObject({ ok: true, says: expect.stringMatching(/no longer posted/) });
    expect((await socialCardOf(p.id))?.posted_at).toBeNull();
  });
  it("refuses more than twelve in a list and an unknown audience, and an address not yet confirmed", async () => {
    const p = await makePerson(); const actor = await actorFor(p.id);
    expect(await saveSocialCard({ hobbies: Array.from({ length: 13 }, (_, i) => `h${i}`) }, { actor })).toMatchObject({ ok: false });
    expect(await saveSocialCard({ shown: { line: "everyone" } }, { actor })).toMatchObject({ ok: false });
    const fresh = await makePerson({ verified: false });
    expect(await saveSocialCard(card(), { actor: await actorFor(fresh.id) })).toMatchObject({ ok: false });
  });
});

describe("the people on a record", () => {
  it("shows a posted social card item by item to who may read it, and an unposted one to nobody", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id);
    await updateProfile({ name: "Ines Duarte", headline: "Smart-contract auditor" }, { actor });
    await saveSocialCard({ ...card(), shown: { line: "anyone", hobbies: "members", charities: "me" } }, { actor });
    const stranger = await actorFor((await makePerson()).id);
    const mine = (r: Awaited<ReturnType<typeof recordFor>>) => r?.profiles.find((x) => x.id === p.id);
    expect(mine(await recordFor(co.handle, stranger))?.social ?? null).toBeNull(); // not posted: nobody sees it

    await postSocialCard({ post: true }, { actor });
    const asMember = mine(await recordFor(co.handle, stranger))!.social!;
    expect(asMember).toMatchObject({ line: "Weekend sailor", hobbies: ["Sailing", "Chess"] });
    expect(asMember.charities).toBeUndefined(); // "only me" never leaves the server
    const guest = await recordFor(co.handle, null);
    expect(guest).not.toBeNull();
    expect(mine(guest)?.social).toEqual({ line: "Weekend sailor" }); // a signed-out visitor reads only what is for anyone
    const row = await db().selectFrom("social_cards").select("person_id").where("person_id", "=", p.id).executeTakeFirst();
    expect(row?.person_id).toBe(p.id);
  });
});
