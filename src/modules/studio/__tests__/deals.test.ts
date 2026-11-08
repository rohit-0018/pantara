// Deals become bricks (client call 2026-11-07, P16): one brick each at the creator's fee, or one block; free, a draft, never posted.
import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/core/db/client";
import { planFromDeals } from "../acts/deals";
import { specs } from "@/modules/agent/catalogue";
import { actorFor, makeCompany, makePerson, shows } from "../../../../tests/setup/helpers";
import { FIELDS } from "../../../../db/seed/system/fields";

beforeAll(async () => {
  await db().insertInto("fields").values(FIELDS.map((f, i) => ({ id: f.id, name: f.name, gloss: f.gloss, open: f.open, requires_licence_kind: f.requires, hue_solid: f.solid, hue_room: f.room, hue_deep: f.deep, position: i }))).onConflict((oc) => oc.doNothing()).execute();
});
async function setUp() {
  const p = await makePerson(); const co = await makeCompany(p.id);
  await db().insertInto("identity_checks").values({ id: crypto.randomUUID(), person_id: p.id, kind: "person", provider: "manual", state: "passed", checked_by: "test", checked_at: new Date() }).execute();
  return { actor: await actorFor(p.id, co.id, "owner"), co };
}
const stored = async (id: string) => (await db().selectFrom("studio_plans").selectAll().where("id", "=", id).executeTakeFirstOrThrow());
const DEALS = [{ title: "Pallet run to Rotterdam", fee: "250" }, { title: "Customs paperwork for Acme", fee: "1,200.50" }, { title: "Cold storage for Kelp Co" }];

describe("studio.planFromDeals", () => {
  it("makes one unposted brick per deal at the fee the creator gave, and leaves a missing fee empty", async () => {
    const s = await setUp();
    const { planId } = shows(await planFromDeals({ mode: "separate", deals: DEALS }, { actor: s.actor })) as { planId: string };
    const p = await stored(planId);
    expect(p.state).toBe("draft");
    expect((p.rows as { seq: number; price: string | null; postedJobId?: string | null; dependsOn: number[] }[]).map((r) => [r.seq, r.price, r.postedJobId ?? null, r.dependsOn])).toEqual([[1, "25000", null, []], [2, "120050", null, []], [3, null, null, []]]);
    expect(await db().selectFrom("jobs").select("id").where("company_id", "=", s.co.id).execute()).toHaveLength(0);
  });

  it("makes one block priced at the sum of the fees, or at the fee given for it", async () => {
    const s = await setUp();
    const a = shows(await planFromDeals({ mode: "one", deals: DEALS.slice(0, 2) }, { actor: s.actor })) as { planId: string };
    const rowsA = (await stored(a.planId)).rows as { price: string }[];
    expect(rowsA).toHaveLength(1); expect(rowsA[0]!.price).toBe("145050");
    const b = shows(await planFromDeals({ mode: "one", deals: DEALS.slice(0, 2), blockFee: "999" }, { actor: s.actor })) as { planId: string };
    expect(((await stored(b.planId)).rows as { price: string }[])[0]!.price).toBe("99900");
  });

  it("refuses a fee that is not a number and a field that does not exist", async () => {
    const s = await setUp();
    expect(await planFromDeals({ mode: "separate", deals: [{ title: "Pallet run", fee: "lots" }] }, { actor: s.actor })).toMatchObject({ ok: false, code: "bad-price" });
    expect(await planFromDeals({ mode: "separate", deals: [{ title: "Pallet run" }], fieldId: "ZZ" }, { actor: s.actor })).toMatchObject({ ok: false, code: "bad-field" });
  });

  it("is a tool the Studio has, with the network search and the message draft beside it", () => {
    const names = specs().map((x) => x.name);
    expect(names).toEqual(expect.arrayContaining(["studio_planFromDeals", "my_network", "draft_message"]));
    expect(specs().find((x) => x.name === "draft_message")!.input_schema.properties).toHaveProperty("intent");
  });
});
