// What the checks grid draws for each state of a scan: a failed one in plain words with nothing in place of a score, a finished one
// with its report open (presence per market, the fixes as bricks, the Sample marks), and one in flight as the live card.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {}, push() {} }) }));
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("@/app/_actions/seo", () => ({ scanAction: async () => null, postProposedAction: async () => null }));

import { extract, checklist, propose } from "../analyse";
import { geoFindings } from "../geo";
import { cardOf, reportOf, tookWords, type CardView, type ScanLike } from "../report";
import { Checks } from "../ui/Checks";
import { NewCheck } from "../ui/NewCheck";
import { SeoDesk } from "../ui/SeoDesk";
import { DEFAULT_FMT } from "@/core/when";

const HTML = `<html lang="en"><head><title>Northwind Protocol Labs · rollup engineering</title></head><body><h1>a</h1></body></html>`;
const facts = extract(200, HTML);
const findings = [...checklist(facts), ...geoFindings(facts, ["UK", "Brazil"])];
const done: ScanLike = { id: "d1", site: "https://northwind.test", state: "done", markets: ["UK", "Brazil"], error: null, findings: { findings, score: 55 }, proposed: propose(findings), created_at: "2026-11-20T10:00:00Z", done_at: "2026-11-20T10:00:30Z" };
const failed: ScanLike = { id: "f1", site: "http://localhost:3100/welcome", state: "failed", markets: [], error: "That address is not a public website, so it was not scanned.", findings: null, proposed: [], created_at: "2026-11-19T10:00:00Z", done_at: "2026-11-19T10:00:01Z" };
const queued: ScanLike = { id: "q1", site: "https://next.test", state: "queued", markets: ["Germany"], error: null, findings: null, proposed: [], created_at: "2026-11-21T10:00:00Z", done_at: null };
const view = (s: ScanLike): CardView => { const c = cardOf(s); return { ...c, when: "20 Nov 2026, 10:00", took: tookWords(c.tookMs), createdIso: new Date(s.created_at).toISOString() }; };
const hues = { DS: { name: "Design", hue: { solid: "#ff9159", room: "#fff0e8", deep: "#8a3a10" } }, FE: { name: "Front End", hue: { solid: "#8b47e0", room: "#eee5fc", deep: "#542a8a" } }, RS: { name: "Research", hue: { solid: "#cc2ba8", room: "#fbe3f6", deep: "#7a1663" } } };
const draw = (scans: ScanLike[], gate: { ok: true } | { ok: false; why: string } = { ok: true }) => renderToStaticMarkup(
  <Checks cards={scans.map(view)} reports={Object.fromEntries(scans.filter((s) => s.state === "done").map((s) => [s.id, reportOf(s, "20 Nov 2026, 10:00")]))} hues={hues} gate={gate} canCheck included />,
);
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ");

