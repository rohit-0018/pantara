import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Chain, ChainLegend } from "../ui/chain";

describe("the chain draws an ended step (walkthrough 2026-10-23 R5: a withdrawn step failed the project page)", () => {
  it("a chain with an ended step renders, and the legend names it only when there is one", () => {
    const html = renderToStaticMarkup(<Chain segments={[{ code: "J-A", title: "A", link: "open", mine: false }, { code: "J-B", title: "B", link: "ended", mine: false }]} />);
    expect(html).toContain("J-B · B · ended");
    expect(renderToStaticMarkup(<ChainLegend counts={{ done: 0, running: 0, open: 1, blocked: 0, ended: 1 }} />)).toContain("ended");
    expect(renderToStaticMarkup(<ChainLegend counts={{ done: 0, running: 0, open: 1, blocked: 0, ended: 0 }} />)).not.toContain("ended");
  });
});
