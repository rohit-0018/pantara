// The project head shows what the objective says beyond the title; a title cut mid-word hands the whole word on (review 2026-11-17).
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/projects/P-X", useRouter: () => ({ push: () => {}, refresh: () => {} }), useSearchParams: () => new URLSearchParams() }));

import { ProjectHead } from "../ui/ProjectHead";
import type { ProjectView } from "../project-queries";

const head = (title: string, objective: string) => renderToStaticMarkup(<ProjectHead canAsk={false} p={{
  id: "p1", code: "P-X", title, objective, state: "open", company_name: "Harbor", company_handle: "harbor", company_face: null, isOwner: false,
  figures: { total: 0, closed: 0 }, totals: { cost: {}, committed: {}, remaining: {} }, upfront: {},
} as unknown as ProjectView} />);
const about = (h: string) => /max-w-\[78ch\]"><div[^>]*><p[^>]*>([^<]*)</.exec(h)?.[1] ?? "";

describe("the project head's line beyond the title", () => {
  it("starts at the word the title was cut inside, not halfway through it", () => {
    const title = "Open a 40-seat Thai bistro in Leeds with a kitchen fit";
    const h = head(title, `${title}-out, a bar, signage and a soft launch for the neighbourhood.`);
    expect(about(h)).toBe("fit-out, a bar, signage and a soft launch for the neighbourhood.");
  });

  it("shows the whole objective when the cut word has no space before it", () => {
    const objective = `${"x".repeat(60)} and then the rest of the brief, in plain words`;
    expect(about(head("x".repeat(50), objective))).toBe(objective);
  });
});
