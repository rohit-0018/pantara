// The project's Summary counts its whole work (owner 2026-11-28 screenshot: Pantara AI had made 2 pieces and 3 bricks were ready for the
// market, while the Summary said "0 of 0 closed · Worth: Nothing yet").
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
import { Summary } from "../ui/panel/Summary";
import { nowOf, type PlanFigures } from "../plan-figures";
import type { ProjectView } from "../project-queries";
import { takeRate } from "@/core/money";
const gbp = (jobs: bigint, fee = takeRate(jobs)) => [{ currency: "GBP", jobs: String(jobs), fee: String(fee), pay: String(jobs + fee), n: 1 }];

const project = (o: Partial<{ closed: number; total: number; cost: Record<string, bigint> }> = {}) => ({
  isOwner: true, jobs: [], upfront: {}, totals: { cost: o.cost ?? {}, remaining: {} },
  figures: { ready: 0, waiting: 0, held: 0, closed: o.closed ?? 0, total: o.total ?? 0, stopped: 0 },
}) as unknown as ProjectView;

const fig = (f: Pick<PlanFigures, "toPost" | "ai" | "planned"> & Partial<PlanFigures>): PlanFigures => ({ ready: 0, capital: 0, failed: 0, unpriced: 0, yours: 0, confirm: 0, yoursDone: 0, names: { making: [], made: [], waiting: [] }, money: [], start: null, weeks: null, startPlan: null, ...f });
const NONE = fig({ toPost: 0, ai: { total: 0, made: 0, making: 0 }, planned: {} });
describe("the project's Summary", () => {
  it("with nothing posted: counts Pantara AI's pieces and the bricks to post, and says what the plan comes to", () => {
    // @spec project cycle 1
    const p = project(), pl = fig({ toPost: 3, ai: { total: 2, made: 2, making: 0 }, planned: { GBP: 5725000n }, money: gbp(5725000n, 400000n) });
    const html = renderToStaticMarkup(<Summary p={p} insights={null} plan={pl} now={nowOf(p, pl)} />);
    expect(html).toContain("2 of 5 done");
    expect(html).not.toContain("0 of 0");
    expect(html).toMatch(/Not posted yet: <b[^>]*>3 jobs<\/b>/);
    expect(html).toMatch(/Pantara AI made <b[^>]*>2 of 2<\/b>/);
    expect(html).toContain(">Total<"); // the one total the board and the plan page show, Pantara's fee in it (Checklist 28)
    expect(html).toContain("61,250");
    expect(html).toContain("£57,250 work + £4,000 Pantara&#x27;s fee");
    expect(html).not.toContain("nothing is posted yet");
    expect(html).not.toContain("Nothing yet");
  });
  it("with jobs posted: the worth is theirs, the plan's rest said beside it", () => {
    const p = project({ closed: 1, total: 4, cost: { GBP: 400000n } }), pl = fig({ toPost: 2, ai: { total: 1, made: 0, making: 1 }, planned: { GBP: 150000n }, money: gbp(550000n) });
    const html = renderToStaticMarkup(<Summary p={p} insights={null} plan={pl} now={nowOf(p, pl)} />);
    expect(html).toContain("1 of 7 done");
    expect(html).toContain(">Total<"); // posted and planned in one sum, never "Worth" beside "more planned" (Checklist 28)
    expect(html).toContain("1 being made");
    expect(html).toContain(`£5,500 work + ${"£" + (Number(takeRate(550000n)) / 100).toLocaleString("en-GB")} Pantara&#x27;s fee`);
    expect(html).not.toMatch(/more planned, not posted/);
  });
  it("never says the owner's own jobs are not posted yet: they are said as Yours to do (QA 2026-12-14 A review)", () => {
    // @spec design/19 "You" jobs are never posted
    const p = project(), pl = { ...fig({ toPost: 1, ai: { total: 0, made: 0, making: 0 }, planned: {} }), yours: 2 };
    const html = renderToStaticMarkup(<Summary p={p} insights={null} plan={pl} now={nowOf(p, pl)} />);
    expect(html).toMatch(/Not posted yet: <b[^>]*>1 job<\/b>/);
    expect(html).toMatch(/Yours to do: <b[^>]*>2<\/b>/);
  });
  it("with no plan, as before", () => {
    const html = renderToStaticMarkup(<Summary p={project({ closed: 0, total: 0 })} insights={null} now={nowOf(project(), NONE)} />);
    expect(html).toContain("0 of 0 done");
    expect(html).toContain("Nothing yet");
    expect(html).not.toContain("Not posted yet");
  });
});

import { Overview } from "../ui/Overview";
import { showsPulse } from "../ui/ProjectsPulse";
describe("a project whose every job was withdrawn (QA 2026-12-12 #47)", () => {
  const all = { posted: 0, ever: 3, open: 0, inHand: 0, delivered: 0, closed: 0, saved: 1, questions: 2, views: 5, viewers: 2, viewsWeek: 1, offers: 1 };
  it("still shows what its jobs drew: questions and saves, the market tile, the projects list pulse", () => {
    const p = project();
    expect(renderToStaticMarkup(<Summary p={p} insights={all} plan={NONE} now={nowOf(p, NONE)} />)).toContain("2 questions · 1 save");
    const o = renderToStaticMarkup(<Overview p={p} o={{ score: null, askers: 0, askedJobs: 0 } as never} insights={all} ws={[]} />);
    expect(o).toContain("On the market"); expect(o).toContain("not withdrawn or expired");
    expect(showsPulse(all)).toBe(true); expect(showsPulse({ ever: 0 })).toBe(false);
    expect(renderToStaticMarkup(<Summary p={p} insights={{ ...all, ever: 0 }} plan={NONE} now={nowOf(p, NONE)} />)).not.toContain("questions");
  });
});
