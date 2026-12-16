// @spec Checklist 30 — research you can trust: use official sources first and show them; say how sure it is; never contradict itself
// (not "most cafés take 12–18 months to break even" beside its own plan in profit in month 5).
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("@/app/_actions/studio", () => ({ setEconomicsAction: async () => ({ ok: true, says: "" }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }) }));
import { isOfficial, officialFirst } from "@/core/official";
import { startUpOf } from "@/core/engine/claude";
import { WEB_SEARCH_LINE } from "@/core/engine/converse";
import { systemFor, CONSISTENT_LINE, RESEARCH_LINE } from "@/modules/agent/loop";
import { startUp, sureOf, againstUsual, cutEconomics, economicsOf, type Economics } from "../startup";
import { StartMoney } from "../ui/StartMoney";

const paid = [{ currency: "GBP", jobs: "900000", fee: "100000", pay: "1000000", n: 1 }];
const fig = (value: string, by: "founder" | "source" | "assumed" = "assumed", source: string | null = null) => ({ value, by, source });
// £18,000 to start; 3,440 cups a month at £2.50 profit less £5,000 rent and costs is £3,600 a month: paid back in month 5
const fast: Economics = { currency: "GBP", item: "cup of coffee", usual: { low: 12, high: 18, source: "https://www.ons.gov.uk/businessindustryandtrade" }, figures: {
  price: fig("350"), unitCost: fig("100"), firstSales: fig("3440"), settledSales: fig("3440"), rampMonths: fig("1"),
  rent: fig("300000", "source", "https://www.gov.uk/business-rates"), otherMonthly: fig("200000"), deposit: fig("600000"), stock: fig("200000") } };
const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

describe("official sources first (Checklist 30)", () => {
  it("knows a government, regulator or official statistics page from any other", () => {
    for (const u of ["https://www.gov.uk/register-for-vat", "https://www.ons.gov.uk/x", "https://find-and-update.company-information.service.gov.uk/", "https://www.food.gov.uk/a",
      "https://www.fca.org.uk/firms", "https://www.sra.org.uk/", "https://ec.europa.eu/eurostat", "https://www.usa.gov/", "https://www.business.gov.au/", "https://www.nhs.uk/"])
      expect(isOfficial(u), u).toBe(true);
    for (const u of ["https://www.caterer.com/x", "https://gov.uk.example.com/", "https://notgov.uk/", "https://medium.com/gov.uk", "not a url", null])
      expect(isOfficial(u), String(u)).toBe(false);
  });

  it("puts the official pages first and keeps the order within each", () => {
    const s = (href: string) => ({ table: "web", id: href, label: href, href });
    expect(officialFirst([s("https://a.com"), s("https://www.gov.uk/b"), s("https://c.com"), s("https://www.ons.gov.uk/d")]).map((x) => x.href))
      .toEqual(["https://www.gov.uk/b", "https://www.ons.gov.uk/d", "https://a.com", "https://c.com"]);
  });

  it("tells the Studio to search official sources first and to say how sure it is", () => {
    expect(WEB_SEARCH_LINE).toMatch(/official sources first/);
    expect(WEB_SEARCH_LINE).toMatch(/how sure you are/);
    expect(RESEARCH_LINE).toMatch(/official sources first/);
  });
});

describe("how sure it is (Checklist 30)", () => {
  it("is firm when every figure that decides the payback is the founder's or a source's, fair at half, rough below", () => {
    const f = (by: "founder" | "source" | "assumed") => fig("1", by);
    expect(sureOf({ price: f("founder"), unitCost: f("founder"), settledSales: f("founder"), rent: f("source"), otherMonthly: f("founder") })?.level).toBe("firm");
    expect(sureOf({ price: f("founder"), unitCost: f("founder"), settledSales: f("source"), rent: f("assumed"), otherMonthly: f("assumed") })).toMatchObject({ level: "fair", said: expect.stringMatching(/3 of the 5 .* the rest are assumed/) });
    expect(sureOf({ price: f("assumed"), unitCost: f("assumed"), rent: f("source") })).toMatchObject({ level: "rough", said: expect.stringMatching(/only 1 .* is yours or from a source; the rest are missing or assumed/) });
    expect(sureOf({})).toBeNull();
  });
});

