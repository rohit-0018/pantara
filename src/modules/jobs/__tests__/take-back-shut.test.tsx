import { describe, it, expect, vi } from "vitest";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {} }), usePathname: () => "/jobs/J-AAAAAAA" }));
import { renderToStaticMarkup } from "react-dom/server";
import type { Actor } from "@/core/session";
import { JobControls, type ControlJob } from "../ui/JobControls";

const actor = { personId: "p", companyId: "poster", role: "owner", email: "a@b.c", settings: { timezone: "Europe/London", dateFormat: "D MMM YYYY", timeFormat: "24h" } } as unknown as Actor;
const job = (hoursOver: number): ControlJob => ({ id: "j", code: "J-AAAAAAA", state: "accepted", company_id: "poster", holder_company_id: "holder", price: 1000n, currency: "GBP", deadline: new Date(Date.now() - hoursOver * 3600_000) });

describe("an overdue job shows Take it back shut, with when it opens (walkthrough 2026-10-24 J19)", () => {
  it("inside the grace the button is there, disabled, and says the minute it opens", () => {
    const html = renderToStaticMarkup(<JobControls job={job(6)} actor={actor} />);
    expect(html).toMatch(/<button[^>]*disabled[^>]*>Take it back<\/button>/);
    expect(html).toContain("3 days after the deadline");
  });
  it("before the deadline there is nothing to take back", () => {
    expect(renderToStaticMarkup(<JobControls job={job(-6)} actor={actor} />)).not.toContain("Take it back");
  });
  it("a taken job offers Cancel the job and Cancel together to the poster, Agree to cancel once the holder asked (Take-Rate §5.9)", () => {
    const html = renderToStaticMarkup(<JobControls job={job(-6)} actor={actor} />);
    expect(html).toContain("Cancel the job"); expect(html).toContain("Ask to cancel together");
    expect(renderToStaticMarkup(<JobControls job={{ ...job(-6), cancel_asked_by: "holder" }} actor={actor} />)).toContain("Agree to cancel");
    expect(renderToStaticMarkup(<JobControls job={{ ...job(-6), cancel_asked_by: "poster" }} actor={actor} />)).toContain("You asked to cancel together");
  });
});
