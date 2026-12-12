// The Plans page and the credits after Kirill's call (2026-11-26, 2026-11-27): two plan colour schemes, House a soft violet and Operator
// gold, one look each everywhere; each plan listing what it adds over the plan below, read from the plan rows only; House with every perk
// its row gives and Pantara Life marked Coming soon; the credits in one colour with less text. Redrawn whole on 2026-11-28 (user: "complete
// restyle of this page ... nobody will buy anything ... awesome animations ... a completely new look with different elements"): the stage
// with the passes dealt onto it, your plan under it, every plan compared, what is free on every plan, and the questions.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/dynamic", () => ({ default: () => () => null })); // the stage's light is a canvas drawn in the browser only
vi.mock("@/app/_actions/premium", () => ({ subscribeAction: async () => null, subscribeInvestorAction: async () => null, cancelPlanAction: async () => null }));
vi.mock("@/ui/ActForm", () => ({ ActForm: ({ submit, children }: { submit: string; children: React.ReactNode }) => <form><button>{submit}</button>{children}</form> }));
// the leaning face as a marked section, so a test can read what sits on it
vi.mock("@/ui/fx/Tilt", () => ({ Tilt: ({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) => <section data-face className={className} style={style}>{children}</section> }));

import { perksOf, leadPerks, noLimits, compareRows } from "../ui/perks";
import { Stage } from "../ui/Stage";
import { YourPlan } from "../ui/YourPlan";
import { Compare } from "../ui/Compare";
import { Faq } from "../ui/Faq";
import { Roll } from "../ui/motion";
import { questionsOf } from "../ui/questions";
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
const me = (code: string) => ({ plan: { code, name: ALL.find((p) => p.code === code)!.name, caps: { open_jobs: 3, projects: 1, rooms: 1 }, creditsMonthly: 0, creditsOnce: 50 }, usage: { open_jobs: 1, projects: 0, rooms: 1 }, credits: 50, subscriptions: [] }) as unknown as Mine;
const read = (f: string) => readFileSync(path.resolve(__dirname, "../../../..", f), "utf8");
const articleOf = (html: string, code: string) => { const a = html.indexOf(`id="plan-${code}"`); return html.slice(html.lastIndexOf("<article", a), html.indexOf("</article>", a)); };
const DASH = /[–—]|--/;
const words = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
const USE = { kinds: [{ kind: "answer", label: "Questions", n: 12 }, { kind: "decompose", label: "Cuts", n: 8 }, { kind: "ai_work", label: "Pantara AI work", n: 25 }], used: 45, left: 955, monthly: 1000, once: 0, seoIncluded: false,
  prices: [{ kind: "answer", credits: 1, label: "Questions" }, { kind: "visibility", credits: 12, label: "SEO scans" }, { kind: "decompose", credits: 4, label: "Cuts" }, { kind: "ai_work_std", credits: 10, label: "Pantara AI" }, { kind: "search", credits: 1, label: "Searches" }] };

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
  it("a pass leads with what sells it: the credits, the room to work, then what only the bigger plans do; every line still there", () => {
    // @spec user 2026-11-28 · "nobody will buy anything in this page"
    expect(leadPerks(HOUSE, OPERATOR, { houseRaises: 2 }).slice(0, 5)).toEqual(["5,000 AI credits a month", "No limit on open jobs, open projects, societies, saved searches, introductions and jobs from one brief",
      "Business analytics, with SEO & GEO", "Card designs for your jobs", "First 2 Capital raises free"]);
    expect([...leadPerks(OPERATOR, FREE)].sort()).toEqual([...perksOf(OPERATOR, FREE)].sort());
  });
});

