// Societies in the house's look (client call 2026-11-26, 43:51: "we haven't touched Society"): a plain head with New society inside the page,
// flat cards and hairline lists, sentence case, no monospace, no status dots; the doors (investors' included) as before.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/societies", useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { db } from "@/core/db/client";
import { societyDirectory, societyRoom } from "../society-queries";
import { Doors } from "../ui/Doors";
import { RoomCard } from "../ui/RoomCard";
import { RoomHero } from "../ui/RoomHero";
import { Glance, OpenJobs, Activity } from "../ui/Glance";
import { DOORS } from "../ui/door";
import { DoorPick } from "../ui/DoorPick";
import { actorFor, makeCompany, makePerson, makeRoom } from "../../../../tests/setup/helpers";

const OK = { ok: true as const };
const text = (html: string) => html.replace(/<template[\s\S]*?<\/template\s*>|<style[\s\S]*?<\/style\s*>/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " "); // NumberFlow's own styles are not copy

describe("Societies read like the Market, Inbox and Wire", () => {
  it("the head carries New society and nothing else; a card says you're a member in words, never a lamp or a dot (2026-12-07: easy to understand)", async () => {
    const owner = await makePerson(); const oc = await makeCompany(owner.id, { name: "Vault Runners" });
    const guest = await makePerson(); const gc = await makeCompany(guest.id, { name: "Guest Co" });
    const id = await makeRoom(oc.id);
    await db().insertInto("society_members").values({ society_id: id, company_id: oc.id, role: "owner" }).execute();
    const slug = (await db().selectFrom("societies").select("slug").where("id", "=", id).executeTakeFirstOrThrow()).slug;
    const inside = await actorFor(owner.id, oc.id, "owner"); const outside = await actorFor(guest.id, gc.id, "owner");

    const d = await societyDirectory(inside);
    const head = renderToStaticMarkup(<Doors d={d} canStart />);
    expect(head).toMatch(/<h1[^>]*>Societies<\/h1>/);
    expect(head).toContain('href="/societies/new"');
    expect(text(head)).toContain("New society");
    expect(renderToStaticMarkup(<Doors d={d} canStart={false} />)).not.toContain("/societies/new"); // a viewer is not offered a door that refuses
    expect(head).not.toContain("hall-");

    const mine = renderToStaticMarkup(<RoomCard s={d.rooms.find((r) => r.id === id)!} gate={OK} />);
    expect(text(mine)).toContain("You're a member");
    expect(mine).toMatch(/>Open<\/a>/);
    expect(text(mine)).toContain("Anyone can join"); // who can join, in plain words
    expect(mine).not.toMatch(/rc-lamp|rc-arch|>IN</);

    const theirs = renderToStaticMarkup(<RoomCard s={(await societyDirectory(outside)).rooms.find((r) => r.id === id)!} gate={OK} />);
    expect(theirs).toContain(">Join</button>");
    expect(text(theirs)).not.toMatch(/door/i); // the card says who can join, never "the door"
    expect(text(theirs)).not.toContain("open work"); // an outsider gets no count of the room's work, not a zero

    const room = (await societyRoom(slug, inside))!;
    const hero = renderToStaticMarkup(<RoomHero s={room} gate={OK} />);
    expect(text(hero)).toContain("You run this society");
    expect(hero).toContain("Post a job to this society");
    expect(hero).not.toMatch(/rh-door|hall-frame|fx-sheen/);

    for (const html of [head, mine, theirs, hero]) {
      expect(html).not.toContain("font-mono");
      expect(text(html)).not.toMatch(/[—–]|--/);
    }
  });

  it("the list's side column carries the figures, the open jobs in the reader's societies and what happened lately; a society's head says who can join (2026-12-07)", async () => {
    const owner = await makePerson(); const oc = await makeCompany(owner.id, { name: "Side Runners" });
    const guest = await makePerson(); const gc = await makeCompany(guest.id, { name: "Side Guest" });
    const id = await makeRoom(oc.id);
    await db().insertInto("society_members").values({ society_id: id, company_id: oc.id, role: "owner" }).execute();
    const slug = (await db().selectFrom("societies").select("slug").where("id", "=", id).executeTakeFirstOrThrow()).slug;
    const inside = await actorFor(owner.id, oc.id, "owner"); const outside = await actorFor(guest.id, gc.id, "owner");

    const d = await societyDirectory(inside);
    const glance = text(renderToStaticMarkup(<Glance f={d.figures} member />));
    for (const l of ["At a glance", "You are in", "Can join now", "Societies on Pantara", "Memberships"]) expect(glance).toContain(l);
    expect(text(renderToStaticMarkup(<Glance f={d.figures} member={false} />))).not.toContain("You are in"); // a visitor reads Pantara's figures alone
    expect(renderToStaticMarkup(<OpenJobs rooms={d.rooms} total={d.figures.inYourRooms} />)).toContain(`href="/societies/${slug}"`);
    expect(renderToStaticMarkup(<OpenJobs rooms={(await societyDirectory(outside)).rooms} total={0} />)).toBe(""); // in no society: no figure, not a zero
    expect(text(renderToStaticMarkup(<Activity rows={[]} tz="UTC" />))).toContain("Nothing yet");

    // outside an open society: who can join in its own box, that the reader qualifies, and Join
    const out = renderToStaticMarkup(<RoomHero s={(await societyRoom(slug, outside))!} gate={OK} />);
    for (const l of ["To join", "Anyone can join", "You qualify"]) expect(text(out)).toContain(l);
    expect(out).toContain(">Join</button>");
    expect(text(out)).not.toMatch(/[—–]|--/);
  });

  it("every door is still offered, investors' doors included (the merged branch's Capital doors)", () => {
    expect(Object.keys(DOORS)).toEqual(expect.arrayContaining(["open", "investors", "investors_pro"]));
  });

  it("a new society picks who can join from tiles, with only that door's setting and its help behind an i (2026-12-08)", () => {
    const doors = Object.entries(DOORS).map(([kind, d]) => ({ kind, asks: d.asks.map(({ hint: _hint, ...a }) => a) }));
    const open = renderToStaticMarkup(<DoorPick doors={doors} fields={[]} />);
    expect((open.match(/<input[^>]*name="kind"[^>]*>/g) ?? []).filter((t) => t.includes('type="radio"')).length).toBe(Object.keys(DOORS).length);
    for (const word of ["Anyone can join", "Trust Score bar", "By invitation only", "Members vote you in", "Investors only", "Investor Pro only"]) expect(text(open)).toContain(word);
    expect(open).not.toMatch(/name="(min|fieldId|threshold)"/); // an open door asks for nothing
    const vote = renderToStaticMarkup(<DoorPick doors={doors} fields={[]} initial="vote" />);
    expect(vote).toContain('name="threshold"');
    expect(vote).toContain('aria-label="About votes needed"');
    expect(text(vote)).not.toContain("keep this at 1"); // the help waits behind the i
    expect(text(vote)).not.toMatch(/Running the room|more votes than members/);
  });
});
