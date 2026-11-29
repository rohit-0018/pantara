// "All the site's markets" in the SEO check (client call 2026-11-24, 30:41): each language the site declares is checked; none declared says so.
import { describe, it, expect } from "vitest";
import { geoFindings, MARKET_NAMES, ALL_MARKETS } from "../geo";
import { ScanInput } from "../schema";

describe("all the site's markets", () => {
  it("checks every language the site declares, says when it declares none, and offers every place to pick", () => {
    const f = geoFindings({ lang: "en-GB", hreflang: ["pt-BR", "es", "x-default"] } as never, [ALL_MARKETS]);
    expect(f.map((x) => x.key)).toEqual(["geo:English", "geo:Portuguese", "geo:Spanish"]);
    expect(f.every((x) => x.ok)).toBe(true);
    expect(geoFindings({ lang: null, hreflang: [] } as never, [ALL_MARKETS])[0]).toMatchObject({ key: "geo:all", note: true });
    expect(MARKET_NAMES).toContain("Portugal"); expect(MARKET_NAMES).toContain("Portuguese"); expect(MARKET_NAMES.length).toBeGreaterThan(50);
    expect(ScanInput.parse({ site: "https://a.com", markets: ["*"] }).markets).toEqual(["*"]);
    expect(() => ScanInput.parse({ site: "https://a.com", markets: ["x"] })).toThrow();
  });
});
