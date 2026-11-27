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
import { DOORS } from "../ui/door";
import { actorFor, makeCompany, makePerson, makeRoom } from "../../../../tests/setup/helpers";

const OK = { ok: true as const };
const text = (html: string) => html.replace(/<template[\s\S]*?<\/template\s*>|<style[\s\S]*?<\/style\s*>/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " "); // NumberFlow's own styles are not copy

describe("Societies read like the Market, Inbox and Wire", () => {
  it("the head carries New society and the counts as a hairline strip; a card says you're in in words, never a lamp or a dot", async () => {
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
    expect(text(mine)).toContain("You're in");
    expect(text(mine)).toContain("Open the room");
    expect(mine).not.toMatch(/rc-lamp|rc-arch|>IN</);

    const theirs = renderToStaticMarkup(<RoomCard s={(await societyDirectory(outside)).rooms.find((r) => r.id === id)!} gate={OK} />);
    expect(text(theirs)).toContain("You clear the door");
    expect(theirs).toContain(">Join</button>");
    expect(text(theirs)).not.toContain("open work"); // an outsider gets no count of the room's work, not a zero

    const room = (await societyRoom(slug, inside))!;
    const hero = renderToStaticMarkup(<RoomHero s={room} gate={OK} />);
    expect(text(hero)).toContain("You run this room");
    expect(hero).toContain("Post a job to this room");
    expect(hero).not.toMatch(/rh-door|hall-frame|fx-sheen/);

    for (const html of [head, mine, theirs, hero]) {
      expect(html).not.toContain("font-mono");
      expect(text(html)).not.toMatch(/[—–]|--/);
    }
  });

  it("every door is still offered, investors' doors included (the merged branch's Capital doors)", () => {
    expect(Object.keys(DOORS)).toEqual(expect.arrayContaining(["open", "investors", "investors_pro"]));
  });
});
