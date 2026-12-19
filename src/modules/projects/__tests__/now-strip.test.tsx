// @spec design/35 · 2026-12-09 · one count source: the ring, the Now strip, Summary, Run and the Bricks line all say the same numbers
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("@/app/_actions/project-map", () => ({ quoteRunAction: async () => ({ ok: true }), runWithEditsAction: async () => ({ ok: true, says: "" }) }));
vi.mock("@/app/_actions/studio", () => ({ setByAction: async () => ({ ok: true }) }));

import { planFigures, nowOf } from "../plan-figures";
import { NowStrip } from "../ui/NowStrip";
import { Summary } from "../ui/panel/Summary";
import { RunProject } from "../ui/RunProject";
import { brickState, nodeKind } from "../ui/map-model";
import type { ProjectView } from "../project-queries";
import type { Brick, Workspace } from "../workspace-queries";

const ai = (state: "done" | "running" | "failed" | null, by: "ai" | "market" = "ai") => ({ can: true, mode: "full" as const, what: null, by, aiHours: 1, marketWeeks: 1, work: state && { id: `w-${state}`, state, href: `/studio/p/ai/w-${state}` } });
const brick = (seq: number, title: string, o: Partial<Brick> & { ai?: unknown } = {}) => ({ planId: "p", seq, title, price: "60000", currency: "GBP", after: [], criteria: ["Done"], scope: null, postedJobId: null, capital: null, hue: { solid: "#000", room: "#fff", deep: "#000" }, fieldName: "Research", fieldId: "RS", jobState: null, ...o }) as unknown as Brick;
// 2 made, 1 making, 1 stopped, 1 next (AI); 3 market bricks to post (one with no price); 2 posted (one closed)
const bricks = [
  brick(1, "Market research", { ai: ai("done") }), brick(2, "Supply plan", { ai: ai("done") }), brick(3, "Stickers", { ai: ai("running") }), brick(4, "Marketing plan", { ai: ai("failed") }), brick(5, "Website", { ai: ai(null) }),
  brick(6, "Set-up paperwork"), brick(7, "Legal view"), brick(8, "Money raise", { price: null }),
  brick(9, "Audit", { postedJobId: "j9", jobState: "open", ai: ai(null, "market") }), brick(10, "Privacy", { postedJobId: "j10", jobState: "confirmed", ai: ai(null, "market") }),
];
const ws: Workspace[] = [{ planId: "p", at: "now", done: [], market: [], bricks }];
const p = { isOwner: true, jobs: [{ code: "J-1", title: "Audit", state: "open", link: "open", mine: false }, { code: "J-2", title: "Privacy", state: "confirmed", link: "done", mine: false }], upfront: {}, totals: { cost: { GBP: 100000n }, remaining: {} }, figures: { ready: 1, waiting: 0, held: 0, closed: 1, total: 2, stopped: 0 } } as unknown as ProjectView;
const plan = planFigures(ws);
const now = nowOf(p, plan, 0);

