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
  it("shows the budget and the raise the server wrote as chips, says how many questions the plan will assume, and no fold of the answers (call 2026-11-24)", async () => {
    const lines = await linesOf({ objective: "Open a Thai bistro", budget: 50000, raise: 20000, __brief: brief });
    const h = renderToStaticMarkup(<CutFacts lines={lines} />);
    expect(h).toContain("Open a Thai bistro");
    expect(chips(h)).toHaveLength(2);
    expect(chips(h)[0]).toMatch(/^Budget: /); expect(chips(h)[1]).toMatch(/^To raise: /);
    expect(h).not.toContain("What it rests on");
    expect(h).toContain("1 question left open: the plan will assume it and list what it assumed");
    expect(h).not.toContain("What cuisine? Thai"); // the member's own message shows the answers
  });

  it("an unsaid budget says nothing", async () => {
    const h = renderToStaticMarkup(<CutFacts lines={await linesOf({ objective: "Paint a shop" })} />);
    expect(chips(h)).toEqual([]);
    expect(h).not.toContain("not said");
    expect(h).not.toContain("What it rests on");
  });

  it("a budget picked as Over £X is said as that floor, and the open-questions line is said plainly, not as \"1 answer\" (2026-11-25)", async () => {
    const h = renderToStaticMarkup(<CutFacts lines={await linesOf({ objective: "A restaurant in London", __budgetOver: 1_000_000, __brief: brief })} />);
    expect(chips(h)).toEqual(["Budget: over £1,000,000"]);
    expect(h).not.toContain("What it rests on");
    expect(h).toContain("1 question left open");
  });

  it("the plan's own lines sit under Pantara AI notes (21 Nov call 01:08:33)", async () => {
    const h = renderToStaticMarkup(<CutFacts lines={await linesOf({ objective: "Open a Thai bistro", __brief: brief })} />);
    expect(h).toContain("Pantara AI notes");
    expect(renderToStaticMarkup(<CutFacts lines={["Paint a shop"]} />)).not.toContain("Pantara AI notes");
  });
});
