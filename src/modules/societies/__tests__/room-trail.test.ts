// What happened lately in a reader's rooms (the Societies page's trail, 2026-11-28): the events its acts emitted, for rooms the reader is
// in only, a removal said without its reason.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { create, apply, removeMember } from "../acts/society";
import { roomTrail } from "../society-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

async function company(name: string) {
  const p = await makePerson(); const co = await makeCompany(p.id, { name });
  await db().updateTable("companies").set({ plan: "house" }).where("id", "=", co.id).execute();
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { co, actor: await actorFor(p.id, co.id, "owner") };
}

describe("the trail of a reader's rooms", () => {
  it("lists who came in and who was removed in a room the reader is in, never the reason, and nothing to a company outside it", async () => {
    // @spec §Societies · 11
    const owner = await company("Trail owner"); const member = await company("Trail member"); const outsider = await company("Trail outsider");
    const slug = `trail-${crypto.randomUUID().slice(0, 8)}`;
    const room = shows(await create({ slug, name: "Trail room", purpose: "A room whose trail the page reads back.", door: { kind: "open" } }, { actor: owner.actor }));
    shows(await apply({ societyId: room.societyId }, { actor: member.actor }));
    shows(await removeMember({ societyId: room.societyId, companyId: member.co.id, reason: "A private reason for the runners." }, { actor: owner.actor }));

    const seen = await roomTrail(owner.actor);
    const mine = seen.filter((r) => r.room.slug === slug);
    expect(mine.map((r) => r.kind)).toEqual(["left", "admitted", "created"]); // newest first
    expect(mine[0]).toMatchObject({ removed: true, company: { name: "Trail member" } });
    expect(JSON.stringify(seen)).not.toContain("A private reason");

    expect(await roomTrail(outsider.actor)).toEqual([]); // in no room: no trail
    expect((await roomTrail(member.actor)).some((r) => r.room.slug === slug)).toBe(false); // removed: no longer reads it
    expect(await roomTrail(null)).toEqual([]);
  });
});