describe("the project's one count source", () => {
  it("counts making, made, waiting on you and the Market from the plan and the jobs", () => {
    expect(now).toMatchObject({ ai: 5, making: 1, made: 3, waiting: 2, market: 1, readyToPost: 2, done: 3, all: 10 });
    expect(plan.names.making).toEqual(["Stickers"]);
    expect(plan.names.waiting).toEqual(["Marketing plan", "Money raise"]);
  });
  it("the Now strip says those numbers, each a button", () => {
    const html = renderToStaticMarkup(<NowStrip now={now} names={plan.names} notPosted={false} />);
    const cells = [...html.matchAll(/<button[^>]*aria-pressed="false"[^>]*>(.*?)<\/button>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
    expect(cells).toHaveLength(4);
    expect(cells[0]).toMatch(/^1 Making Stickers/);
    expect(cells[1]).toMatch(/^3 Made Market research, Supply plan/);
    expect(cells[2]).toMatch(/^2 Waiting on you 1 need a price · 1 stopped/);
    expect(cells[3]).toMatch(/^1 On the Market/);
  });
  it("Summary and Run read the same totals as the ring", () => {
    const sum = renderToStaticMarkup(<Summary p={p} insights={null} plan={plan} now={now} />);
    expect(sum).toContain(`${now.done} of ${now.all} done`);
    expect(sum).toMatch(/Pantara AI made <b[^>]*>2 of 5<\/b>, 1 being made/);
    const run = renderToStaticMarkup(<RunProject planId="p" at="now" bricks={bricks} canEdit />);
    expect(run).toContain("Pantara AI is making 1 job now");
    expect(run).toContain("2 go to the Market (£1,344 with Pantara&#x27;s fee)"); // 6 and 7, £1,200 and 12% on top (QA 18 Dec H8); 8 has no price
    expect(run).toContain("1 job still needs a price");
  });
  it("a brick's state word is the strip's word, once", () => {
    expect(brickState(bricks[9]!).kind).toBe("made");
    expect(bricks.map((b) => brickState(b).word)).toEqual(["Made", "Made", "Making", "Stopped", "Next", "Not posted", "Not posted", "Needs a price", "On the Market", "Done"]);
    expect(brickState(bricks[3]!).kind).toBe("waiting");
  });
  it("the map and the strip agree on waiting: an unpriced brick waits, a raise (no price by nature) does not", () => {
    expect(nodeKind({ kind: "brick", price: null, ai: null, field: { name: "Research" } }, null)).toBe("waiting");
    expect(nodeKind({ kind: "brick", price: null, ai: null, field: { name: "Capital" } }, null)).toBe("next");
    expect(nodeKind({ kind: "brick", price: "100", ai: null }, { state: "failed" })).toBe("waiting");
  });
  it("a plan that is all done still lists its bricks with a word each and no Review button", () => {
    const posted = bricks.map((b) => (b.ai?.by === "ai" ? { ...b, ai: { ...b.ai, work: { id: "w", state: "done", href: "/studio/p/ai/w" } } } : { ...b, postedJobId: "j" })) as Brick[];
    const html = renderToStaticMarkup(<RunProject planId="p" at="now" bricks={posted} canEdit />);
    expect(html).not.toContain("Review and run");
    expect(html).toContain("On the Market");
    expect(html).toContain(">Made<");
  });
  // @spec QA 2026-12-10 #3 · the line, the ring, the card and the map count by one rule
  it("never counts an unpriced brick as ready to post", () => {
    const three = [brick(1, "Logo"), brick(2, "Site", { price: null }), brick(3, "Copy", { price: null }), brick(4, "Ads", { price: null })];
    const n = nowOf({ ...p, jobs: [], figures: { ...p.figures, closed: 0, total: 0, stopped: 0 } } as unknown as ProjectView, planFigures([{ planId: "p", at: "now", done: [], market: [], bricks: three }]));
    expect(n).toMatchObject({ readyToPost: 1, unpriced: 3 });
  });
  it("counts a closed market job as Made and says what was posted when nothing is live", () => {
    const posted = [brick(1, "A", { postedJobId: "a", jobState: "confirmed" }), brick(2, "B", { postedJobId: "b", jobState: "withdrawn" }), brick(3, "C", { postedJobId: "c", jobState: "withdrawn" })];
    const q = { ...p, jobs: [{ state: "confirmed" }, { state: "withdrawn" }, { state: "withdrawn" }], figures: { ready: 0, waiting: 0, held: 0, closed: 1, total: 3, stopped: 2 } } as unknown as ProjectView;
    const n = nowOf(q, planFigures([{ planId: "p", at: "now", done: [], market: [], bricks: posted }]));
    expect(n).toMatchObject({ made: 1, market: 0, done: 1, all: 1 });
    const cells = renderToStaticMarkup(<NowStrip now={n} names={{ making: [], made: [], waiting: [] }} notPosted />).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(cells).toContain("1 Made 1 done on the Market");
    expect(cells).toContain("0 On the Market 1 done · 2 withdrawn");
    expect(nodeKind({ kind: "job", state: "done", price: "1", ai: null }, null)).toBe("made");
  });
  it("counts a raise brick in the whole work, as the map draws it", () => {
    const raise = [brick(1, "Logo"), brick(2, "Money raised for the set-up costs", { price: null, capital: { locked: false } as Brick["capital"] })];
    const f = planFigures([{ planId: "p", at: "now", done: [], market: [], bricks: raise }]);
    expect(f.capital).toBe(1);
    expect(nowOf({ ...p, jobs: [], figures: { ...p.figures, closed: 0, total: 0, stopped: 0 } } as unknown as ProjectView, f).all).toBe(2);
  });
  it("waits on the owner for a delivered job added to the project and for Rule work, as Home lists them (QA 15 Dec Q15-7)", () => {
    const q = { ...p, jobs: [{ state: "delivered" }, { state: "open" }], figures: { ready: 0, waiting: 0, held: 0, closed: 0, total: 2, stopped: 0 } } as unknown as ProjectView;
    const n = nowOf(q, planFigures([], [], [{ id: "j", title: "Menu" }]), 0, 1);
    expect(n).toMatchObject({ confirm: 1, rules: 1, waiting: 2 });
    const cells = renderToStaticMarkup(<NowStrip now={n} names={{ making: [], made: [], waiting: [] }} notPosted={false} />).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(cells).toContain("1 to confirm · 1 from a Rule");
  });
});