describe("the price cards (user 2026-11-28: \"clear, concise and up to the point, no need to show the features in the main price cards\")", () => {
  const html = renderToStaticMarkup(<Stage all={ALL} me={me("standard")} canManage pendingCode={null} />);
  it("the page's head as every page's, with a Monthly / Six months switch saying the most six months save", () => {
    expect(html).toMatch(/<section aria-labelledby="plans-h" class="plan-top /);
    expect(html).toMatch(/<h1 id="plans-h"[^>]*>Plans<\/h1>/);
    expect(html).toMatch(/role="radiogroup" aria-label="How you pay"/);
    expect(html).toMatch(/role="radio" aria-checked="true"[^>]*>.*?Monthly/);
    expect(html).toMatch(/role="radio" aria-checked="false"[^>]*>.*?Six months.*?Save up to £95/);
    // on the top plan the head is the name alone (user 2026-12-01: "You are on House: every limit lifted ... remove this text"); the line stays below it
    const top = renderToStaticMarkup(<Stage all={ALL} me={me("house")} canManage pendingCode={null} />);
    expect(words(top)).not.toMatch(/You are on House: every limit lifted/);
    expect(words(html)).toMatch(/Every plan posts and takes jobs/);
  });
  it("a card is the plan, its price, who it is for and its button: no figures, no feature lines, no Show all, no Pantara Life", () => {
    for (const code of ["standard", "operator", "house"]) {
      const a = articleOf(html, code);
      expect(a, code).not.toMatch(/<li /);
      // @spec the user 2026-12-01 · the figure boxes on the price cards "are not needed, remove it in both companies and investors"
      expect(a, code).not.toContain("price-fig");
      expect(words(a), code).not.toMatch(/Show all|Everything in|To start|Pantara Life|open jobs at once|AI credits a month|AI credits to try/);
    }
    expect(read("src/modules/premium/ui/plans-depth.css")).toMatch(/\.price-light::after \{[^}]*background: var\(--pc\)/); // the plan's own colour across its card
    expect(words(articleOf(html, "operator"))).toMatch(/For a company posting and hiring every week/);
    expect(html).toContain('href="#ladder"'); // what each includes is one press down
  });
  it("Free and Operator the house's surface, House the dark card with its beam", () => {
    expect(articleOf(html, "standard")).toContain("price-light");
    expect(articleOf(html, "operator")).toContain("price-light");
    const house = articleOf(html, "house");
    expect(house).toContain("price-house"); expect(house).toContain("plan-beam");
    expect(words(house)).toMatch(/No limits/);
  });
  it("the button sits on the card: the next plan up wears the bright one, your own plan says you are on it, one Choose button each", () => {
    // @spec SCOPE §09 Premium (the journeys press "Choose Operator" and "Choose House")
    expect(words(html).match(/Choose Operator/g)).toHaveLength(1);
    expect(words(html).match(/Choose House/g)).toHaveLength(1);
    expect(articleOf(html, "operator")).toContain('data-look="pick"');
    expect(articleOf(html, "house")).toContain('data-look="light"');
    expect(articleOf(html, "standard")).not.toContain("<button>");
    expect(words(articleOf(html, "standard"))).toMatch(/You are on Free/);
  });
  it("a change waiting for payment holds every other choice and each card says so where its button stands; a member who is not an owner is told why", () => {
    // @spec user 2026-11-28 · "fix this ui": never a blank where the button stands
    const held = renderToStaticMarkup(<Stage all={ALL} me={me("house")} canManage pendingCode="operator" />);
    expect(held).not.toMatch(/Choose (Operator|House)|Move to Free/);
    expect(words(articleOf(held, "operator"))).toMatch(/Waiting for your payment/);
    expect(words(articleOf(held, "standard"))).toMatch(/Held while Operator waits for payment/);
    expect(words(articleOf(held, "house"))).toMatch(/You are on House/);
    const member = renderToStaticMarkup(<Stage all={ALL} me={me("standard")} canManage={false} pendingCode={null} />);
    expect(member).not.toMatch(/Choose (Operator|House)/);
    expect(words(articleOf(member, "operator"))).toMatch(/Only an owner changes the plan/);
    expect(words(articleOf(member, "house"))).toMatch(/Only an owner changes the plan/);
  });
  it("the cards lean up in turn as the page opens, a light follows the pointer, the card never moves, and all of it stands still for reduced motion", () => {
    const stage = read("src/modules/premium/ui/Stage.tsx");
    // travel only, never faded in from nothing (client 2026-11-30: more motion): the card leans up into place, its mark lands after it
    expect(stage).toMatch(/initial: \{ y: 44, rotateX: 9, scale: 0\.97, transformPerspective: 1100 \}/);
    expect(stage).toMatch(/const enter = still \? \{\}/);
    expect(stage).not.toMatch(/opacity/);
    expect(stage).toContain("onPointerMove={spot}");
    const css = read("src/modules/premium/ui/plans-depth.css");
    expect(css).toMatch(/\.price-card::before \{[^}]*radial-gradient\(440px circle at var\(--mx/);
    expect(css).not.toMatch(/\.price-(card|light|house):hover \{[^}]*transform/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ \.price-card::before, \.price-sweep \{ display: none; \} \}/);
  });
  it("the investor plans are a page of their own on a switch like Monthly or Six months, each with its button; the one waiting holds the other", () => {
    // @spec client via the user 2026-12-01 · "investor plans should be a separate page, just like we have the monthly or pay for 6 months, same type of filter"
    const plans = [{ code: "investor", name: "Investor", monthly_minor: 19900n, six_months_minor: 109900n, currency: "GBP", raise_cap_minor: 5000000n }, { code: "investor_pro", name: "Investor Pro", monthly_minor: 49900n, six_months_minor: 274900n, currency: "GBP", raise_cap_minor: null }];
    const firm = renderToStaticMarkup(<Stage all={ALL} me={me("standard")} canManage pendingCode={null} investors={{ plans, mine: null, pending: null }} />);
    expect(firm).toMatch(/role="radiogroup" aria-label="Plans for"/);
    expect(firm).toMatch(/role="radio" aria-checked="true"[^>]*>.*?For entrepreneurs/); // client 2026-12-03: "for entrepreneurs and investors"
    expect(firm).toMatch(/role="radio" aria-checked="false"[^>]*>.*?For investors/);
    expect(firm).not.toContain('id="plan-investor"'); // the companies' page shows only theirs
    expect(firm).toContain('data-for="companies"');
    const inv = renderToStaticMarkup(<Stage all={ALL} me={me("standard")} canManage pendingCode={null} initialFor="investors" investors={{ plans, mine: null, pending: null }} />);
    expect(inv).toContain('id="investor"'); // Capital and its pipeline link to /premium#investor
    expect(inv).toContain('data-for="investors"'); // the company plans' comparison folds away (plans-depth.css)
    expect(inv).not.toContain('id="plan-operator"');
    expect(words(articleOf(inv, "investor"))).toMatch(/Read raises up to £50,000 on Capital/);
    expect(words(articleOf(inv, "investor"))).not.toMatch(/the largest raise you read/); // no figure boxes here either
    expect(words(articleOf(inv, "investor_pro"))).not.toMatch(/of the raises on Capital/);
    expect(words(inv).match(/Choose Investor( Pro)?/g)).toHaveLength(2);
    expect(inv.match(/name="plan" value="investor(_pro)?"/g)).toHaveLength(2);
    // what each includes, from the rows and the plans' own lines
    expect(words(inv)).toMatch(/What each investor plan includes/);
    // @spec client 2026-12-06 · "the investor plans inside the plans tab ... need to work on them": every row of the Capital Tab document's
    // table, in groups, and what is not built yet under Coming soon, never as a thing you get today
    for (const row of ["Raises you read", "Rate and comment on a raise you read", "Ratings and comments on every raise", "How many times each raise was viewed", "New raises that match",
      "A monthly report on Capital", "Watch list and pipeline", "Export your notes and history", "Investor-only societies", "A badge by your name"]) expect(words(inv)).toContain(row);
    expect(words(inv)).toMatch(/A badge by your name Silver Gold/);
    expect(words(inv)).toMatch(/Coming soon Thesis matching/);
    expect(words(inv).indexOf("Open calls")).toBeGreaterThan(words(inv).indexOf("Coming soon"));
    expect(words(inv)).toMatch(/Raises you read Up to £50,000 Every raise Read a raise in full, no fee per view Included Included/);
    expect(words(inv)).toMatch(/New raises that match A weekly digest Told at once/);
    expect(words(inv)).toMatch(/Export your notes and history Not included Included/);
    expect(words(inv)).toMatch(/Open calls Not included Coming/); // not built yet: said as coming, never as included
    // @spec the user 2026-12-01 · "moving from companies to investors and back needs a swift animation, just like our market page when we
    // switch from feed to grid": each card a view-transition slot, Free into Investor and Operator into Investor Pro, the tables into each other
    expect(articleOf(firm, "standard")).toMatch(/view-transition-name:plan-slot-0/);
    expect(articleOf(inv, "investor")).toMatch(/view-transition-name:plan-slot-0/);
    expect(articleOf(inv, "investor_pro")).toMatch(/view-transition-name:plan-slot-1/);
    expect(inv).toMatch(/id="investor-includes"[^>]*view-transition-name:plan-table/);
    expect(read("src/modules/premium/ui/Stage.tsx")).toContain("startViewTransition");
    expect(read("src/modules/premium/ui/plans-depth.css")).toMatch(/::view-transition-group\(\.plan-card\)/);
    const held = renderToStaticMarkup(<Stage all={ALL} me={me("standard")} canManage pendingCode={null} initialFor="investors" investors={{ plans, mine: "investor", pending: "investor_pro" }} />);
    expect(words(articleOf(held, "investor"))).toMatch(/You are on Investor/);
    expect(words(articleOf(held, "investor_pro"))).toMatch(/Waiting for your payment/);
    const firmHeld = renderToStaticMarkup(<Stage all={ALL} me={me("standard")} canManage pendingCode={null} investors={{ plans, mine: "investor", pending: "investor_pro" }} />);
    expect(firmHeld).toMatch(/Choose Operator/); // the company's own track is not held by the investor one
    expect(read("src/modules/premium/ui/plans-depth.css")).toContain('main:has(.plan-top[data-for="investors"]) #ladder { display: none; }');
  });
  it("no gradient in the page's own markup, no signal dots and no dash in what a member reads", () => {
    for (const f of ["Stage.tsx", "YourPlan.tsx", "Compare.tsx", "Faq.tsx", "NeverForSale.tsx"]) expect(read(`src/modules/premium/ui/${f}`), f).not.toMatch(/(radial|linear|conic)-gradient\(/);
    expect(html).not.toMatch(/w-6 h-6 rounded-full|[•▲]/);
    expect(words(html)).not.toMatch(DASH);
  });
});

describe("the price rolls (user 2026-11-28: \"awesome animations\")", () => {
  it("each digit is a column that rolls to its figure, the figure said in full to a screen reader", () => {
    const html = renderToStaticMarkup(<Roll text="£1,099" />);
    expect(html).toContain('<span class="sr-only">£1,099</span>');
    expect((html.match(/<span class="invisible">0<\/span>/g) ?? []).length).toBe(4);
    expect(html).toContain(">£<");
    expect(html).toContain(">,<");
  });
});

describe("your plan, under the stage", () => {
  it("the plan you are on in its own colours, what it costs, the fee, each cap's use counting up, and a waiting change with its pill and Withdraw", () => {
    const sub = { id: "s1", plan_code: "operator", state: "pending", rail: "manual", rail_ref: "PT-PLAN-OPERATOR-1", cancelled_at: null, period_end: null } as unknown as Mine["subscriptions"][number];
    const html = renderToStaticMarkup(<YourPlan all={ALL} me={me("standard")} live={sub} canCancel holders={{ projects: [], rooms: [] }} />);
    expect(words(html)).toMatch(/Your plan Free/);
    expect(html).toContain("var(--color-verified-room)");
    expect(words(html)).toMatch(/Pending payment/);
    expect(words(html)).toMatch(/Withdraw the request/);
    expect(words(html)).toMatch(/PT-PLAN-OPERATOR-1/);
    // the move named, the reference copied whole, and what you are on until it is paid (user 2026-11-28: "why does it say payment pending on Operator")
    expect(words(html)).toMatch(/Move to Operator £49 a month Pending payment/);
    expect(html).toContain('aria-label="Copy the reference PT-PLAN-OPERATOR-1"');
    expect(words(html)).toMatch(/You stay on Free until an operator confirms it arrived\./);
    // the panel's own first row (user 2026-11-28: "use proper consistent ui"): no card of its own, no colour down an edge
    expect(read("src/modules/premium/ui/YourPlan.tsx")).not.toMatch(/inset \d+px 0 0/);
    expect(html.indexOf("Move to Operator")).toBeLessThan(html.indexOf('id="mine-h"'));
    expect((html.match(/rounded-\[24px\] bg-surface border border-line/g) ?? []).length).toBe(1);
    expect(read("src/modules/premium/ui/YourPlan.tsx")).toContain("<CountUp value={used} />");
    // @spec client via the user 2026-12-01 · Xeeno's Your plan: the steps in turn, the one to do now lit; each cap as bricks
    expect(words(html)).toMatch(/1 Pay by bank transfer quoting PT-PLAN-OPERATOR-1 .*Ask support for the account to pay into\. 2 You stay on Free until an operator confirms it arrived\. 3 You move to Operator/);
    expect((html.match(/plan-step-now/g) ?? []).length).toBe(1);
    expect((html.match(/class="brick-wrap/g) ?? []).length).toBe(3);
    expect(words(html)).toMatch(/Open jobs 1 open now 1 of 3/);
    expect(words(html)).toMatch(/Societies 1 joined 1 of 1/);
    expect(html).toContain("orbit-brick");
    const house = renderToStaticMarkup(<YourPlan all={ALL} me={me("house")} live={undefined} canCancel holders={{ projects: [], rooms: [] }} />);
    expect(house).toContain("var(--house-room)");
    expect(house).not.toMatch(/--color-gold|--color-d-fe/);
  });
});

describe("every plan compared (in place of the capacity ladder)", () => {
  const html = renderToStaticMarkup(<Compare plans={ALL.map((p) => ({ code: p.code, name: p.name }))} groups={compareRows(ALL, { houseRaises: 2 })} mine="operator" />);
  it("keeps the ladder's anchor, one column a plan, your plan's marked, each group and row read from the rows", () => {
    expect(html).toContain('id="ladder"');
    expect(words(html)).toMatch(/What each plan includes/);
    expect(words(html)).toMatch(/Pantara Life Coming soon on House/); // Life under the table, on House (Kirill 2026-11-26)
    expect(words(html)).toMatch(/Operator Pantara AI Your plan/); // each paid column says what it is known for (perks PLAN_LEAD, client 2026-12-03)
    expect(words(html)).toMatch(/House Business analytics/);
    expect((html.match(/compare-mine/g) ?? []).length).toBeGreaterThan(10);
    for (const g of ["Pantara AI", "Work at once", "Reach", "Tools"]) expect(html).toMatch(new RegExp(`scope="rowgroup"[^>]*><span[^>]*>${g}</span></th>`));
    expect(words(html)).toMatch(/AI credits 50 once 1,000 a month 5,000 a month/);
    expect(words(html)).toMatch(/Open jobs 3 20 No limit/);
    expect(words(html)).toMatch(/Free Capital raises Not included Not included First 2/);
  });
  it("lifts out what a step up buys: a cell that adds to the plan before it sits on its plan's tint, a row every plan shares reads quiet", () => {
    // @spec client 2026-11-30 · "highlight the differences"
    const cells = (label: string) => html.split(`>${label}</th>`)[1]!.split("</tr>")[0]!;
    expect(cells("Open jobs").match(/compare-up/g)).toHaveLength(2); // 3, then 20 on Operator, then No limit on House: each adds
    expect(cells("Templates").match(/compare-up/g)).toHaveLength(1); // 3, No limit, No limit: only Operator adds
    expect(cells("Free Capital raises").match(/compare-up/g)).toHaveLength(1); // only House has it
    // @spec client 2026-12-03 · "remove the boxes, yellow and purple, in Operator and House": a step up pops in on no box; the investor
    // cards lose their gold edge and band; the orbit's bricks ride the drawn rings (one SVG), the caps drawn as the landing's cubes
    const depth = read("src/modules/premium/ui/plans-depth.css");
    expect(depth).not.toMatch(/\.compare-up \{[^}]*(background|box-shadow)/);
    expect(depth).toMatch(/\.plan-top\[data-for="investors"\] \.price-light::after \{ display: none; \}/);
    expect(read("src/modules/premium/ui/Orbit.tsx")).toContain("<animateMotion");
    expect(depth).not.toMatch(/offset-path|orbit-run/);
    expect(read("src/modules/premium/ui/Bricks.tsx")).toContain('className="brick-cube"');
    const same = renderToStaticMarkup(<Compare plans={[{ code: "operator", name: "Operator" }, { code: "house", name: "House" }]} mine="house" groups={[{ name: "Tools", rows: [{ label: "Both", cells: [true, true] }, { label: "One", cells: [false, true] }] }]} />);
    expect(same).toMatch(/data-same=""[^>]*>[^]*?Both[^]*?the same on every plan/);
    expect(words(same)).toMatch(/Only the differences/);
  });
  it("a tick in the plan's own colour drawn as it comes into view, a quiet cross for what is not included, no colour square by the names, no dash", () => {
    expect(html).toContain("var(--house-accent)");
    expect(html).toContain("var(--op-accent)");
    expect(read("src/modules/premium/ui/Compare.tsx")).toMatch(/whileInView=\{\{ pathLength: 1 \}\}/);
    expect(html).not.toMatch(/class="w-3 h-3 rounded-\[4px\]"/); // no colour key before a plan's name (the user's no-dots rule, 2026-12-04)
    expect(html).not.toContain("font-mono");
    expect(words(html)).not.toMatch(DASH);
  });
});

describe("what is free on every plan, and the questions asked before paying", () => {
  it("the free moves run past on a belt whose copy is hidden from assistive tech, under them the one promise; the belt stands still for reduced motion", () => {
    const html = renderToStaticMarkup(<NeverForSale />);
    expect(words(html)).toMatch(/Free on every plan.*Post a job.*Never a better place/);
    expect((html.match(/<ul aria-hidden="true" class="free-run/g) ?? []).length).toBe(1);
    expect(words(html)).not.toMatch(/What paying may move|More room to work|yours to keep if you stop paying/);
    expect(read("src/modules/premium/ui/plans-depth.css")).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^@]*\.free-run\[aria-hidden\] \{ display: none; \}/);
  });
  it("answers what people ask before paying (client 2026-12-03: \"show the useful questions\"), from the rows and the price list", () => {
    const qs = questionsOf(ALL, USE);
    expect(qs.map((q) => q.q)).toEqual(["How do I pay?", "Is six months cheaper?", "Can I change or cancel my plan?", "What does Operator add?", "What does House add?", "What are AI credits?", "Is the money for work held on every plan?", "Is there a fee on work?", "Does a plan move me up the Market?"]);
    expect(qs[1]!.a).toContain("£95 less on House");
    expect(qs[3]!.a).toMatch(/^Over the plan below it: 1,000 AI credits a month, 20 open jobs/);
    expect(qs[4]!.a).toMatch(/^Over Operator: 5,000 AI credits a month, no limit on/);
    expect(qs[5]!.a).toBe("Pantara AI and the Studio spend them: a question costs 1, a cut 4 and a full piece by Pantara AI 10. Free starts with 50, Operator adds 1,000 a month and House adds 5,000 a month.");
    expect(qs[7]!.a).toContain("12% (6% above 10,000, at least 5 a job)");
    expect(qs[7]!.a).toContain("a job priced 20 costs 25 in all"); // tester 2026-12-12: the minimum was not said
    // with the investor rows, who may take one, read from their caps
    const inv = questionsOf(ALL, USE, [{ code: "investor", name: "Investor", currency: "GBP", raise_cap_minor: 5000000n }, { code: "investor_pro", name: "Investor Pro", currency: "GBP", raise_cap_minor: null }]);
    expect(inv.find((q) => q.q === "Who can take an investor plan?")!.a).toMatch(/investor check.*Investor reads raises up to £50,000; Investor Pro reads every raise/);
    for (const q of [...qs, ...inv]) expect(q.q + q.a).not.toMatch(DASH);
    const html = renderToStaticMarkup(<Faq items={qs} />);
    // 2026-12-08: grouped by topic, each group a ringed card with its count; every question still closed and a button
    expect(qs.map((q) => q.topic)).toEqual(["pay", "pay", "pay", "get", "get", "get", "same", "same", "same"]);
    expect(words(html)).toMatch(/Questions 9 Paying 3 How do I pay\?.*What you get 3 What does Operator add\?.*On every plan 3 Is the money for work held on every plan\?/);
    expect((html.match(/aria-expanded="false"/g) ?? []).length).toBe(9);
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
  it("the passes draw on the schemes: Operator's gold, House's accent on its night", () => {
    const css2 = read("src/modules/premium/ui/plans-depth.css");
    expect(css2).toMatch(/\.pass-gold \{ background: var\(--op-accent\)/);
    expect(css2).toMatch(/\.pass-night \{[^}]*--tick: var\(--house-accent\)/);
    expect(css2).not.toMatch(/--color-gold|--color-d-fe/);
  });
});

describe("the credits on Plans as Xeeno drew them (client via the user 2026-12-01: \"applied at the bottom such as the chart\")", () => {
  const html = renderToStaticMarkup(<Pool u={USE} plans={false} id="credits" chart />);
  it("what is left, the ring of this month's spends, what was spent of the grant, each kind named with its figure, and what things cost", () => {
    expect(html).toMatch(/<h2 id="credits-h"[^>]*>Credits<\/h2>/);
    expect(html).toContain("955");
    expect(html).toContain('class="credit-ring');
    expect(words(html)).toMatch(/45 of 1,000 a month/);
    expect(words(html)).toMatch(/Questions 12/);
    expect(words(html)).toMatch(/Spent this month 45/);
    expect(words(html)).toMatch(/What each costs A question 1/);
    expect(html).toMatch(/<button[^>]*>Buy credits<\/button>/);
  });
  it("each kind in its own colour from a validated set, never House's violet; no dash and still few words", () => {
    expect(html).toContain("var(--k1)");
    expect(html).not.toMatch(/--house-|--color-d-(fe|rs|it|tk|gr)/);
    const css = read("src/modules/premium/ui/plans-depth.css");
    expect(css).toMatch(/\.credit-viz \{\s*--k1: #2a78d6/);
    expect(css).toMatch(/:is\(\.night, \[data-night\]\) \.credit-viz \{\s*--k1: #3987e5/);
    expect(words(html)).not.toMatch(DASH);
    expect(words(html).length).toBeLessThan(340);
  });
});

describe("the credits, one colour and fewer words (Kirill 2026-11-26: \"this purple is different to this purple... too much text\")", () => {
  const html = renderToStaticMarkup(<Pool u={USE} plans={false} id="credits" />);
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
    expect(words(html).length).toBeLessThan(340);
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

describe("read signed out (status report 2026-12-11, B13)", () => {
  it("every card says its price and joins; nothing can be bought or said to be yours", () => {
    // @spec §Signed out · U4
    const html = renderToStaticMarkup(<Stage all={ALL} me={null} canManage={false} pendingCode={null} initialFor="companies" investors={{ plans: [], mine: null, pending: null }} />);
    for (const say of ["Join free", "Join for Operator", "Join for House"]) expect(html).toContain(say);
    expect(html.match(/href="\/join\?to=\/premium"/g)!.length).toBeGreaterThanOrEqual(3);
    expect(html).not.toContain("<form");
    expect(html).not.toMatch(/Your plan|only an owner/i);
  });
});
