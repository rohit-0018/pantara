// The handle verdict Join, a handle change and the live check share (client call 2026-10-19, item 23).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { handleVerdict, handleSuggestions, HANDLE_TAKEN } from "../names";
import { changeHandle } from "../acts/company";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

const fresh = () => `hc${uuidv7().slice(-8).replace(/[^a-z0-9]/g, "a")}`;

describe("handleVerdict", () => {
  it("passes a free handle, and says why a malformed, reserved, taken or look-alike one is not", async () => {
    const h = fresh();
    expect(await handleVerdict(db(), h, null)).toBeNull();
    expect(await handleVerdict(db(), "ab", null)).toMatch(/3–30/);
    expect(await handleVerdict(db(), "-abc", null)).toMatch(/3–30/);
    expect(await handleVerdict(db(), "Ada Okafor", null)).toMatch(/3–30/);
    expect(await handleVerdict(db(), "pantara-support", null)).toMatch(/reserved/);
    const p = await makePerson(); const co = await makeCompany(p.id, { handle: h });
    expect(await handleVerdict(db(), h, null)).toBe(HANDLE_TAKEN);
    expect(await handleVerdict(db(), h, co.id)).toBeNull(); // its own handle is no obstacle to itself
    expect(await handleVerdict(db(), `${h.slice(0, 2)}-${h.slice(2)}`, null)).toMatch(new RegExp(`@${h}`)); // a hyphen away: a look-alike

    // a person having the handle also marks it taken
    const personHandle = fresh();
    const p2 = await makePerson();
    await db().updateTable("persons").set({ handle: personHandle }).where("id", "=", p2.id).execute();
    expect(await handleVerdict(db(), personHandle, null)).toBe(HANDLE_TAKEN);
    expect(await handleVerdict(db(), personHandle, null, p2.id)).toBeNull(); // free to the person themselves
    expect(await handleVerdict(db(), `${personHandle.slice(0, 2)}-${personHandle.slice(2)}`, null)).toMatch(new RegExp(`@${personHandle}`));
  });

  it("keeps a company's old handle for its redirect, and frees it to that company alone", async () => {
    const p = await makePerson(); const old = fresh(); const co = await makeCompany(p.id, { handle: old });
    const actor = await actorFor(p.id, co.id, "owner");
    expect((await changeHandle({ handle: fresh() }, { actor })).ok).toBe(true);
    expect(await handleVerdict(db(), old, null)).toBe(HANDLE_TAKEN);
    expect(await handleVerdict(db(), old, co.id)).toBeNull();
  });
});

describe("handleSuggestions", () => {
  it("offers up to three free handles near a taken one, each one the verdict passes", async () => {
    const h = fresh(); const p = await makePerson(); await makeCompany(p.id, { handle: h });
    await makeCompany(p.id, { handle: `${h}-2` }); // the first idea is taken too, so it is skipped
    const s = await handleSuggestions(db(), h, null);
    expect(s).toHaveLength(3);
    expect(s).not.toContain(`${h}-2`);
    expect(await handleSuggestions(db(), `${h}-2`, null)).not.toContain(`${h}-2-2`); // a numbered handle is suggested from its name, not numbered twice
    for (const x of s) { expect(x.startsWith(h)).toBe(true); expect(await handleVerdict(db(), x, null)).toBeNull(); }
  });
});
