// The standard pieces on a project (client call 2026-11-24, 01:22:35): those it lacks are greyed with Add; those it has are not shown.
import { describe, it, expect, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }) }));
import { renderToStaticMarkup } from "react-dom/server";
import { StandardPieces, missingPieces, STANDARD_PIECES } from "../ui/StandardPieces";

describe("standard pieces", () => {
  it("finds what a project already has by its bricks, offers the rest with Add, and hides itself when nothing is missing", () => {
    // @spec design/calls/2026-11-24 01:22:35 · standard pieces greyed with Add
    const titles = ["Logo and brand guide", "Landing page for the launch", "Smart contract audit"];
    expect(missingPieces(titles).map((p) => p.key)).toEqual(["company", "legal", "money"]);
    const html = renderToStaticMarkup(<StandardPieces projectId="p-1" titles={titles} />);
    expect(html).toContain("Every business needs these");
    expect(html).toContain('aria-label="Add Company set-up"'); expect(html).not.toContain('aria-label="Add Branding"');
    expect(html).toContain('aria-label="We have Legal and compliance already"');
    expect(renderToStaticMarkup(<StandardPieces projectId="p-1" titles={STANDARD_PIECES.map((p) => p.title)} />)).toBe("");
  });
});
