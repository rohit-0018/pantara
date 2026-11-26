// @spec client call 2026-11-24 · E6 (01:17:01): research is offered before the first cut, never spent silently.
import { describe, it, expect } from "vitest";
import { systemFor, RESEARCH_LINE } from "../loop";

const actor = { companyName: "Bean" } as Parameters<typeof systemFor>[0];

describe("the research offer", () => {
  it("asks before spending on research for a new objective, in the ask_member round", () => {
    expect(systemFor(actor, [])).toContain(RESEARCH_LINE);
    expect(RESEARCH_LINE).toMatch(/Want me to research this first\? It costs/);
    expect(RESEARCH_LINE).toMatch(/never research or spend credits silently/);
    expect(RESEARCH_LINE).toMatch(/ask_member/);
  });

  it("is not offered once a plan exists, or in a project's or a job's conversation", () => {
    expect(systemFor(actor, ["p"])).not.toContain(RESEARCH_LINE);
    expect(systemFor(actor, [], { id: "pr", code: "P-1", title: "Cafe" })).not.toContain(RESEARCH_LINE);
    expect(systemFor(actor, [], null, { id: "j", code: "J-1", title: "Logo" })).not.toContain(RESEARCH_LINE);
  });
});
