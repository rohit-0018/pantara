// @spec client call 2026-12-07 · Project UI: shared prompts and files proposed to preserve project context
// The brief's instructions on the project page (0134): read under the brief with who sees them, and edited in their own form under Edit brief.
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }) }));
vi.mock("@/app/_actions/projects", () => ({
  editVentureBriefAction: async () => ({ ok: true }), decideVentureBriefAction: async () => ({ ok: true }),
  fillVentureBriefAction: async () => ({ ok: true }), setProjectInstructionsAction: async () => ({ ok: true }),
}));
import { VentureBrief } from "../ui/VentureBrief";
import type { VentureBrief as Data } from "../venture";

const brief = (instructions: string | null): Data => ({ what: "A budgeting app.", audience: null, positioning: null, brandName: null, voice: null, decisions: [], links: [], shared: [], updatedAt: null, instructions });
const draw = (b: Data, canEdit = true) => renderToStaticMarkup(<VentureBrief projectId="00000000-0000-7000-8000-000000000001" brief={b} proposals={[]} objective={null} canEdit={canEdit} gate={() => ({ ok: true })} />);

describe("instructions on the venture brief", () => {
  it("shows what is set with who sees it, and the form keeps it, capped at 2,000 characters, beside the brief's own form", () => {
    const html = draw(brief("Write in UK English."));
    expect(html).toContain("Instructions for Pantara AI · only your company sees these");
    expect(html).toContain("Write in UK English.</p>");
    expect(html).toMatch(/<textarea name="instructions"[^>]*maxLength="2000"[^>]*>Write in UK English\.<\/textarea>/);
    expect(html).toContain("Save instructions");
    expect(html).toContain("Save brief");
  });

  it("says nothing of them when none are set", () => {
    expect(draw(brief(null))).not.toContain("only your company sees these");
  });
});
