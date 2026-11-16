import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

let path = "/ops";
vi.mock("next/navigation", () => ({ usePathname: () => path, useRouter: () => ({ push: () => {}, refresh: () => {} }) }));

import { PlaceCrumb } from "../RailNav";

describe("the place crumb above an operator page (26 C-29)", () => {
  it("names /ops to an operator only; a member's 404 carries no 'Operator overview'", () => {
    const names = { "/ops": "Operator overview", "/market": "Market" };
    expect(renderToStaticMarkup(<PlaceCrumb names={names} />)).toBe("");
    expect(renderToStaticMarkup(<PlaceCrumb names={names} operator />)).toContain("Operator overview");
    path = "/ops/faults"; expect(renderToStaticMarkup(<PlaceCrumb names={names} />)).toBe("");
    path = "/market"; expect(renderToStaticMarkup(<PlaceCrumb names={names} />)).toContain("Market");
  });
  it("names the parent before the page as a link when the parent is a page of its own, and none for a top-level page", () => {
    const names = { "/seo": "Business analytics", "/seo/site": "SEO & GEO", "/market": "Market" };
    path = "/seo/site"; const html = renderToStaticMarkup(<PlaceCrumb names={names} />);
    expect(html).toMatch(/href="\/seo"[^>]*>Business analytics<\/a>/); expect(html).toContain("SEO &amp; GEO");
    path = "/market"; expect(renderToStaticMarkup(<PlaceCrumb names={names} />)).not.toContain("<a");
    path = "/studio/x/ai/y"; expect(renderToStaticMarkup(<PlaceCrumb names={{ "/studio": "Studio" }} />)).not.toContain('href="/studio/x/ai"'); // never a guessed path
  });
});
