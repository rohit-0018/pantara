// @spec QA 15 Dec Q15-17 · 16 Dec M-2 · the plan page counts no You job among those to post or price
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PlanRail } from "../ui/PlanRail";

const brick = (seq: number, more: object) => ({ seq, title: `Job ${seq}`, price: null, currency: "GBP", fieldId: "GN", fieldName: "General", postedJobId: null, ...more });

describe("the plan page's Ready to post", () => {
  it("leaves the owner's own jobs out of what is to post and to price", () => {
    const board = { planId: "p", state: "draft", budget: null, posted: 0, total: 3, unpriced: [], bricks: [brick(1, { price: "100000" }), brick(2, { yours: { done: false, ready: [], links: [] } }), brick(3, { yours: { done: false, ready: [], links: [] } })] };
    const html = renderToStaticMarkup(<PlanRail board={board as never} studioHref="/studio" />);
    expect(html).toContain("of 1");
    expect(html).not.toMatch(/jobs? to price/);
  });
});
