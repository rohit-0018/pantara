// @spec status report 2026-12-11 B04, B09 · the business a piece is for never decides who makes the piece. Pure: no database, no network.
import { describe, it, expect } from "vitest";
import { aiMode, aiKindOf, normaliseCut, withoutClient, FORMAT_RULES } from "../cut";
import { pieceOf } from "@/modules/studio/acts/piece";
import { JOB_TYPES } from "../../../../db/seed/system/fields";

const registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: true }));

describe("a piece for a business is the piece, whatever the business does", () => {
  const trades = ["a UK bookkeeping service", "a tax adviser", "a plumbing company", "a cleaning service", "a recruitment agency", "a delivery service", "a hosting company", "an insurance broker", "a catering company", "kitchen fitters", "a bakery", "a law firm", "a bookkeeping service for small UK businesses", "a bookkeeping and tax practice", "a sign company", "a strategy consultancy"];
  it.each(trades)("logo, site and flyer for %s", (who) => {
    for (const t of [`Logo for ${who}`, `Three logo directions for ${who}`]) expect(pieceOf(t), t).toMatchObject({ kind: "logo concept" });
    for (const t of [`Website for ${who}`, `One-page website for ${who}`, `Landing page for ${who} with services and prices`]) expect(pieceOf(t), t).toMatchObject({ kind: "website" });
    expect(pieceOf(`Brand identity for ${who}`)).toMatchObject({ kind: "brand identity" });
    expect(aiMode("DS", `Flyer for ${who}`)).toBe("full");
  });

  it.each(["Bookkeeping service logo", "Plumbing company website", "Tax adviser's landing page", "House cleaning company flyers", "Recruitment agency one-page website", "Bookkeeping website", "Catering logo"])("%s", (t) => {
    expect(aiMode("DS", t)).toBe("full");
  });

  it("work that needs hands, a server or a licence stays the Market's", () => {
    for (const t of ["Bookkeeping for a new company", "Plumbing for a bakery", "Website hosting for a bakery", "Website launch for a bakery", "Printed flyers for a cleaning company", "Flyer printing for a bakery", "Flyers for distribution in Leeds", "Stickers for shipping", "Logo installed on the shopfront",
      "Website for a bakery and hosting on our servers", "Website for a restaurant with a kitchen fit-out", "Recruitment for a design agency", "Cleaning for a photography studio", "Tax return for a logo designer"]) expect(aiMode("DS", t), t).toBeNull();
    expect(aiMode("DS", "Website for a bakery with online checkout")).toBe("preview"); // selling online is still a developer's build
    expect(aiMode("LE", "Logo for a bookkeeping service")).toBeNull();
  });

  it("only the business goes from the title", () => {
    expect(withoutClient("One-page website for a bookkeeping service with services, pricing and contact")).toBe("One-page website with services, pricing and contact");
    expect(withoutClient("Bookkeeping for a logo designer")).toBe("Bookkeeping for a logo designer");
  });

  it("a cut's site is Pantara AI's even when the model marks it as a preview; a shop stays the Market's", () => {
    const row = (seq: number, title: string, workTitle: string, aiKind: string) => ({ seq, typeCode: "", gap: true, field: "FE", title, workTitle, aiKind, dependsOn: [] });
    const rows = normaliseCut([row(1, "Business website", "One-page website for a UK bookkeeping service", "website preview"), row(2, "Online shop", "Online shop with a cart and checkout", "website preview")], registry);
    expect(rows[0]!.ai).toMatchObject({ kind: "website" });
    expect(rows[1]!.ai).toMatchObject({ kind: "website preview" });
    expect(aiKindOf("Website for a sign company", "DS")).toBe("website");
    expect(FORMAT_RULES).toContain('aiKind "website", whatever the business\'s trade');
  });
});
