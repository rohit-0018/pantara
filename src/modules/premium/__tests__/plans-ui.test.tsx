// The Plans page and the credits after Kirill's call (2026-11-26, 2026-11-27): two plan colour schemes, House a soft violet and Operator
// gold, one look each everywhere; each plan a card in its colours listing what it adds over the plan below, read from the plan rows only;
// House with every perk its row gives and Pantara Life marked Coming soon; the credits in one colour with less text.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("@/app/_actions/premium", () => ({ subscribeAction: async () => null, cancelPlanAction: async () => null }));
vi.mock("@/ui/ActForm", () => ({ ActForm: ({ submit, children }: { submit: string; children: React.ReactNode }) => <form><button>{submit}</button>{children}</form> }));
// the leaning face as a marked section, so a test can read what sits on it and what sits below it
vi.mock("@/ui/fx/Tilt", () => ({ Tilt: ({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) => <section data-face className={className} style={style}>{children}</section> }));

import { perksOf, noLimits } from "../ui/perks";
import { Cards } from "../ui/Cards";
import { Ladder } from "../ui/Ladder";
import { Pool } from "../ui/Pool";
import { NeverForSale } from "../ui/NeverForSale";
import { PlanBadge } from "@/ui/PlanBadge";
import type { PlanRow, Mine } from "../ui/types";

// the three rows as migration 0075 and the Plans doc set them (Free, Operator, House)
const row = (r: Partial<PlanRow> & Pick<PlanRow, "code" | "name">) => ({ currency: "GBP", credits_once: 0, six_months_minor: null, ...r }) as PlanRow;
const FREE = row({ code: "standard", name: "Free", monthly_minor: 0n, credits_monthly: 0, credits_once: 50, caps: { rooms: 1, projects: 1, searches: 3, open_jobs: 3, templates: 3, studio_jobs: 9 },
  features: { fee_bps: 250, seo_scan: false, views_days: 0, look_counts: false, reach_depth: 1, more_filters: false, intro_monthly: 0, browse_private: false, export_network: false, instant_alerts: false, views_while_private: false } });
const OPERATOR = row({ code: "operator", name: "Operator", monthly_minor: 4900n, six_months_minor: 26900n, credits_monthly: 1000, caps: { rooms: 7, projects: 3, searches: 20, open_jobs: 20, templates: null, studio_jobs: 40 },
  features: { fee_bps: 250, seo_scan: false, views_days: 30, look_counts: true, reach_depth: 2, more_filters: true, intro_monthly: 10, browse_private: true, export_network: true, instant_alerts: true, views_while_private: false } });
const HOUSE = row({ code: "house", name: "House", monthly_minor: 19900n, six_months_minor: 109900n, credits_monthly: 5000, caps: { rooms: null, projects: null, searches: null, open_jobs: null, templates: null, studio_jobs: null },
  features: { fee_bps: 250, seo_scan: true, views_days: 365, look_counts: true, reach_depth: 3, more_filters: true, intro_monthly: null, browse_private: true, export_network: true, instant_alerts: true, views_while_private: true } });
const ALL = [FREE, OPERATOR, HOUSE];
const me = (code: string) => ({ plan: { code, name: ALL.find((p) => p.code === code)!.name, caps: { open_jobs: 3, projects: 1, rooms: 1 } }, usage: { open_jobs: 1, projects: 0, rooms: 1 }, credits: 50, subscriptions: [] }) as unknown as Mine;
const read = (f: string) => readFileSync(path.resolve(__dirname, "../../../..", f), "utf8");
const articleOf = (html: string, code: string) => { const a = html.indexOf(`id="plan-${code}"`); return html.slice(html.lastIndexOf("<article", a), html.indexOf("</article>", a)); };
const faceOf = (article: string) => article.slice(article.indexOf("<section data-face"), article.indexOf("</section>"));
const DASH = /[–—]|--/;
const words = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");

describe("what each plan gives, read from its row (Kirill 2026-11-26: \"House, you just put the perks that you get, not just one\")", () => {
  it("Free starts with its own caps, credits once and its reach", () => {
    expect(perksOf(FREE, null)).toEqual(["50 AI credits once, to try", "3 open jobs, 1 open project, 1 society", "3 saved searches", "A daily alert on new matches", "Up to 9 jobs from one Studio brief", "3 templates", "Network reach: people you have worked with"]);
  });
  it("Operator lists only what it adds over Free", () => {
    expect(perksOf(OPERATOR, FREE)).toEqual(["1,000 AI credits a month", "20 open jobs, 3 open projects, 7 societies", "20 saved searches", "Instant alerts on new matches", "10 introductions a month", "Up to 40 jobs from one Studio brief",
      "No limit on templates", "Network reach: one introduction out", "See how many are viewing a job", "More Market filters", "Who viewed you, last 30 days", "Browse privately", "Export your lists and relationships", "The Operator badge by your name"]);
  });
  it("House lists every perk it adds over Operator, its lifted caps as one line, and its raises from the number passed in", () => {
    expect(perksOf(HOUSE, OPERATOR, { houseRaises: 2 })).toEqual(["5,000 AI credits a month", "No limit on open jobs, open projects, societies, saved searches, introductions and jobs from one brief", "Network reach: two introductions out",
      "Who viewed you, last 365 days", "See who viewed you while private", "Business analytics, with SEO & GEO", "Card designs for your jobs", "First 2 Capital raises free", "The House badge by your name"]);
    expect(perksOf(HOUSE, OPERATOR)).not.toContain("First 2 Capital raises free"); // nothing the page did not pass in
    expect(noLimits(HOUSE)).toBe(true);
    expect(noLimits(OPERATOR)).toBe(false);
  });
  it("nothing a row does not carry: a House row without analytics or the private views lists neither, and no line names Pantara Life", () => {
    const thin = { ...HOUSE, features: { ...(HOUSE.features as object), seo_scan: false, views_while_private: false } } as PlanRow;
    const lines = perksOf(thin, OPERATOR);
    expect(lines).not.toContain("Business analytics, with SEO & GEO");
    expect(lines).not.toContain("See who viewed you while private");
    for (const p of ALL) for (const l of perksOf(p, null, { houseRaises: 2 })) { expect(l).not.toMatch(/Life/); expect(l).not.toMatch(DASH); }
  });
});

describe("the plan cards (Kirill 2026-11-26: \"Plans need to sell\", movable cards, colours, Pantara Life highlighted)", () => {
  const html = renderToStaticMarkup(<Cards all={ALL} me={me("standard")} canManage pendingCode={null} extra={{ houseRaises: 2 }} />);
  it("each plan is a card in its own scheme: House the dark card in House's accent, Operator on Operator's room, never the old gold or bright purple for House", () => {
    // @spec user 2026-11-27 · "all cards should be super stylish": House is the dark card (plans-depth.css .plan-face-house) with its beam
    const house = faceOf(articleOf(html, "house"));
    expect(house).toContain("plan-face-house"); expect(house).toContain("plan-beam");
    expect(house).toContain("var(--house-accent)");
    expect(house).toContain("house-badge");
    expect(faceOf(articleOf(html, "operator"))).toContain("var(--op-room)");
    expect(faceOf(articleOf(html, "operator"))).toContain("op-badge");
    expect(html).not.toMatch(/--color-gold|--color-d-fe|--color-d-cp/);
  });
  it("each card says what it adds over the plan below, and the first what it starts with", () => {
    expect(articleOf(html, "standard")).toContain("To start");
    expect(articleOf(html, "operator")).toContain("Everything in Free, plus");
    expect(articleOf(html, "house")).toContain("Everything in Operator, plus");
    expect(articleOf(html, "house")).toContain("No limits");
  });
  it("House highlights Pantara Life, marked Coming soon; no other card names it", () => {
    expect(faceOf(articleOf(html, "house"))).toMatch(/Pantara Life.*Coming soon/);
    expect(articleOf(html, "operator") + articleOf(html, "standard")).not.toContain("Pantara Life");
  });
  it("the face leans and rises in turn; the buttons sit below it, never on it", () => {
    for (const code of ["operator", "house"]) {
      const a = articleOf(html, code);
      expect(a).toContain("plan-card");
      expect(faceOf(a)).toContain("plan-face");
      expect(faceOf(a)).not.toContain("<button");
      expect(a.slice(a.indexOf("</section>"))).toContain(`Choose ${code === "house" ? "House" : "Operator"}`);
    }
    expect(articleOf(html, "standard")).not.toContain("<button"); // your own plan has no button
  });
  it("no signal dots, no gradient, no dash in what a member reads", () => {
    expect(html).not.toMatch(/w-6 h-6 rounded-full|[•▲]/);
    expect(html).not.toMatch(/gradient\(/);
    expect(words(html)).not.toMatch(DASH);
  });
});

describe("the plans page, redrawn (user 2026-11-27: \"the plans look normal\", \"super stylish\", \"very animated\", fewer words)", () => {
  const html = renderToStaticMarkup(<Cards all={ALL} me={me("standard")} canManage pendingCode={null} />);
  it("a Monthly / Six months switch, monthly to start, saying the most six months save; each card's mark large in its corner", () => {
    expect(html).toMatch(/role="radiogroup" aria-label="How you pay"/);
    expect(html).toMatch(/role="radio" aria-checked="true"[^>]*>.*?Monthly/);
    expect(html).toMatch(/role="radio" aria-checked="false"[^>]*>.*?Six months.*?Save up to £95/);
    expect((html.match(/class="plan-glyph"/g) ?? []).length).toBe(3);
    expect(articleOf(html, "operator")).toContain("Choose Operator"); // the monthly button, as the journeys press it
  });
  it("its ticks draw themselves and its figures count up as they come into view, and the beam stands still for reduced motion", () => {
    expect(read("src/modules/premium/ui/Cards.tsx")).toMatch(/whileInView=\{\{ pathLength: 1 \}\}/);
    expect(read("src/modules/premium/ui/motion.tsx")).toMatch(/export function CountUp/);
    expect(read("src/modules/premium/ui/Hero.tsx")).toContain("<CountUp value={used} />");
    const css = read("src/modules/premium/ui/plans-depth.css");
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^@]*\.plan-beam \{ animation: none;/);
  });
  it("says less: none of the lines under the headings, the fee paragraph, the ladder's note or the paragraph on what paying may move", () => {
    const page = read("src/app/(member)/premium/page.tsx");
    for (const gone of ["A change waits until its payment is confirmed", "Each cap on one rule", "Every plan pays the same fee on work you post", "A new plan starts once its payment is confirmed"]) expect(page, gone).not.toContain(gone);
    expect(read("src/modules/premium/ui/Ladder.tsx")).not.toContain("The black tick is where you are now");
    const never = words(renderToStaticMarkup(<NeverForSale />));
    expect(never).not.toMatch(/What paying may move|More room to work|yours to keep if you stop paying/);
    expect(never).toMatch(/Free on every plan.*Post a job.*Never a better place/);
    expect(read("src/modules/premium/ui/Hero.tsx")).not.toContain("Money buys capacity");
  });
});

describe("one look each, everywhere (Kirill 2026-11-27: \"two clear colour schemes, one for House and one for Operator\")", () => {
  const css = read("src/app/globals.css");
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rule = (sel: string) => css.match(new RegExp(`(^|\\n)${esc(sel)}\\s*\\{([^}]*)\\}`))?.[2] ?? "";
  it("each scheme is defined by day and turned over at night", () => {
    for (const t of ["accent", "on", "room", "ink", "line"]) { expect(css).toMatch(new RegExp(`--house-${t}:`)); expect(css).toMatch(new RegExp(`--op-${t}:`)); }
    const at = css.indexOf("--house-room: #3a2c53");
    expect(at).toBeGreaterThan(0);
    expect(css.slice(at - 300, at)).toMatch(/\.night, \[data-night\] \{/);
    expect(css.slice(at, at + 200)).toMatch(/--op-ink:/);
  });
  it("the House badge and House buttons draw on the House tokens, Operator's on Operator's, and they never share a colour", () => {
    expect(rule(".house-badge")).toMatch(/var\(--house-accent\).*var\(--house-on\)/);
    expect(rule(".plan-badge-operator, .op-badge")).toMatch(/var\(--op-accent\).*var\(--op-on\)/);
    expect(rule(".house-row:hover")).toContain("var(--house-accent-hi)");
    expect(rule(".house-badge") + rule(".house-row") + rule(".house-row:hover")).not.toMatch(/gold/);
    const hex = (n: string) => css.match(new RegExp(`--${n}:\\s*(#[0-9a-f]{6})`, "i"))?.[1]?.toLowerCase();
    expect(hex("house-accent")).toBeTruthy();
    expect(hex("house-accent")).not.toBe(hex("op-accent"));
    expect([hex("color-brand"), hex("color-brand-deep")]).not.toContain(hex("house-accent")); // not persimmon, not the ink-violet dark room
  });
  it("the plan badge picks its scheme by plan", () => {
    expect(renderToStaticMarkup(<PlanBadge code="house" name="House" />)).toContain("house-badge");
    expect(renderToStaticMarkup(<PlanBadge code="operator" name="Operator" />)).toContain("op-badge");
    expect(renderToStaticMarkup(<PlanBadge code="standard" name="Free" />)).toContain("plan-badge-free");
  });
  it("the Plans hero's card and name read the schemes, with no round plan dot by the heading", () => {
    const hero = read("src/modules/premium/ui/Hero.tsx");
    expect(hero).toContain('card: "var(--house-accent)"');
    expect(hero).toContain('card: "var(--op-accent)"');
    expect(hero).not.toMatch(/--color-gold|--color-d-fe|w-6 h-6 rounded-full/);
  });
  it("the capacity ladder marks each plan with a small square in its colour, never a dot, and sets no figure in monospace", () => {
    const l = renderToStaticMarkup(<Ladder all={ALL} now={{ open_jobs: 1, projects: 0, rooms: 1, credits: 3 }} mine="standard" />);
    expect(l).toContain("var(--house-accent)");
    expect(l).toContain("var(--op-accent)");
    expect(l).not.toMatch(/rounded-full[^"]*" style="[^"]*var\(--(house|op)-accent/);
    expect(l).not.toContain("font-mono");
  });
});

describe("the credits, one colour and fewer words (Kirill 2026-11-26: \"this purple is different to this purple... too much text\")", () => {
  const u = { kinds: [{ kind: "answer", label: "Questions", n: 12 }, { kind: "decompose", label: "Cuts", n: 8 }, { kind: "ai_work", label: "Pantara AI work", n: 25 }], used: 45, left: 955, monthly: 1000, once: 0, seoIncluded: false,
    prices: [{ kind: "answer", credits: 1, label: "Questions" }, { kind: "visibility", credits: 12, label: "SEO scans" }, { kind: "decompose", credits: 4, label: "Cuts" }, { kind: "search", credits: 1, label: "Searches" }] };
  const html = renderToStaticMarkup(<Pool u={u} plans={false} id="credits" />);
  it("what is left, what fills it, each spend, and what things cost, in the brand's one colour: no purple anywhere", () => {
    expect(html).toContain("955");
    expect(html).toContain("1,000 a month");
    expect(words(html)).toMatch(/Questions 12/);
    expect(words(html)).toMatch(/A question 1/);
    expect(html).toContain("var(--color-brand)");
    expect(html).not.toMatch(/--color-d-(fe|rs|it|tk|gr)|--house-/);
  });
  it("says less: no long paragraph, no SEO scan price (a scan is never charged), no price for what nothing charges", () => {
    expect(html).not.toMatch(/One pool|draw on the same pool|never charged|A question about a screen/);
    expect(html).not.toMatch(/SEO scan|Searches/);
    expect(words(html).length).toBeLessThan(320);
  });
  it("Buy credits is placed and says Coming soon when pressed, never a fake purchase", () => {
    expect(html).toMatch(/<button[^>]*>Buy credits<\/button>/);
    expect(html).toContain('role="status"');
    expect(read("src/modules/premium/ui/BuyCredits.tsx")).toContain('"Coming soon"');
  });
  it("the rail's ring and its peek draw the same colour, flat, with House's line in House's room and no crown on Upgrade", () => {
    const ring = read("src/ui/CreditsRing.tsx");
    expect(ring).not.toMatch(/linearGradient|BorderBeam|font-mono|bg-brand-deep|verified-room/);
    expect(ring).toContain('"var(--color-brand)"');
    expect(ring).toContain('className="house-room');
    expect(ring).not.toMatch(/<Icon name="crown" size=\{15\} \/>Upgrade/);
  });
});
