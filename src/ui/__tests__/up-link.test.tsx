import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { Up } from "../UpLink";

let path = "/seo/site", up: Up | null = null;
vi.mock("next/navigation", () => ({ usePathname: () => path, useRouter: () => ({ push: () => {}, refresh: () => {} }) }));
vi.mock("../UpLink", () => ({ useUp: () => up }));

import { PlaceCrumb } from "../RailNav";

const names = { "/seo": "Business analytics", "/seo/site": "SEO & GEO", "/studio": "Studio" };

describe("the parent a page sets in the top bar (user 2026-11-16)", () => {
  it("wins over the route's own parent on its page, and is a breadcrumb link named as the way up", () => {
    expect(renderToStaticMarkup(<PlaceCrumb names={names} />)).toMatch(/href="\/seo"/);
    up = { path: "/seo/site", href: "/projects/P-X", label: "P-X" };
    const html = renderToStaticMarkup(<PlaceCrumb names={names} />);
    expect(html).toMatch(/^<nav aria-label="Breadcrumb"/);
    expect(html).toMatch(/<a aria-label="Up to P-X"[^>]*href="\/projects\/P-X">P-X<\/a>/);
    expect(html).not.toContain('href="/seo"');
  });

  it("is ignored on any other page, where it was left behind", () => {
    up = { path: "/seo/site", href: "/projects/P-X", label: "P-X" };
    path = "/studio";
    expect(renderToStaticMarkup(<PlaceCrumb names={names} />)).not.toContain("P-X");
  });
});
