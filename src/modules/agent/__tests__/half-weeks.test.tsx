// @spec UX walk 2026-12-08 · weeks are shown to the nearest half; the sums under them are not rounded
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { PlanCard } from "@/core/agent/turns";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/studio", () => ({ setByAction: async () => ({ ok: true }) }));
vi.mock("@/modules/studio/insights", () => ({ readingsFor: async () => ({ prices: [], network: [], cost: [], unpriced: 0 }) }));

import { halfWeeks } from "@/core/when";
import { AiSwitch } from "../ui/board/AiSwitch";
import { PlanInsights } from "../ui/board/PlanInsights";

const ai = (marketWeeks: number | null) => ({ can: true, mode: "full" as const, what: null, by: "market" as const, aiHours: null, marketWeeks, work: null });
const brick = (seq: number, w: number) => ({ seq, planId: "p", title: `Job ${seq}`, ai: ai(w) }) as unknown as PlanCard;

describe("weeks to the nearest half", () => {
  it("rounds positive weeks to a half, never below half a week, and leaves 0 and null alone", () => {
    expect([2.5714285714285716, 2.8, 1.2, 0.1, 0, null].map(halfWeeks)).toEqual([2.5, 3, 1, 0.5, 0, null]);
  });
  it("the AI switch shows the settled median rounded", () => {
    const html = renderToStaticMarkup(<AiSwitch bare ai={ai(2.5714285714285716)} seq={1} planId="p" />);
    expect(html).toContain("≈ 2.5 wk on the market");
    expect(html).not.toContain("2.57");
  });
  it("Insights rounds each row and adds the unrounded weeks", async () => {
    const html = renderToStaticMarkup(await PlanInsights({ bricks: [brick(1, 1.2), brick(2, 1.2), brick(3, 1.2)], inHouse: new Set(), premium: true, insights: [] }));
    expect(html).toContain("≈ 1 wk");
    expect(html).not.toContain("1.2 wk");
    expect(html).toContain("about 4 wk"); // 3.6 summed, not 3 from rounded rows
  });
});
