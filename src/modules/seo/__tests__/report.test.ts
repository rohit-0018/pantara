// The screen's reading of a scan (Kirill's review, 2026-11-22): presence per market, the score by area, the loading steps, the cards,
// and the guided check's rules. Pure: no database, no network.
import { describe, it, expect } from "vitest";
import { extract, checklist, propose, type Finding } from "../analyse";
import { geoFindings, marketOf } from "../geo";
import {
  presenceOf, presenceScore, areasOf, groupBricks, areaOf, sortFindings, progressOf, cardOf, tookWords, siteFrom, addMarket, placeMarket, picksLine, clock, hostOf,
  SITE_CHECKS, LOAD_STEPS, STEP_MS, SLOW_MS, MAX_MARKETS, COMMON_MARKETS, type ScanLike,
} from "../report";
import { MAP } from "../ui/market-map";

const GOOD = `<html lang="en"><head><title>Northwind Protocol Labs · rollup engineering</title><meta name="description" content="Rollup and bridge engineering for protocol teams that ship on a date, from Lisbon."><meta property="og:title" content="Northwind"><link rel="canonical" href="https://x.test/"><meta name="viewport" content="width=device-width"><script type="application/ld+json">{"@type":"Organization","name":"Northwind Protocol Labs"}</script></head><body><h1>Northwind</h1><a href="mailto:hi@x.test">Write to us</a></body></html>`;
const REACH = { ms: 300, https: true, cert: { left: 60, life: 90 } };
const NO_LANG = `<html><head><title>Northwind Protocol Labs · rollup engineering</title></head><body><h1>a</h1></body></html>`;

function scanOf(html: string, markets: string[], over: Partial<ScanLike> = {}): ScanLike {
  const facts = { ...extract(200, html), reach: REACH };
  const findings = [...checklist(facts), ...geoFindings(facts, markets)];
  const checks = findings.filter((f) => !f.note);
  return { id: "s1", site: "https://www.northwind.test/", state: "done", markets, error: null, findings: { findings, score: Math.round(100 * checks.filter((f) => f.ok).length / checks.length) }, proposed: propose(findings),
    created_at: "2026-11-20T10:00:00Z", done_at: "2026-11-20T10:00:40Z", ...over };
}

describe("market presence", () => {
  it("scores each named market as half the site checks and half its language; one market however it is spelt; an unplaced one is said, not scored", () => {
    const s = scanOf(GOOD, ["UK", "Brazil", "Narnia", "brasil"]);
    const p = presenceOf(s);
    expect(p.map((x) => [x.name, x.state, x.score])).toEqual([["UK", "there", 100], ["Brazil", "missing", 50], ["Narnia", "unplaced", null]]);
    expect(p[0]!.langName).toBe("English");
    expect(p[1]!.langName).toBe("Portuguese");
    // the three bricks of Brazil's distribution template point back at its finding, and only Brazil's
    const brazil = s.proposed.filter((x) => (x.from ?? []).includes("geo:Brazil")).map((x) => x.seq);
    expect(brazil).toHaveLength(3);
    expect(p[1]!.fixes).toEqual(brazil);
    expect(p[0]!.fixes).toEqual([]);
    expect(p[2]!.says).toMatch(/not a country or language Pantara can place/);
  });
  it("a site that does not say its language cannot be judged for a market; a scan from before market checks, or not done, says not checked", () => {
    expect(presenceOf(scanOf(NO_LANG, ["Germany"]))[0]).toMatchObject({ state: "unjudged", score: null });
    const old: ScanLike = { ...scanOf(GOOD, []), markets: ["UK"] }; // markets asked for, never read (the seeded scan)
    expect(presenceOf(old)[0]).toMatchObject({ name: "UK", state: "unchecked", score: null, says: null });
    expect(presenceOf({ markets: ["UK", "Narnia"], findings: null, proposed: [] }).map((x) => x.state)).toEqual(["unchecked", "unchecked"]);
  });
  it("the score's two halves", () => {
    expect(presenceScore(true, 0.6)).toBe(80);
    expect(presenceScore(false, 0.6)).toBe(30);
    expect(presenceScore(true, null)).toBe(100);
    expect(presenceScore(false, null)).toBe(0);
  });
});

