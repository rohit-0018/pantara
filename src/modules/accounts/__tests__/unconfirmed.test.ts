// @spec §Accounts · U3 · status report 2026-12-11, B07: an address that was typed wrong must not trap the person in the account
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { updateProfile } from "../acts/settings";
import { requestDeletion, cancelDeletion } from "../acts/data";
import { correctEmail } from "../acts/verify";
import { actorFor, makePerson } from "../../../../tests/setup/helpers";

const PW = "correct-horse-battery-staple";

describe("an account whose email is not confirmed", () => {
  it("can be named, closed and kept after all, and its address put right", async () => {
    const p = await makePerson({ verified: false, password: PW });
    const me = await actorFor(p.id);
    const named = await updateProfile({ name: "Right Name" }, { actor: me });
    expect(named.ok, JSON.stringify(named)).toBe(true);
    expect((await db().selectFrom("persons").select("name").where("id", "=", p.id).executeTakeFirstOrThrow()).name).toBe("Right Name");
    const right = `right-${p.id.slice(-8)}@example.test`;
    const fixed = await correctEmail({ email: right }, { actor: me });
    expect(fixed.ok, JSON.stringify(fixed)).toBe(true);
    const close = await requestDeletion({ password: PW, confirm: "delete my account" }, { actor: me });
    expect(close.ok, JSON.stringify(close)).toBe(true);
    const keep = await cancelDeletion({}, { actor: me });
    expect(keep.ok, JSON.stringify(keep)).toBe(true);
    expect((await db().selectFrom("persons").select("state").where("id", "=", p.id).executeTakeFirstOrThrow()).state).toBe("active");
  });
});
