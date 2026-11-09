// The Studio searches the member's network and drafts a message the member sends (client call 2026-11-07, P17).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { termsOf, NETWORK_READ, DRAFT_MESSAGE_READ } from "../network-tools";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

describe("network tools", () => {
  it("keeps the words that say what a company does", () => {
    expect(termsOf("Who in my network has a shipping business?")).toEqual(["shipping"]);
    expect(termsOf("any brand design companies")).toEqual(["brand", "design"]);
  });

  it("says the network is empty rather than guessing when no job has joined two companies", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id);
    const r = await NETWORK_READ.run({ q: "shipping" }, await actorFor(p.id, co.id, "owner"));
    expect(r).toMatchObject({ rows: 0, thin: true });
  });

  it("asks for a search word instead of listing everyone", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id);
    expect(await NETWORK_READ.run({ q: "who is in the network" }, await actorFor(p.id, co.id, "owner"))).toMatchObject({ rows: 0, thin: true });
  });

  it("checks who the draft is for and never sends", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id);
    const to = await makeCompany((await makePerson()).id, { handle: "kelp-freight", name: "Kelp Freight" });
    await db().updateTable("companies").set({ in_directory: true }).where("id", "=", to.id).execute();
    const actor = await actorFor(p.id, co.id, "owner");
    const ok = await DRAFT_MESSAGE_READ.run({ to: "kelp-freight", body: "Hi, could you quote a pallet run?" }, actor);
    expect(ok).toMatchObject({ rows: 1, thin: false, sources: [{ href: "/record/kelp-freight" }] });
    expect(await db().selectFrom("messages").select("id").where("company_id", "=", co.id).execute()).toHaveLength(0);
    expect(await DRAFT_MESSAGE_READ.run({ to: "nobody-by-that-name", body: "Hello there" }, actor)).toMatchObject({ rows: 0, thin: true });
  });
});