describe("score by area", () => {
  it("groups each check in its area, keeps a check it does not know in Other, and counts no note", () => {
    const fs: Finding[] = [
      { key: "title", ok: true, says: "", fix: null, field: "DS" }, { key: "sitemap", ok: false, says: "", fix: null, field: null },
      { key: "schema", ok: false, says: "", fix: "x", field: "FE" }, { key: "viewport", ok: true, says: "", fix: null, field: "FE" },
      { key: "geo:Brazil", ok: false, says: "", fix: "y", field: "DS", market: "Brazil", lang: "pt" }, { key: "geo:?:Narnia", ok: true, note: true, says: "", fix: null, field: null },
      { key: "brand-new-check", ok: true, says: "", fix: null, field: null },
    ];
    expect(areasOf(fs).map((a) => [a.id, a.passed, a.total])).toEqual([["search", 1, 2], ["ai", 0, 1], ["phone", 1, 1], ["markets", 0, 1], ["other", 1, 1]]);
    expect(areaOf({ key: "geo:UK" })).toBe("markets");
    const sorted = sortFindings(fs);
    expect([sorted.fix.length, sorted.pass.length, sorted.notes.length]).toEqual([3, 3, 1]);
  });
  it("an area with nothing checked is not drawn", () => {
    expect(areasOf(checklist(extract(200, GOOD))).map((a) => a.id)).toEqual(["search", "ai", "phone", "business"]);
  });
});

describe("a check in flight", () => {
  it("queued waits at the first step; running follows the clock but never claims the end; done is whole", () => {
    expect(progressOf("queued", 5000)).toMatchObject({ step: 0, waiting: true, slow: false, done: false });
    expect(progressOf("queued", SLOW_MS + 1).slow).toBe(true);
    expect(progressOf("running", 0)).toMatchObject({ step: 0, pct: 10, waiting: false });
    expect(progressOf("running", STEP_MS + 1).step).toBe(1);
    const late = progressOf("running", 10 * 60_000);
    expect(late.step).toBe(LOAD_STEPS.length - 1);
    expect(late.pct).toBeLessThan(100);
    expect(progressOf("running", 30_000).pct).toBeGreaterThan(progressOf("running", 10_000).pct);
    expect(progressOf("done", 0)).toMatchObject({ step: LOAD_STEPS.length, pct: 100, done: true });
    expect(clock(62_400)).toBe("1:02");
  });
});

describe("the card", () => {
  it("counts fixes, what fails of what was checked (no notes), and how long it took", () => {
    const s = scanOf(NO_LANG, ["Narnia"]);
    const c = cardOf(s);
    expect(c.host).toBe("northwind.test");
    expect(c.checks).toBe(SITE_CHECKS); // the Narnia note is no check
    expect(c.failing).toBe(s.findings!.findings.filter((f) => !f.ok && !f.note).length);
    expect(c.fixes).toBe(s.proposed.length);
    expect(c.tookMs).toBe(40_000);
    expect(tookWords(c.tookMs)).toBe("under a minute");
    expect(cardOf({ ...s, state: "weird", findings: null, done_at: null })).toMatchObject({ state: "queued", score: null, tookMs: null, checks: 0 });
  });
  it("says a duration in a few words, and a host plainly", () => {
    expect(tookWords(3 * 60_000)).toBe("3 min");
    expect(tookWords(65 * 60_000)).toBe("1 h 5 min");
    expect(tookWords(120 * 60_000)).toBe("2 h");
    expect(tookWords(null)).toBeNull();
    expect(hostOf("not a url")).toBe("not a url");
  });
});

