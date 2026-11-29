// The test row's gate on its brick (client feedback 2026-11-29, "kill gates").
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, refresh: () => {}, replace: () => {} }), usePathname: () => "/studio" }));
vi.mock("@/app/_actions/studio", () => ({ decideGateAction: async () => ({ ok: true, says: "" }) }));
import { GateBlock } from "../ui/board/GateBlock";

const gate = { measure: "Sign-ups from the landing page", pass: "at least 40 from 1,000 visitors" };

describe("gate on a brick", () => {
  it("says what is counted, the figure that says go and how many jobs wait; the owner gets both answers", () => {
    const html = renderToStaticMarkup(<GateBlock gate={gate} seq={1} planId="p" unlocks={2} />);
    expect(html).toContain("Test before spending · 2 jobs wait on it");
    expect(html).toContain("Sign-ups from the landing page");
    expect(html).toContain("passes at at least 40 from 1,000 visitors");
    expect(html).toContain("It passed"); expect(html).toContain("It did not pass");
  });
  it("shows a reader the gate without the buttons, and a recorded result in words", () => {
    const html = renderToStaticMarkup(<GateBlock gate={{ ...gate, result: "failed" }} seq={1} unlocks={1} />);
    expect(html).not.toContain("It passed");
    expect(html).toContain("Did not pass: the jobs after it stay closed");
  });
  it("offers only the other answer once one is recorded", () => {
    const html = renderToStaticMarkup(<GateBlock gate={{ ...gate, result: "passed" }} seq={1} planId="p" unlocks={1} />);
    expect(html).not.toContain(">It passed<"); expect(html).toContain("It did not pass");
  });
});
