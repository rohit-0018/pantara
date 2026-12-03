// A row Pantara AI makes is paid in credits: a money price saved on it (prod 2026-12-01: £232,342 on "Healthy Beans coffee shop website",
// filled from the Design median while the row was misread as a market build) is never drawn; a market row still shows its price.
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { BrickHead, type BrickData } from "../ui/BrickParts";

const row = (o: Partial<BrickData> = {}): BrickData => ({ seq: 1, title: "Healthy Beans coffee shop website", price: 23234200n, currency: "GBP", fieldId: "DS", criteria: [], ...o } as BrickData);

describe("a brick's price", () => {
  it("is credits on a row Pantara AI makes, whatever money price it carries", () => {
    const html = renderToStaticMarkup(<details><BrickHead r={row({ ai: { can: true, mode: "full", what: null, by: "ai", aiHours: null, marketWeeks: null, credits: 25, quoted: true } as never })} after={[]} /></details>);
    expect(html).not.toContain("232,342");
    expect(html).toContain("25 credits");
  });
  it("is money on a market row", () => {
    const html = renderToStaticMarkup(<details><BrickHead r={row({ price: 120000n })} after={[]} /></details>);
    expect(html).toContain("£1,200");
  });
  it("a made piece says Made and one being made says so, never Starts now (owner 2026-12-03)", () => {
    const ai = (state: "running" | "done") => ({ can: true, mode: "full", what: null, by: "ai", aiHours: null, marketWeeks: null, credits: 25, quoted: true, work: { id: "w", state, href: "/studio" } }) as never;
    expect(renderToStaticMarkup(<details><BrickHead r={row({ ai: ai("done") })} after={[]} /></details>)).toContain("Made");
    expect(renderToStaticMarkup(<details><BrickHead r={row({ ai: ai("running") })} after={[]} /></details>)).toContain("Being made");
    expect(renderToStaticMarkup(<details><BrickHead r={row({ ai: ai("done") })} after={[]} /></details>)).not.toContain("Starts now");
  });
});