describe("the guided check", () => {
  it("SITE_CHECKS is the checklist's own length", () => {
    expect(checklist({ ...extract(200, GOOD), reach: REACH })).toHaveLength(SITE_CHECKS);
  });
  it("a bare host gets https; anything but http(s), or no domain, is refused in words", () => {
    expect(siteFrom(" devco.example ")).toEqual({ ok: true, url: "https://devco.example" });
    expect(siteFrom("http://localhost:3100/welcome")).toEqual({ ok: true, url: "http://localhost:3100/welcome" }); // the guard, not the form, refuses a private address
    expect(siteFrom("")).toMatchObject({ ok: false });
    expect(siteFrom("ftp://x.com")).toMatchObject({ ok: false, why: "Only http and https addresses can be checked." });
    expect(siteFrom("homepage")).toMatchObject({ ok: false });
  });
  it("adds a market once however it is spelt, under the name the scan reads it by, never past five", () => {
    let list: string[] = [];
    for (const m of ["Britain", "Brazil"]) list = addMarket(list, m).list;
    expect(list).toEqual(["UK", "Brazil"]);
    expect(addMarket(list, "brasil")).toEqual({ list, why: "Brazil is already in." });
    expect(addMarket(list, "Narnia").list).toEqual(["UK", "Brazil", "Narnia"]); // kept, and the scan says it could not place it
    const full = ["UK", "US", "Germany", "France", "Spain"];
    expect(addMarket(full, "Japan")).toEqual({ list: full, why: `Up to ${MAX_MARKETS} markets a check.` });
    expect(placeMarket("Portuguese")).toEqual({ name: "Portuguese", lang: "pt", langName: "Portuguese" });
  });
  it("the bricks group by what they serve: the site's own fixes first, then each market's template", () => {
    const POOR_EN = `<html lang="en"><head><title>Home</title></head><body></body></html>`;
    const s = scanOf(POOR_EN, ["UK", "Brazil", "Japan", "Narnia"]);
    const g = groupBricks(s.proposed);
    expect(g.map((x) => [x.label, x.bricks.length])).toEqual([["The site", s.proposed.length - 6], ["Brazil", 3], ["Japan", 3]]);
    expect(g.flatMap((x) => x.bricks).map((p) => p.seq)).toEqual(s.proposed.map((p) => p.seq)); // nothing lost, the scan's order kept
  });
  it("the picks say how many, the total and whether they become a project", () => {
    expect(picksLine(0, "", "x.test")).toBe("Tick at least one brick.");
    expect(picksLine(1, "250", "x.test")).toBe("1 brick · £250.00 in all · posted on its own");
    expect(picksLine(3, "500.5", "x.test")).toBe("3 bricks · £1,501.50 in all · one project, Visibility of x.test");
    expect(picksLine(2, "abc", "x.test")).toBe("2 bricks · one project, Visibility of x.test");
  });
});

describe("the market map", () => {
  it("every tile is a market geo.ts places by that very name, one tile to a cell, and the offered chips all place", () => {
    for (const name of Object.keys(MAP)) expect(marketOf(name)?.name).toBe(name);
    const cells = Object.values(MAP).map((m) => m.at.join(","));
    expect(new Set(cells).size).toBe(cells.length);
    for (const m of COMMON_MARKETS) expect(MAP[m], m).toBeDefined();
  });
});

// the bar moves with the scan's own step (client call 2026-11-24, 32:30: "4% … then completed, never A to B to C to D")
import { progressOf as prog, LOAD_STEPS as STEPS } from "../report";
describe("progress by the row's step", () => {
  it("each step owns its quarter of the bar and names its own words; queued is 4%, done is 100%", () => {
    expect(prog("queued", 1000, 0)).toMatchObject({ pct: 4, waiting: true });
    const seen = [1, 2, 3, 4].map((at) => prog("running", 5000, at));
    expect(seen.map((p) => p.step)).toEqual([0, 1, 2, 3]);
    expect(seen.map((p) => STEPS[p.step])).toEqual([...STEPS]);
    for (let i = 1; i < seen.length; i++) expect(seen[i]!.pct).toBeGreaterThan(seen[i - 1]!.pct);
    expect(Math.max(...seen.map((p) => p.pct))).toBeLessThan(100);
    expect(prog("done", 5000, 4)).toMatchObject({ pct: 100, done: true });
  });
});
