// /market?field=PR,SC (Kirill 2026-10-21, stage 5): the onboarding count and the list it opens read the same set of fields.
import { describe, it, expect } from "vitest";
import { db } from "@/core/db/client";
import { post } from "../acts/post";
import { market } from "../queries";
import { marketCount } from "../market-queries";
import { actorFor, makeCompany, makePerson, shows, passInvestorCheck, passRaiserCheck } from "../../../../tests/setup/helpers";

const body = (over: Record<string, unknown>) => ({ title: "Index the bridge events", description: "Subgraph plus a dashboard.", fieldId: "PR", price: "80000", currency: "GBP", deadline: new Date(Date.now() + 86400_000), criteria: [{ text: "Subgraph deployed" }], paymentTerms: { hold: "on_accept", kinds: ["fiat"], upfrontPct: 0 }, visibility: "public", ...over });

describe("market over several fields", () => {
  it("counts exactly the rows the list returns, for one field and for several", async () => {
    await db().insertInto("fields").values([
      { id: "PR", name: "Protocol Engineering", hue_solid: "#2f6fed", hue_room: "#e4ecfd", hue_deep: "#1a3f8f", position: 1 },
      { id: "CP", name: "Capital", hue_solid: "#c79a18", hue_room: "#f8f0d9", hue_deep: "#775c0e", position: 11 },
      { id: "FE", name: "Front End", hue_solid: "#8b47e0", hue_room: "#eee5fc", hue_deep: "#542a8a", position: 3 },
    ]).onConflict((oc) => oc.doNothing()).execute();
    const p = await makePerson(); const co = await makeCompany(p.id); const actor = await actorFor(p.id, co.id, "owner");
    await passRaiserCheck(co.id); // only an accepted raiser posts a capital job
    const tag = `fields${Date.now()}`;
    for (const [f, price] of [["PR", "80000"], ["CP", "90000"], ["FE", "300000"]] as const) shows(await post(body({ title: `${tag} ${f}`, fieldId: f, price }), { actor }));
    const viewer = await actorFor((await makePerson()).id);
    const both = { q: tag, fields: ["PR", "FE"] };
    expect(await marketCount({ q: tag, fields: ["PR", "CP"] }, viewer)).toBe(1); // a raise is never on the market (Capital Tab)
    expect((await market(both, viewer)).rows).toHaveLength(2);
    expect(await marketCount(both, viewer)).toBe(2);
    const paying = { ...both, priceMin: 100000n, currency: "GBP" };
    expect(await marketCount(paying, viewer)).toBe((await market(paying, viewer)).rows.length);
    expect(await marketCount(paying, viewer)).toBe(1);
    expect(await marketCount({ q: tag, field: "FE" }, viewer)).toBe(1);
  });
});
