// A plan without SEO & GEO and no checks of its own sees one sample check (2026-11-23), made the way a real one is. Pure: no database.
import { describe, it, expect } from "vitest";
import { withSample, SAMPLE_SITE } from "../sample";
import type { SeoBoard } from "../seo-queries";

const empty: SeoBoard = { scans: [], hues: {}, weekly: [], price: 5, behind: { sites: 0, score: null, failing: null, checks: null, proposed: null } };

describe("the sample check", () => {
  it("is one finished check of a .example site in two markets, scored from its checks, with fixes proposed and the board's own price kept", () => {
    const b = withSample(empty, new Date("2026-11-23T12:00:00Z"));
    expect(b.scans).toHaveLength(1);
    const s = b.scans[0]!;
    expect(s).toMatchObject({ site: SAMPLE_SITE, state: "done", markets: ["UK", "Portugal"] });
    expect(new URL(SAMPLE_SITE).hostname.endsWith(".example")).toBe(true); // nobody's site
    const checks = s.findings!.findings.filter((f) => !f.note);
    expect(s.findings!.score).toBe(Math.round((100 * checks.filter((f) => f.ok).length) / checks.length));
    expect(s.findings!.score).toBeGreaterThan(0); expect(s.findings!.score).toBeLessThan(100); // some pass, some need a fix
    expect(s.proposed.length).toBeGreaterThan(0);
    expect(b.behind).toMatchObject({ sites: 1, score: s.findings!.score, proposed: s.proposed.length });
    expect(b.price).toBe(5);
  });
});
