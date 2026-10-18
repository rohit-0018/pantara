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
});
