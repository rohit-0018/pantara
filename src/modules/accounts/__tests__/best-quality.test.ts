// Best quality follows the account, so testers sharing one login share it (owner 2026-12-05).
import { describe, expect, it } from "vitest";
import { db } from "@/core/db/client";
import { setBestQuality } from "../acts/preferences";
import { actorFor, makePerson } from "../../../../tests/setup/helpers";

describe("Best quality on the account", () => {
  it("is on for a new account, and the switch saves it to the account for every session", async () => {
    // @spec client chat 2026-12-02: quality gates inside the chat box
    const p = await makePerson();
    expect((await actorFor(p.id)).settings.bestQuality).toBe(true);
    expect((await setBestQuality({ on: false }, { actor: await actorFor(p.id) })).ok).toBe(true);
    expect((await actorFor(p.id)).settings.bestQuality).toBe(false); // another session of the same login reads it off
    const row = await db().selectFrom("persons").select("best_quality").where("id", "=", p.id).executeTakeFirstOrThrow();
    expect(row.best_quality).toBe(false);
    await setBestQuality({ on: true }, { actor: await actorFor(p.id) });
    expect((await actorFor(p.id)).settings.bestQuality).toBe(true);
  });
});
