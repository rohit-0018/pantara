// SEO & GEO for a company whose plan does not include it and that has no checks of its own (2026-11-23): one sample check, so the screen
// can be seen and weighed before House. Pure, and made the way a real check is (jobs.ts): the page's facts through the checklist and the
// markets, the fixes proposed from what failed, the score from the checks. The site is under .example, so it is nobody's.
import { checklist, propose, type Facts } from "./analyse";
import { geoFindings } from "./geo";
import type { SeoBoard } from "./seo-queries";

export const SAMPLE_SITE = "https://cafe-lisboa.example";
const MARKETS = ["UK", "Portugal"];

/** The board with one sample check in place of none: the fields, colours and price stay the real board's. */
export function withSample(b: SeoBoard, now: Date): SeoBoard {
  const facts: Facts = { status: 200, title: "Café Lisboa, coffee and pastries in Alfama", description: null, h1: 1, schemaOrg: false, og: true, canonical: true, viewport: true, links: 24, robotsNoindex: false, bytes: 182_000, lang: "en", hreflang: [], reach: { ms: 640, https: true, cert: { left: 61, life: 90 } } };
  const findings = [...checklist(facts), ...geoFindings(facts, MARKETS)];
  const proposed = propose(findings);
  const checks = findings.filter((f) => !f.note);
  const score = Math.round((100 * checks.filter((f) => f.ok).length) / checks.length);
  const done = new Date(now.getTime() - 26 * 3_600_000);
  const scan: SeoBoard["scans"][number] = {
    id: "00000000-0000-4000-8000-00000000c0de", company_id: "", requested_by: "", engine_call_id: null, credits: 0, error: null,
    site: SAMPLE_SITE, state: "done", markets: MARKETS, created_at: new Date(done.getTime() - 50_000), done_at: done,
    findings: { facts, findings, score }, proposed_jobs: proposed, proposed, step: 4, weekly: false, started_at: new Date(done.getTime() - 50_000),
  };
  return { ...b, scans: [scan], behind: { sites: 1, score, failing: checks.filter((f) => !f.ok).length, checks: checks.length, proposed: proposed.length } };
}
