// The owner's own job on the Studio board (Checklist 23; live check 2026-12-14: the board showed "£250 estimate" on "Open a business bank
// account"): it says Yours to do, never a price.
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { BrickHead, type BrickData } from "../ui/BrickParts";

const row = (o: Partial<BrickData> = {}): BrickData => ({ seq: 2, title: "Open a business bank account", price: 25000n, currency: "GBP", fieldId: "GN", criteria: [], priceFrom: "estimate", ...o } as BrickData);

describe("a \"You\" job on the board", () => {
  it("says Yours to do and never posted, with no price even when one is stored", () => {
    const html = renderToStaticMarkup(<details><BrickHead r={row({ yours: { done: false, ready: [], links: [] } })} after={[]} /></details>);
    expect(html).toContain("Yours to do");
    expect(html).toContain("Never posted");
    expect(html).not.toContain("£250");
  });
  it("says Done by you once marked", () => {
    expect(renderToStaticMarkup(<details><BrickHead r={row({ yours: { done: true, ready: [], links: [] } })} after={[]} /></details>)).toContain("Done by you");
  });
});
