// The cut card in key elements (call 2026-11-07): the server's money lines become chips, every other line folds under the answers (review 2026-11-17).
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
  it("shows the budget and the raise the server wrote as chips, and says how many questions the plan will assume, without echoing the answers (call 2026-11-24)", async () => {
    const lines = await linesOf({ objective: "Open a Thai bistro", budget: 50000, raise: 20000, __brief: brief });
    const h = renderToStaticMarkup(<CutFacts lines={lines} />);
    expect(h).toContain("Open a Thai bistro");
    expect(chips(h)).toHaveLength(2);
    expect(chips(h)[0]).toMatch(/^Budget: /); expect(chips(h)[1]).toMatch(/^To raise: /);
    expect(h).toContain("1 question left open: the plan will assume it and list what it assumed");
    expect(h).not.toContain("What cuisine? Thai"); // the member's own message shows the answers
  });

  it("an unsaid budget is a chip too, and no answers means no fold", async () => {
    const h = renderToStaticMarkup(<CutFacts lines={await linesOf({ objective: "Paint a shop" })} />);
    expect(chips(h)).toEqual(["Budget: not said"]);
    expect(h).not.toContain("What it rests on");
  });

  it("a budget picked as Over £X is said as that floor, and the open-questions line is said plainly, not as \"1 answer\" (2026-11-25)", async () => {
    const h = renderToStaticMarkup(<CutFacts lines={await linesOf({ objective: "A restaurant in London", __budgetOver: 1_000_000, __brief: brief })} />);
    expect(chips(h)).toEqual(["Budget: over £1,000,000"]);
    expect(h).not.toContain("What it rests on");
    expect(h).toContain("1 question left open");
  });
});
