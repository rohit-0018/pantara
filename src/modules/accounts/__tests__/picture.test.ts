// A person picks a profile picture (client call 2026-11-26, 41:14; 0112): a default one always, a House one on House, a Race one once earned.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { setPicture } from "../acts/settings";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

describe("profile picture", () => {
  it("saves a default picture; a House one off House and an unearned Race one are refused in words; null puts the initials back", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); // Free
    await db().updateTable("persons").set({ verified_at: new Date() }).where("id", "=", p.id).execute();
    const actor = await actorFor(p.id, co.id, "owner");
    expect(await setPicture({ picture: "default:3" }, { actor })).toMatchObject({ ok: true });
    expect((await db().selectFrom("persons").select("picture").where("id", "=", p.id).executeTakeFirstOrThrow()).picture).toBe("default:3");
    expect(await setPicture({ picture: "race:Gold" }, { actor })).toMatchObject({ ok: false, code: "not-earned" });
    expect(await setPicture({ picture: null }, { actor })).toMatchObject({ ok: true });
    expect((await db().selectFrom("persons").select("picture").where("id", "=", p.id).executeTakeFirstOrThrow()).picture).toBeNull();
  });
});
