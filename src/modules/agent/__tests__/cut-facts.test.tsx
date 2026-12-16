// The cut card in key elements (call 2026-11-07): the server's money lines become chips; the answers it rests on and an unsaid budget are left
// to the conversation (user 2026-11-24: "what it rests on is redundant, remove it").
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }), usePathname: () => "/studio" }));

import { ACT_TOOLS } from "../catalogue";
import { CutFacts } from "../ui/ProposalCard";
import type { Actor } from "@/core/session";

const actor = { settings: { currency: "GBP" } } as unknown as Actor;
const cut = ACT_TOOLS.find((t) => t.name === "studio_decompose")!;
const brief = [{ q: "What cuisine?", a: "Thai", state: "answered" }, { q: "How many seats?", a: "", state: "unknown" }];
const linesOf = async (input: Record<string, unknown>) => (await cut.card(input, actor)).lines;
const chips = (h: string) => [...(/aria-label="Money">(.*?)<\/ul>/.exec(h)?.[1] ?? "").matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((m) => m[1]);

describe("the cut card's facts", () => {
  it("shows the budget and the raise the server wrote as chips, and neither the objective, the open questions nor the answers again (call 2026-11-24; user 2026-11-26)", async () => {
    const lines = await linesOf({ objective: "Open a Thai bistro", budget: 50000, raise: 20000, __brief: brief });
    const h = renderToStaticMarkup(<CutFacts lines={lines} />);
    expect(h).not.toContain("Open a Thai bistro");
    expect(chips(h)).toHaveLength(2);
    expect(chips(h)[0]).toMatch(/^Budget: /); expect(chips(h)[1]).toMatch(/^To raise: /);
    expect(h).not.toContain("What it rests on");
    expect(h).not.toContain("left open");
    expect(h).not.toContain("What cuisine? Thai"); // the member's own message shows the answers
  });

  it("an unsaid budget says nothing", async () => {
    const h = renderToStaticMarkup(<CutFacts lines={await linesOf({ objective: "Paint a shop" })} />);
    expect(chips(h)).toEqual([]);
    expect(h).not.toContain("not said");
    expect(h).not.toContain("What it rests on");
  });

  it("a budget said in another currency is shown in it, a floor too (QA 2026-12-12 #49)", async () => {
    expect(chips(renderToStaticMarkup(<CutFacts lines={await linesOf({ objective: "A shop in Pune", __budgetOver: 800_000, __budgetOverCurrency: "INR" })} />))).toEqual(["Budget: over INR 800,000"]);
    expect(chips(renderToStaticMarkup(<CutFacts lines={await linesOf({ objective: "A shop in Pune", budget: 800_000, budgetCurrency: "INR" })} />))[0]).toMatch(/^Budget: INR 800,000/);
  });
  it("a budget picked as Over £X is said as that floor (2026-11-25)", async () => {
    const h = renderToStaticMarkup(<CutFacts lines={await linesOf({ objective: "A restaurant in London", __budgetOver: 1_000_000, __brief: brief })} />);
    expect(chips(h)).toEqual(["Budget: over £1,000,000"]);
    expect(h).not.toContain("What it rests on");
  });

  it("the plan's own lines sit under Pantara AI notes (21 Nov call 01:08:33)", async () => {
    const h = renderToStaticMarkup(<CutFacts lines={["Open a Thai bistro", "1 question left open"]} />);
    expect(h).toContain("Pantara AI notes");
    expect(renderToStaticMarkup(<CutFacts lines={["Paint a shop"]} />)).not.toContain("Pantara AI notes");
  });
});

describe("the done cut card's key figures (client call 2026-11-26, 06:45)", () => {
  it("keeps the count and the figures sentence, even with a sum in pence, and drops the plan's reasons", async () => {
    const { cutSays } = await import("../ui/ProposalCard");
    expect(cutSays("Cut into 12 jobs from the model. Key figures: Pantara AI makes 4 of them, the Market work comes to about £12,400, more than your budget of £9,999.50, about 9 weeks end to end. A café needs a fit-out first."))
      .toBe("Cut into 12 jobs from the model. Key figures: Pantara AI makes 4 of them, the Market work comes to about £12,400, more than your budget of £9,999.50, about 9 weeks end to end.");
    expect(cutSays("Cut into 2 jobs from the model. A café needs a fit-out first.")).toBe("Cut into 2 jobs from the model.");
    expect(cutSays("Cut into 1 job from jev 0.1. About 2 weeks of design come first.")).toBe("Cut into 1 job from jev 0.1."); // a reason is never read as a figure (review of #65)
  });

  // @spec Checklist 28 · the numbers must match the project page exactly: no total is kept in the cut's sentence, it moves with the plan
  it("keyFigures says Pantara AI's rows and the weeks along the chain, and no money figure that could go stale", async () => {
    const { keyFigures } = await import("@/modules/studio/acts/plan");
    const row = (seq: number, o: Record<string, unknown>) => ({ seq, title: `Job ${seq}`, fieldId: "FE", currency: "GBP", price: null, dependsOn: [], weeks: 2, ...o }) as never;
    const est = { rows: [row(1, { price: 400000n }), row(2, { by: "ai", ai: { kind: "website", what: null, aiHours: null, marketWeeks: 3 }, dependsOn: [1] })], estimate: { cost: {}, weeks: null, thinRows: [], priced: {} } };
    const s = keyFigures(est);
    expect(s).toMatch(/^ Key figures: Pantara AI makes 1 of them, about \d+ weeks? .*end to end\.$/);
    expect(s).not.toMatch(/£/);
    expect(keyFigures(est, { minor: 10000n, currency: "GBP" })).toContain("the jobs come to more than your budget of £100");
    expect(keyFigures({ rows: [], estimate: est.estimate })).toBe("");
  });
});