describe("never contradicts itself (Checklist 30)", () => {
  it("says the plan's payback against what is usual: sooner, within or later", () => {
    const usual = { low: 12, high: 18 };
    expect(againstUsual({ paybackMonth: 5, never: null }, usual)).toBe("sooner");
    expect(againstUsual({ paybackMonth: 14, never: null }, usual)).toBe("within");
    expect(againstUsual({ paybackMonth: 30, never: null }, usual)).toBe("later");
    expect(againstUsual({ paybackMonth: null, never: "never" }, usual)).toBe("later");
    expect(againstUsual({ paybackMonth: null, never: null }, usual)).toBeNull();
    expect(againstUsual({ paybackMonth: 5, never: null }, null)).toBeNull();
  });

  it("shows the client's example: a café that usually takes 12 to 18 months, its own plan in month 5, and says why rather than leaving both", () => {
    const s = startUp(paid, fast, "GBP");
    expect(s).toMatchObject({ total: "1800000", paybackMonth: 5, usual: { low: 12, high: 18 }, against: "sooner", sure: { level: "rough" } });
    const t = text(renderToStaticMarkup(<StartMoney s={s} planId="p" paysBack={null} canEdit={false} />));
    expect(t).toContain("Pays for itself in month 5");
    expect(t).toContain("A business like this usually pays for itself in 12 to 18 months after opening (official source).");
    expect(t).toContain("This plan pays for itself sooner, in month 5, because its sales or prices are above what is usual, or its costs below. Check those figures before you rely on it.");
    expect(t).toContain("How sure: Rough: only 1 of the 5 figures that decide when it pays for itself is yours or from a source; the rest are assumed");
    expect(t).toContain("£3,000 rent (official source)"); // the rent's own source, a GOV.UK page, shown and said as official
    expect(t).toContain("£2,000 other costs (assumed: change it if it is not right)");
    const within = startUp(paid, { ...fast, usual: { low: 4, high: 8, source: null } }, "GBP");
    expect(text(renderToStaticMarkup(<StartMoney s={within} planId="p" paysBack={null} canEdit={false} />))).toContain("usually pays for itself in 4 to 8 months after opening (assumed: no source gave it). This plan is within that.");
  });

  it("the cut gives the usual range with its source, kept on the plan; 0 and 0 is not known", () => {
    const cut = startUpOf({ item: "cup of coffee", figures: [{ key: "price", value: "3.50", source: "" }], usualPayback: { low: 12, high: 18, source: "https://www.ons.gov.uk/x" } })!;
    expect(cut.usual).toEqual({ low: 12, high: 18, source: "https://www.ons.gov.uk/x" });
    expect(cutEconomics(cut, "GBP")?.usual).toEqual({ low: 12, high: 18, source: "https://www.ons.gov.uk/x" });
    expect(startUpOf({ item: "", figures: [{ key: "price", value: "3.50", source: "" }], usualPayback: { low: 0, high: 0, source: "" } })!.usual).toBeUndefined();
    expect(startUpOf({ item: "x", figures: [], usualPayback: { low: 18, high: 12, source: "" } })).toBeUndefined(); // backwards: not a range
    expect(economicsOf({ currency: "GBP", figures: {}, usual: { low: 18, high: 12 } })).toBeNull();
  });

  it("tells the Studio never to quote what is usual as if the plan matched it", () => {
    expect(systemFor({ companyName: "Bean" } as Parameters<typeof systemFor>[0], [])).toContain(CONSISTENT_LINE);
    expect(CONSISTENT_LINE).toMatch(/never set both down as if they agreed/);
  });
});
