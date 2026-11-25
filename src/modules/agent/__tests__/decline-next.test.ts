// "Not now" leads somewhere (Jamie, client call 2026-11-24, 01:32:25): the decline is kept as a turn with where the conversation can go
// instead, by what was set aside, and a question already asked there is not offered again.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { uuidv7 } from "@/core/ids";
import { keepDeclined } from "@/core/agent/turns";
import { afterDecline } from "../next";
import { actorFor, makeCompany, makePerson } from "../../../../tests/setup/helpers";

describe("after Not now", () => {
  it("offers next steps by the card set aside, never one already asked, and something for any other card", () => {
    expect(afterDecline("studio.decompose")).toEqual(["Ask me a few more questions before breaking it down", "Research this for me first, then suggest a plan", "What could Pantara AI make for this straight away?"]);
    expect(afterDecline("studio.decompose", ["research this for me first, then suggest a plan"])).not.toContain("Research this for me first, then suggest a plan");
    expect(afterDecline("studio.postPlan")[0]).toBe("Post only the steps that can start now");
    expect(afterDecline("messages.send")).toEqual(["What else can you do for me here?"]);
  });

  it("keeps the decline as a turn the model reads next, with the chips on it", async () => {
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    const t = uuidv7();
    await db().insertInto("assistant_threads").values({ id: t, company_id: actor.companyId!, person_id: actor.personId, title: "t", screen: "/studio", surface: "studio" }).execute();
    await keepDeclined(t, "studio.decompose", uuidv7(), afterDecline("studio.decompose"));
    const turn = await db().selectFrom("assistant_turns").select(["role", "body", "parts", "credits"]).where("thread_id", "=", t).executeTakeFirstOrThrow();
    expect(turn).toMatchObject({ role: "assistant", credits: 0 });
    expect(turn.body).toMatch(/^Not now/);
    expect(turn.parts).toEqual(expect.arrayContaining([expect.objectContaining({ type: "did", says: "Not now. Nothing was done." }), expect.objectContaining({ type: "chips", items: afterDecline("studio.decompose") })]));
  });
});
