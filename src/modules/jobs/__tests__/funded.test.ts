// Funded (Take-Rate §6): a job whose whole price is paid in and held carries a public mark, and the market has a reading for it; it never
// changes the order of the list.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import "@/modules/money/events";
import { post } from "../acts/post";
import { market } from "../queries";
import { cardFacts, marketDoor } from "../market-queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

describe("funded jobs", () => {
  it("are marked and filtered once their hold is paid in, and keep their place in the list", async () => {
    await db().insertInto("fields").values({ id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 }).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" }); const actor = await actorFor(p.id, co.id, "owner");
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute(); // pays in at posting (Take-Rate §8)
    const tag = `fund${Date.now().toString(36)}`;
    const body = (title: string, hold: string) => ({ title: `${tag} ${title}`, description: "x", fieldId: "PR", price: "50000", currency: "GBP", deadline: new Date(Date.now() + 7 * 86400_000), criteria: [{ text: "Done" }], paymentTerms: { hold, kinds: ["fiat"], upfrontPct: 0 }, visibility: "public" });
    const paid = shows(await post(body("paid in", "on_post"), { actor }));
    const later = shows(await post(body("pays on accept", "on_accept"), { actor }));
    const reader = await actorFor((await makePerson()).id);
    const before = (await marketDoor(reader)).funded;
    expect((await market({ q: tag, funded: true }, reader)).rows).toHaveLength(0); // a hold asked for is not yet funded
    await db().updateTable("holds").set({ state: "held", held_at: new Date() }).where("job_id", "=", paid.jobId).execute();
    expect((await market({ q: tag, funded: true }, reader)).rows.map((j) => j.code)).toEqual([paid.code]);
    expect((await marketDoor(reader)).funded).toBeGreaterThanOrEqual(before + 1);
    const facts = await cardFacts([paid.jobId, later.jobId], reader);
    expect([facts.funded.has(paid.jobId), facts.funded.has(later.jobId)]).toEqual([true, false]);
    expect((await market({ q: tag }, reader)).rows.map((j) => j.code)).toEqual([later.code, paid.code]); // newest first, funded or not
  });
});