describe("the checks grid", () => {
  // @spec Checklist 55 · a site Pantara could not read says "couldn't read", never a finding
  it("a site that could not be read says so in plain words, with the code-free sentence and no score", () => {
    const t = text(draw([failed]));
    expect(t).toContain("Couldn't read");
    expect(t).toContain("Pantara couldn't read this site. That address is not a public website, so it was not scanned.");
    expect(t).toContain("This is not a finding about your site");
    expect(t).not.toContain("Nothing was guessed");
    expect(t).not.toMatch(/score \d+\/100|Score \d+ of 100/);
    expect(t).toContain("Check again");
  });
  it("the newest finished scan opens its report: presence per market, Business Insights first and the fixes as bricks under it, no tile map", () => {
    const html = draw([done, failed]);
    const t = text(html);
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('id="report-d1"');
    expect(t).toContain("Market presence");
    expect(t).toMatch(/UK EN There in English/i);
    expect(t).toMatch(/Brazil PT Nothing in Portuguese/i);
    expect(t).toContain("Score by area");
    expect(t).toContain("Fixes as bricks");
    expect(html).toContain('name="seqs"');
    expect(t).toContain("Add as bricks");
    expect(t).toContain(`${done.proposed.length} bricks`); // all ticked to start: more than one becomes a project
    expect(t).toContain("one project, Visibility of northwind.test");
    expect(html).toContain('href="/studio/insights"'); // Business Insights leads (Kirill, 24 Nov call, 27:38)
    expect(t).toContain("Open Business Insights");
    expect(t).not.toContain("Where it shows"); // the row of samples went with the tile map (2026-11-28)
    expect(html.replace(/rounded-\[7px\] font-mono/g, "")).not.toContain("font-mono"); // the field mark is an icon (ui/proto)
  });
  it("a viewer who may not act reads no posting form (the reason is said once elsewhere)", () => {
    const html = draw([done], { ok: false, why: "" });
    expect(html).not.toContain('name="seqs"');
  });
  it("a scan in flight is the live card: a progress bar, the four steps and a live region", () => {
    const html = draw([queued, done]);
    expect(html).toContain('role="progressbar"');
    expect(html).toContain("Checking next.test");
    for (const step of ["Reading your pages", "Checking what engines see", "Checking what AI assistants can read", "Scoring each market"]) expect(html).toContain(step);
    expect(html).toContain('aria-live="polite"');
  });
  it("with no scan the empty state says what a check does", () => {
    expect(text(draw([]))).toContain("No checks yet");
  });
});

describe("the guided check's gates", () => {
  const check = (over: Partial<Parameters<typeof NewCheck>[0]> = {}) => text(renderToStaticMarkup(<NewCheck included planName="House" gate={{ ok: true }} busy={null} recent={["https://devco.example"]} hadScans {...over} />));
  it("opens at the site, with the sites checked before one press away", () => {
    const t = check();
    expect(t).toContain("Which site should engines find?");
    expect(t).toContain("Step 1 of 4");
    expect(t).toContain("Checked before devco.example");
  });
  it("a plan without SEO & GEO reads the way to House instead of a form that would be refused", () => {
    const html = renderToStaticMarkup(<NewCheck included={false} planName="Free" gate={{ ok: true }} busy={null} recent={[]} hadScans />);
    expect(text(html)).toContain("SEO & GEO is part of House. Free does not include checks; your earlier checks stay below.");
    expect(html).toContain('href="/premium#plan-house"');
    expect(html).not.toContain("Your site");
  });
  it("a viewer who may not act reads the reason where the steps would be", () => {
    const t = check({ gate: { ok: false, why: "Only a member who acts for the company can start a check." } });
    expect(t).toContain("Only a member who acts for the company can start a check.");
    expect(t).not.toContain("Which site should engines find?");
  });
});

describe("a plan without SEO & GEO (2026-11-23)", () => {
  const empty = { scans: [], hues, weekly: [], price: 5, behind: { sites: 0, score: null, failing: null, checks: null, proposed: null } };
  it("sees one sample check, said so, its report open with the fixes closed by a plain reason, and nothing counted as its own", () => {
    const html = renderToStaticMarkup(<SeoDesk b={empty} plan={{ name: "Free", included: false }} fmt={DEFAULT_FMT} gate={() => ({ ok: true })} />);
    expect(html).toContain("A sample check");
    expect(html).toContain("cafe-lisboa.example");
    expect(html).toContain("This is a sample check, so its fixes cannot be added.");
    expect(html).toContain("SEO &amp; GEO is part of House.");
  });
  it("with House, an empty desk stays empty: the sample is only for a plan without it", () => {
    const html = renderToStaticMarkup(<SeoDesk b={empty} plan={{ name: "House", included: true }} fmt={DEFAULT_FMT} gate={() => ({ ok: true })} />);
    expect(html).not.toContain("cafe-lisboa.example");
    expect(html).toContain("No checks yet");
  });
});
