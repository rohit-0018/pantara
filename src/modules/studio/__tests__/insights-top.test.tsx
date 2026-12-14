// Insights opens on the project card's own figures and what matters now (user 2026-11-29: the card said 5 jobs and £3k planned, the page
// it opened led with "0 jobs posted"; Kirill, call 2026-11-07, 16:18: headlines first, the detail under them).
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }), usePathname: () => "/studio/insights" }));
import { headlines, type Interest, type PlanReading } from "../ui/insights/shape";
import { InsightsTop } from "../ui/insights/InsightsView";
import { pickFigures } from "../ui/analytics/figures";
import { Picker } from "../ui/analytics/Picker";
import type { AnalyticsPick } from "../analytics-queries";

const none: Interest = { posted: 0, views: 0, viewers: 0, viewsWeek: 0, saved: 0, questions: 0, offers: 0 };
const plan: PlanReading = { planId: "p1", insights: [
  { kind: "time", label: "Brand kit: about 2 minutes with Pantara AI", detail: "Against about 0.5 weeks on the Market (estimate).", href: null },
  { kind: "time", label: "Vesting schedule: about 2 minutes with Pantara AI", detail: "Against about 0.5 weeks on the Market (estimate).", href: null },
  { kind: "market", label: "Company set-up", detail: "Open on the Market in Legal, £600.", href: "/jobs/J-1" },
], readings: { prices: [], network: [], cost: [{ currency: "GBP", jobs: "300000", fee: "36000", pay: "336000", n: 3 }], unpriced: 0 } };
// the crypto company of the report: 5 jobs, none posted, £3k planned
const pick: AnalyticsPick = { id: "x", code: "P-1", title: "Starting a crypto company", hue: "#f00", total: 0, done: 0, blocked: 0, links: [], cost: [], plan: { toPost: 3, yoursDone: 0, yours: 0, capital: 0, ai: { total: 2, made: 0, making: 0 }, planned: [{ currency: "GBP", minor: 300000n }] } };

describe("Insights top", () => {
  it("counts the whole work as the card does: 5 jobs, 0 done, 5 not posted, £3k planned", () => {
    expect(pickFigures(pick)).toMatchObject({ all: 5, closed: 0, blocked: 0, notPosted: 5, planned: true });
    const card = renderToStaticMarkup(<Picker projects={[pick]} missing={false} base="/studio/insights" what="Insights" />);
    expect(card).toContain("0 of 5 done · 5 not posted yet"); expect(card).toContain("£3k");
  });

  it("leads with what matters now, from the same rows as the sections, with posting's fee said apart", () => {
    const h = headlines({ code: "P-1", interest: none, plans: [plan] });
    expect(h.map((x) => x.text)).toEqual([
      "Pantara AI can make 2 of these jobs now.",
      "3 jobs left to post: £3,000, plus a £360 fee.",
      "1 similar job open on the Market.",
    ]);
    expect(headlines({ code: "P-1", interest: none, plans: [] })).toEqual([]);
  });

  it("says its price line is about jobs still to post, so it never reads as Findings' count of posted jobs (QA 2026-12-12 #41)", () => {
    const priced = { ...plan, readings: { ...plan.readings!, prices: [{ seq: 1, title: "A", fieldId: "DE", currency: "GBP", plan: "300", suggested: "100", n: 4, pct: 200 }, { seq: 2, title: "B", fieldId: "DE", currency: "GBP", plan: "50", suggested: "100", n: 4, pct: -50 }] } } as PlanReading;
    expect(headlines({ code: "P-1", interest: none, plans: [priced] }).map((x) => x.text)).toContain("1 job still to post priced above the suggested price, 1 below.");
  });
  it("draws the card's figures and the headlines, or says there is nothing to report", () => {
    const html = renderToStaticMarkup(<InsightsTop figures={[{ label: "Jobs", value: "5", sub: "5 not posted yet" }, { label: "Planned", value: "£3k", sub: "for the work, before the fee" }]} headlines={headlines({ code: "P-1", interest: none, plans: [plan] })} />);
    expect(html).toContain("What matters now"); expect(html).toContain("5 not posted yet"); expect(html).toContain("can make 2 of these jobs now");
    expect(renderToStaticMarkup(<InsightsTop figures={[]} headlines={[]} />)).toContain("Nothing to report yet");
  });
});
