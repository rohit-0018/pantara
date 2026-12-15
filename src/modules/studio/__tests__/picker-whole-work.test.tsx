// The analytics and Insights project picker counts the whole work, as the project page does (design/35 cycles 1-2; deep check 2026-11-28:
// it said "No jobs yet · Not priced" for planned projects).
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/link", () => ({ default: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => <a href={href} className={className}>{children}</a> }));
import { Picker } from "../ui/analytics/Picker";
import type { AnalyticsPick } from "../analytics-queries";

const pick = (over: Partial<AnalyticsPick>): AnalyticsPick => ({ id: "00000000-0000-7000-8000-000000000001", code: "P-RJAAAA1", title: "Open a coffee shop", hue: "#ff9159", total: 0, done: 0, blocked: 0, links: [], cost: [], plan: null, ...over } as AnalyticsPick);

describe("the project picker", () => {
  it("a planned project shows its planned work and worth; one with nothing says so", () => {
    // @spec design/35 cycles 1-2
    const html = renderToStaticMarkup(<Picker missing={false} projects={[pick({ plan: { toPost: 5, yoursDone: 0, yours: 0, capital: 0, ai: { total: 2, made: 1, making: 0 }, planned: [{ currency: "GBP", minor: 1_700_00n }] } }), pick({ id: "00000000-0000-7000-8000-000000000002", title: "Empty" })]} />);
    expect(html).toContain("1 of 7 done · 7 not posted yet");
    expect(html).toContain("planned");
    expect(html).not.toContain("No jobs yet");
    expect(html).toContain("Nothing planned yet");
  });
  it("counts the owner's done jobs as done work (QA 2026-12-14 A)", () => {
    const html = renderToStaticMarkup(<Picker missing={false} projects={[pick({ plan: { toPost: 5, yoursDone: 1, yours: 0, capital: 0, ai: { total: 2, made: 1, making: 0 }, planned: [{ currency: "GBP", minor: 1_700_00n }] } })]} />);
    expect(html).toContain("2 of 8 done");
  });
});
