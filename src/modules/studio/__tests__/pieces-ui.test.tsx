// The Studio's made pieces, Analytics and Insights after Kirill's call of 2026-11-26 (studiopieces lane): Insights read the backend's own
// readings as sections that open and close; Analytics as sections with bolder titles and less text; the change box is the Studio's box with
// a paperclip whose files say they do not go yet; the logo's colours are large chips with any colour behind a "+"; no word of "free"; every
// download is an anchor with `download`; and every piece Pantara AI made is one page of small cards.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }), usePathname: () => "/studio", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/app/_actions/studio-ai", () => ({ quoteAiWorkAction: async () => null, runAiWorkAction: async () => null, runCeilingAction: async () => null, editAiWorkAction: async () => null, sizeAiChangeAction: async () => null, changeAiWorkAction: async () => null }));

import { insightSections, INSIGHT_TITLES, type Interest, type PlanReading } from "../ui/insights/shape";
import { InsightsView, InsightsLocked } from "../ui/insights/InsightsView";
import { AnalyticsGrid, sectionsOf } from "../ui/analytics/AnalyticsGrid";
import { analyticsCards } from "../ui/analytics/specs";
import { sampleAnalytics } from "../analytics-sample";
import { PickHead, ProjectHead } from "../ui/analytics/Head";
import { Picker } from "../ui/analytics/Picker";
import { AiChange, FILES_NOTE } from "../ui/AiChange";
import { AiDrawing, GROUND, shownSize } from "../ui/AiDrawing";
import { ColourPick, PRESETS } from "../ui/ColourPick";
import { AiWork, type AiWorkView } from "../ui/AiWork";
import { madeCard, kindsOf } from "../ui/made/shape";
import { MadeShelf } from "../ui/made/MadeShelf";
import { startsNavigation } from "@/ui/RouteProgress";
import { DEFAULT_FMT } from "@/core/when";

const DASH = /[–—]|--/;
const text = (html: string) => html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ");

const interest = (o: Partial<Interest> = {}): Interest => ({ posted: 3, views: 41, viewers: 9, viewsWeek: 6, saved: 2, questions: 1, offers: 4, ...o });
const reading = (planId: string, o: Partial<NonNullable<PlanReading["readings"]>> = {}, insights: PlanReading["insights"] = []): PlanReading => ({ planId, insights, readings: {
  prices: [{ seq: 1, title: "Brand identity", fieldId: "DS", currency: "GBP", plan: "60000", suggested: "50000", n: 7, pct: 20 }, { seq: 2, title: "Lease", fieldId: "RE", currency: "GBP", plan: null, suggested: null, n: 1, pct: null }],
  network: [{ seq: 1, title: "Brand identity", fieldName: "Design", companyId: "c-1", name: "Kiln Studio", handle: "kiln", n: 3, worked: true, invite: "/jobs/new?invite=c-1&field=DS" }],
  cost: [{ currency: "GBP", jobs: "60000", fee: "3000", pay: "63000", n: 1 }], unpriced: 1, ...o } });

