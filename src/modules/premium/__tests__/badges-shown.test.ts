// A company shows or hides its earned badges on the record and the Wire (client call 2026-11-26, 41:14; 0111).
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { setBadgeShown } from "../acts/investor";
import { post } from "@/modules/feed/acts/feed";
import { feed } from "@/modules/feed/queries";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";

describe("badge switches", () => {
  it("hiding the plan badge takes it off the Wire for everyone; showing it brings it back; the choice is kept per company", async () => {
    // @spec design/calls/2026-11-26-call-transcript 41:14 · edit your badges
    const p = await makePerson(); const co = await makeCompany(p.id, { plan: "house" });
    await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "t", checked_at: new Date() }).execute();
    const actor = await actorFor(p.id, co.id, "owner");
    const { postId } = shows(await post({ body: "Hello from a House company." }, { actor })) as { postId: string };
    const plan = async () => (await feed({ kind: "all" }, null)).find((x) => x.id === postId)!.badges.plan;
    expect(await plan()).toMatchObject({ code: "house" });
    shows(await setBadgeShown({ badge: "plan", show: false }, { actor }));
    expect(await plan()).toBeNull();
    expect((await db().selectFrom("companies").select("hidden_badges").where("id", "=", co.id).executeTakeFirstOrThrow()).hidden_badges).toEqual(["plan"]);
    shows(await setBadgeShown({ badge: "plan", show: true }, { actor }));
    expect(await plan()).toMatchObject({ code: "house" });
    expect(await setBadgeShown({ badge: "investor" as never, show: false }, { actor })).toMatchObject({ ok: false }); // the investor badge keeps its own switch
  });
});
