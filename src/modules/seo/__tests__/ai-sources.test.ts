// Sources and the AI-readiness audit (GEO spec §17, §19): taxonomy, concentration, citation gap; robots.txt per crawler; JSON-LD types.
import { describe, it, expect } from "vitest";
import { sourceKind, concentration, citationGap } from "../ai-sources";
import { allowedBy, crawlerAccess, jsonLdTypes } from "../audit-ai";

describe("sources (§17)", () => {
  it("knows owned, competitor and well-known families, and calls the rest unknown", () => {
    // @spec docs/GEO_AI_Visibility_Builder_Specification §17.1
    expect(sourceKind("shop.beanandco.com", ["beanandco.com"], ["grind.co.uk"])).toBe("owned");
    expect(sourceKind("www.grind.co.uk", ["beanandco.com"], ["grind.co.uk"])).toBe("competitor_owned");
    expect(sourceKind("en.wikipedia.org", [], [])).toBe("reference");
    expect(sourceKind("www.reddit.com", [], [])).toBe("community_ugc");
    expect(sourceKind("www.timeout.com", [], [])).toBe("news");
    expect(sourceKind("londoncoffeeblog.net", [], [])).toBe("unknown");
  });

  it("concentration is the top-5 share and HHI; the citation gap is the rival rate minus the business's rate, on sites cited twice (§17.4-5)", () => {
    expect(concentration(new Map())).toBeNull();
    const c = concentration(new Map([["a", 6], ["b", 2], ["c", 1], ["d", 1]]))!;
    expect(c.top5).toBe(1); expect(c.hhi).toBeCloseTo(0.36 + 0.04 + 0.01 + 0.01);
    const gap = citationGap([
      { id: "1", namesTarget: false, namesCompetitor: true, citedDomains: ["timeout.com"] },
      { id: "2", namesTarget: false, namesCompetitor: true, citedDomains: ["timeout.com", "reddit.com"] },
      { id: "3", namesTarget: true, namesCompetitor: false, citedDomains: ["reddit.com"] },
      { id: "4", namesTarget: true, namesCompetitor: false, citedDomains: ["once.com"] },
    ]);
    expect(gap.map((g) => [g.domain, g.gap])).toEqual([["timeout.com", 1], ["reddit.com", 0]]); // once.com cited once: left out
    expect(gap[0]).toMatchObject({ rival: { n: 2, of: 2 }, you: { n: 0, of: 2 } });
  });
});

describe("AI-readiness audit (§19)", () => {
  const robots = "User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /admin\nAllow: /admin/public\n\nUser-agent: PerplexityBot\nUser-agent: CCBot\nDisallow: /";
  it("reads robots.txt per crawler: its own group, else *, the longest rule winning; an unreadable file is not tested, never a fail", () => {
    expect(allowedBy(robots, "GPTBot")).toBe(false);
    expect(allowedBy(robots, "OAI-SearchBot")).toBe(true); // search crawler, falls to *
    expect(allowedBy(robots, "Googlebot", "/admin/x")).toBe(false);
    expect(allowedBy(robots, "Googlebot", "/admin/public/x")).toBe(true);
    expect(allowedBy(robots, "PerplexityBot")).toBe(false); expect(allowedBy(robots, "CCBot")).toBe(false); // two agents, one group
    const checks = crawlerAccess(robots);
    expect(checks.find((c) => c.agent === "GPTBot")).toMatchObject({ role: "training", status: "fail" });
    expect(checks.find((c) => c.agent === "OAI-SearchBot")).toMatchObject({ role: "ai_search", status: "pass" });
    expect(crawlerAccess(null).every((c) => c.status === "not_tested")).toBe(true);
    expect(crawlerAccess("").every((c) => c.status === "pass")).toBe(true); // no robots.txt: no rules
  });

  it("lists the JSON-LD types the page carries, through @graph, and counts a block that does not parse", () => {
    const html = `<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization"},{"@type":["LocalBusiness","CafeOrCoffeeShop"]}]}</script><script type='application/ld+json'>{broken</script>`;
    expect(jsonLdTypes(html)).toEqual({ types: ["CafeOrCoffeeShop", "LocalBusiness", "Organization"], broken: 1 });
  });
});
