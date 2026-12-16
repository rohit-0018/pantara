// The project head names the project and leaves its objective to Edit details (the user, 2026-12-01: the line under the name removed).
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ usePathname: () => "/projects/P-X", useRouter: () => ({ push: () => {}, refresh: () => {} }), useSearchParams: () => new URLSearchParams() }));

import { ProjectHead } from "../ui/ProjectHead";
import type { ProjectView } from "../project-queries";

const head = (title: string, objective: string) => renderToStaticMarkup(<ProjectHead canAsk={false} now={{ unpriced: 0, failed: 0, ai: 0, making: 0, made: 0, waiting: 0, yours: 0, confirm: 0, rules: 0, market: 0, readyToPost: 0, done: 0, all: 0, closed: 0, stopped: 0 }} p={{
  id: "p1", code: "P-X", title, objective, state: "open", company_name: "Harbor", company_handle: "harbor", company_face: null, isOwner: false,
  figures: { total: 0, closed: 0 }, totals: { cost: {}, committed: {}, remaining: {} }, upfront: {},
} as unknown as ProjectView} />);

describe("the project head", () => {
  it("shows the title and not the objective under it", () => {
    const title = "Open a 40-seat Thai bistro in Leeds with a kitchen fit";
    const h = head(title, `${title}-out, a bar, signage and a soft launch for the neighbourhood.`);
    expect(h).toContain(title);
    expect(h).not.toContain("a soft launch for the neighbourhood");
  });
});