describe("Insights: a project's readings as sections that open and close (call 2026-11-26, 15:54 to 16:30)", () => {
  // @spec Kirill 2026-11-26 · Insights for a project, from stored rows only
  it("reads only what the backend gives: interest, who you know, posting, prices, Pantara AI time and what is open around it", () => {
    const plans = [
      reading("p1", {}, [{ kind: "time", label: "Brand identity: about 3 minutes with Pantara AI", detail: "Against about 2 weeks on the Market (estimate).", href: null }, { kind: "market", label: "Shopfront signage", detail: "Open on the Market in Design, £400.00.", href: "/jobs/J-1" }]),
      reading("p2", { network: [], cost: [{ currency: "GBP", jobs: "40000", fee: "2000", pay: "42000", n: 2 }], unpriced: 0, prices: [] }, [{ kind: "market", label: "Shopfront signage", detail: "Open on the Market in Design, £400.00.", href: "/jobs/J-1" }, { kind: "wire", label: "We are hiring designers", detail: "Kiln on the Wire.", href: "/wire/w1" }]),
    ];
    const s = insightSections({ code: "P-1", interest: interest(), plans, found: { all: [], money: [] } });
    expect(s.map((x) => x.title)).toEqual(INSIGHT_TITLES);
    const by = Object.fromEntries(s.map((x) => [x.key, x]));
    expect(by.interest).toMatchObject({ figure: "41", unit: "views" });
    expect(by.interest!.rows.map((r) => [r.label, r.value])).toEqual([["Companies that looked", "9"], ["Views this week", "6"], ["Saved", "2"], ["Questions", "1"], ["Offers", "4"]]);
    expect(by.people).toMatchObject({ figure: "1", unit: "company" });
    expect(by.people!.rows[0]).toMatchObject({ label: "Kiln Studio", tag: "Worked with you", href: "/jobs/new?invite=c-1&field=DS" });
    // both plans' posting summed in one currency, with the unpriced job said as a row
    expect(by.posting).toMatchObject({ figure: "£1k", unit: "for the work + £50 fee" }); // the work as the project's card says it, the fee beside it (user 2026-11-29)
    expect(by.posting!.rows.map((r) => r.label)).toEqual(["3 jobs", "1 job not priced yet"]);
    expect(by.prices).toMatchObject({ figure: "1", unit: "of 2 compared" });
    expect(by.prices!.rows[0]).toMatchObject({ label: "Brand identity", tag: "+20%" });
    expect(by.time!.rows).toHaveLength(1);
    expect(by.around!.rows.map((r) => r.tag)).toEqual(["Market", "Wire"]); // the same Market job read beside two plans is one row
    for (const x of s) for (const w of [x.title, x.figure, x.unit, x.empty, ...x.rows.flatMap((r) => [r.label, r.sub ?? "", r.value ?? "", r.tag ?? ""])]) expect(w, w).not.toMatch(DASH);
  });

  it("a project with nothing posted and no plan says so in each section, and makes nothing up", () => {
    const s = insightSections({ code: "P-1", interest: interest({ posted: 0, views: 0 }), plans: [] });
    expect(s.map((x) => x.figure)).toEqual(["0", "0", "0", "0", "0", "0"]);
    expect(s.every((x) => x.rows.length === 0 && x.empty.length > 0)).toBe(true);
  });

  it("draws every section with rows as an open box and the empty ones as one line each at the foot; without House the names only, no figure", () => {
    const html = renderToStaticMarkup(<InsightsView sections={insightSections({ code: "P-1", interest: interest(), plans: [reading("p1")] })} />);
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(4); // interest, who you know, posting, prices
    expect(html.match(/aria-expanded="false"/g)).toBeNull();
    expect(html).toContain("Nothing to read yet");
    expect(text(html)).toContain("Nothing here Pantara AI can make faster."); // time and around, said once each
    expect(html).toContain("Who you know");
    expect(html).toContain('href="/jobs/new?invite=c-1&amp;field=DS"');
    expect(html).not.toMatch(/rounded-full[^"]*\bsize-(1|1\.5|2|2\.5)\b/); // no signal dots
    const locked = renderToStaticMarkup(<InsightsLocked titles={INSIGHT_TITLES} />);
    for (const t of INSIGHT_TITLES) expect(locked).toContain(t);
    expect(locked).toContain('href="/premium#plan-house"');
    expect(text(locked)).not.toMatch(/\d/);
  });

  it("the picker and the head open Insights, and each House page has the door to the other for the same project", () => {
    const projects = [{ id: "p-a", code: "P-A", title: "Cafe", hue: "#2f6fed", total: 2, done: 1, blocked: 0, links: ["done", "open"], cost: [] }];
    const pick = renderToStaticMarkup(<Picker projects={projects as never} missing={false} base="/studio/insights" what="Insights" />);
    expect(pick).toContain('href="/studio/insights?project=p-a"');
    expect(pick).not.toContain("P-A"); // no project code on a member's card
    expect(pick).not.toContain("font-mono");
    expect(renderToStaticMarkup(<PickHead place="insights" line="Pick a project to read." />)).toContain('href="/studio/analytics"');
    const head = renderToStaticMarkup(<ProjectHead place="insights" p={{ id: "p-a", code: "P-A", title: "Cafe" }} facts={["2 jobs posted"]} hue="#2f6fed" projects={projects} />);
    expect(head).toMatch(/<h1[^>]*>Cafe<\/h1>/);
    expect(head).toContain('href="/studio/analytics?project=p-a"');
    expect(renderToStaticMarkup(<ProjectHead p={{ id: "p-a", code: "P-A", title: "Cafe" }} facts={[]} hue="#2f6fed" projects={projects} />)).toContain('href="/studio/insights?project=p-a"');
  });
});

describe("Business Analytics: bolder titles, less text, sections that open and close (call 2026-11-26, 11:09 to 11:12)", () => {
  const cards = analyticsCards(sampleAnalytics(), DEFAULT_FMT);
  it("puts the eight cards in three sections, each head a button with its figures said short", () => {
    expect(sectionsOf(cards).map((s) => [s.title, s.cards.map((c) => c.key)])).toEqual([
      ["Money and time", ["spend", "progress", "timeline"]], ["People and prices", ["who", "price"]], ["The plan", ["split", "legal", "capital"]]]);
    const html = renderToStaticMarkup(<AnalyticsGrid cards={cards} projectId="p-1" />);
    expect(html.match(/aria-expanded="true"/g)).toHaveLength(3);
    expect(html).toContain("font-display font-[800] text-[18px]"); // the card's title in the display face
    expect(html).not.toMatch(/line-clamp-2/); // one line under a figure
  });
  it("says each sheet's lead in a few words", () => {
    for (const c of cards) expect(c.detail.lead.length, c.key).toBeLessThan(70);
  });
});

describe("the made piece's page (call 2026-11-26, 18:06 to 19:18)", () => {
  const work = (o: Partial<AiWorkView> = {}): AiWorkView => ({ id: "w-1", planId: "p-1", seq: 1, kind: "text", title: "Opening plan", body: "Lead.\n\n## First part\nOne.\n\n## A much longer section heading that wraps onto two lines\nTwo.", svg: null, html: null, meta: null,
    state: "done", credits: 0, error: null, version: 2, ask: null, file: "docx", picture: null, ...o });
  const versions = [{ id: "w-0", version: 1, state: "done", credits: 0, note: null, ask: null, href: "/studio/p-1/ai/w-0", at: "2026-11-26T10:00:00Z" }, { id: "w-1", version: 2, state: "done", credits: 3, note: null, ask: "shorter", href: "/studio/p-1/ai/w-1", at: "2026-11-26T11:00:00Z" }];
  const page = (o?: Partial<AiWorkView>, prices = { small: 0, big: 0, remake: 0 }) => renderToStaticMarkup(<AiWork work={work(o)} objective="Open a cafe" prices={prices} can={{ ok: true }} versions={versions} />);

  it("says no price it does not charge: no 'free' anywhere on the page", () => {
    // @spec Kirill 2026-11-26 · Pantara AI work says no price it does not charge
    expect(text(page())).not.toMatch(/\bfree\b/i);
    expect(text(page({ kind: "visual", svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><rect id="bg" width="200" height="100" fill="#fafafa"/><text id="name" x="10" y="50" fill="#222222">Kiln</text></svg>', meta: { name: "Kiln", working: true, tagline: null, palette: [{ name: "Ink", hex: "#222222" }, { name: "Paper", hex: "#fafafa" }] }, body: null, file: null }))).not.toMatch(/\bfree\b/i);
    expect(text(page())).toContain("3 credits"); // a charged version says what it cost
  });

  it("puts its changes in the side panel on the right: the versions as a thread with each ask, the box at its foot (user 2026-11-29)", () => {
    const html = page(undefined, { small: 2, big: 10, remake: 25 });
    expect(html).toMatch(/<aside[^>]*aria-label="Changes"/);
    const panel = html.slice(html.indexOf('aria-label="Changes"'));
    expect(panel).toContain('aria-label="Versions"'); expect(panel).toContain(">shorter</p>"); expect(panel.replace(/<!-- -->/g, "")).toMatch(/aria-current="page"[^>]*>[\s\S]*?Version 2/);
    expect(panel).toContain("Drag to widen the Changes");
    expect(panel).toContain("Tweak 2 · change 10 · remake 25 credits");
    expect(html.indexOf('aria-label="Changes"')).toBeGreaterThan(html.indexOf("The piece")); // the piece first, the panel beside (under it on a phone)
    expect(page({ state: "running" }).replace(/<!-- -->/g, "")).toContain("This version is still being made. A change builds on version 1.");
  });

  it("a change that failed offers to try it again and the last good version; the panel's box builds on that version (prod 2026-11-29)", () => {
    const html = page({ state: "failed", ask: "shorter", error: "Pantara AI could not finish this piece." }).replace(/<!-- -->/g, "");
    expect(html).toContain("Try this change again"); expect(html).toContain('href="/studio/p-1/ai/w-0"'); expect(html).toContain("Open version 1");
    expect(html).toContain("This version did not finish. A change builds on version 1.");
    expect(html).not.toContain("there is nothing to change yet");
    expect(html).toContain("What should change?"); // the box is there, on version 1
  });

  it("every download is an anchor with `download`, so the loading bar never starts (18:11)", () => {
    const html = page();
    const anchors = [...html.matchAll(/<a [^>]*href="[^"]*\/download[^"]*"[^>]*>/g)].map((m) => m[0]);
    expect(anchors.length).toBeGreaterThan(0);
    for (const a of anchors) expect(a, a).toMatch(/\sdownload(=""|\s|>)/);
    const fake = { target: "", hasAttribute: (n: string) => n === "download", getAttribute: () => "/studio/p-1/ai/w-1/download" } as unknown as HTMLAnchorElement;
    expect(startsNavigation(fake, { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false }, "/studio/p-1/ai/w-1")).toBe(false);
  });

  it("a long guide heading wraps inside its tab rather than spilling out of a fixed height (18:06)", () => {
    const html = page();
    const tab = /<button[^>]*role="tab"[^>]*>A much longer section heading/.exec(html)?.[0] ?? "";
    expect(tab).toContain("min-h-9");
    expect(tab).not.toMatch(/[\s"]h-9[\s"]/);
  });

  it("the change box is the Studio's box, with its paperclip; a picked file says it goes with the change (19:06 to 19:18)", () => {
    const html = renderToStaticMarkup(<AiChange workId="w-1" prices={{ small: 2, big: 5, remake: 10 }} />);
    expect(html).toContain('class="composer"'); // agent/ui/ChatBox
    expect(html).toMatch(/aria-label="Attach a PDF, image or text file"/);
    expect(html).toContain('id="change"');
    expect(text(html)).not.toMatch(/\bfree\b|Priced before/i);
    // the box's own paperclip, in the box's own controls (not a second one in its left slot); a picked file is shown by the box's own chips
    // with this note (ChatBox attachNote, covered in agent/__tests__/studio-chat-ui), never read by the change act
    expect(html.match(/aria-label="Attach a PDF, image or text file"/g)).toHaveLength(1);
    expect(FILES_NOTE).toMatch(/^Goes with this change/);
  });

  it("the logo's colours are large chips, any colour behind a '+', and each version sits on its own ground (18:40 to 19:18)", () => {
    const html = renderToStaticMarkup(<ColourPick swatches={[{ name: "Ink", hex: "#222222" }, { name: "Paper", hex: "#fafafa" }]} colours={{ "#222222": "#0090ff" }} onChange={() => {}} />);
    expect(html.match(/aria-pressed=/g)?.length).toBe(2 + PRESETS.length);
    expect(html).toContain('aria-label="Any colour for Ink"');
    expect(html).toContain('type="color"');
    expect(html).toContain("Back to #222222");
    expect(html).not.toMatch(/rounded-full[^"]*aspect-square|aspect-square[^"]*rounded-full/); // squares, not dots
    expect(GROUND).toEqual({ colour: "#ffffff", bw: "#ffffff", dark: "#16121a" });
    expect(shownSize('<svg viewBox="0 0 400 200"></svg>')).toEqual({ w: 380, h: 190 });
    const drawing = renderToStaticMarkup(<AiDrawing workId="w-1" title="Kiln" svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><text id="name" fill="#222222">Kiln</text></svg>' meta={null} can />);
    expect(drawing).toContain("bg-sunk p-5 sm:p-10"); // one stage for every version
    expect(text(drawing)).not.toMatch(/\bfree\b/i);
  });
});

describe("everything Pantara AI made, as small cards (call 2026-11-26, 18:27 to 18:40)", () => {
  const r = (o: Partial<Parameters<typeof madeCard>[0]> = {}) => ({ workId: "w-1", planId: "p-1", kind: "visual", title: "Kiln logo", state: "done" as const, version: 2, href: "/studio/p-1/ai/w-1", ...o });
  it("each card opens the piece, changes it at its change box and keeps its file with `download`", () => {
    const a = madeCard(r(), "Open a cafe", { svg: '<svg xmlns="http://www.w3.org/2000/svg"/>', picture_id: null });
    expect(a).toMatchObject({ kind: "visual", change: "/studio/p-1/ai/w-1#change", download: "/studio/p-1/ai/w-1/download" });
    expect(a.thumb).toMatch(/^data:image\/svg\+xml;base64,/);
    expect(madeCard(r({ state: "running" }), "x", null)).toMatchObject({ change: null, download: null, thumb: null });
    expect(madeCard(r({ kind: "text" }), "x", { svg: null, picture_id: "f-1" })).toMatchObject({ kind: "photo", thumb: "/f/f-1" });
    const cards = [a, madeCard(r({ workId: "w-2", kind: "site", href: "/studio/p-1/ai/w-2" }), "Open a cafe", null)];
    expect(kindsOf(cards)).toEqual([{ kind: "visual", n: 1 }, { kind: "site", n: 1 }]);
    const html = renderToStaticMarkup(<MadeShelf cards={cards} />);
    expect(html).toContain('href="/studio/p-1/ai/w-1"');
    for (const m of html.matchAll(/<a [^>]*href="[^"]*\/download"[^>]*>/g)) expect(m[0]).toMatch(/\sdownload(=""|\s|>)/);
    expect(html).toContain("Logos and drawings");
    expect(html).toContain('href="/studio"');
    expect(text(html)).not.toMatch(DASH);
  });
});
