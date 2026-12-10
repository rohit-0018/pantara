// @spec QA 2026-12-10 #12 · unquoted attributes are read; a bot-protection page is not scored as the site
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { extract, checklist, isChallenge, scanFailure, BLOCKED } from "../analyse";

const fixture = (name: string) => readFileSync(path.join(process.cwd(), "tests/fixtures/seo", name), "utf8");

describe("reading a site's page", () => {
  it("reads unquoted lang, meta name and content (example.com)", () => {
    const f = extract(200, fixture("example.html"));
    expect(f).toMatchObject({ lang: "en", viewport: true, title: "Example Domain" });
    const bad = checklist(f).filter((x) => !x.ok).map((x) => x.key);
    expect(bad).not.toContain("lang");
    expect(bad).not.toContain("viewport");
    expect(extract(200, `<html><head><link rel=alternate hreflang=fr-FR href=/fr><link rel="alternate" hreflang='de' href="/de"><meta content="A shop." name="description"></head></html>`)).toMatchObject({ hreflang: ["fr-fr", "de"], description: "A shop." });
  });

  it("knows a challenge page from the site, and says the check was blocked with no score", () => {
    expect(isChallenge(200, fixture("incapsula.html"))).toBe(true); // www.bettys.co.uk
    expect(isChallenge(403, fixture("cloudflare.html"))).toBe(true); // monmouthcoffee.co.uk
    expect(isChallenge(403, `<html><body>Blocked by DataDome <script src="https://ct.captcha-delivery.com/c.js"></script></body></html>`)).toBe(true);
    expect(isChallenge(200, fixture("example.html"))).toBe(false);
    // a real page carrying Cloudflare's script is still the site
    expect(isChallenge(200, `<html lang="en"><head><title>Shop</title></head><body><h1>Shop</h1><script src="/cdn-cgi/challenge-platform/scripts/jsd/main.js"></script></body></html>`)).toBe(false);
    // a small real page that only mentions a marker is still the site (review of QA 2026-12-10)
    expect(isChallenge(200, `<html lang="en"><head><title>Candle shop</title></head><body><h1>Candles</h1><p>Our checkout shows a px-captcha or cf-chl check sometimes.</p></body></html>`)).toBe(false);
    expect(scanFailure(new Error(BLOCKED))).toMatch(/^The site blocked our check: .*nothing was scored/);
  });
});
