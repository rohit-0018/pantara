// @spec client call 2026-11-24 · E6 (01:17:01): research is offered before the first cut, never spent silently.
import { describe, it, expect } from "vitest";
import { systemFor, RESEARCH_LINE } from "../loop";
import { withResearch } from "../catalogue";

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

  it("adds the research question itself to a first round about an unsure or thin brief, once, never to a later round", () => {
    const qs = [{ q: "What kind of food business?", options: ["Cafe", "Bakery"], multi: false }];
    const research = (r: unknown) => (r as { q: string }[]).filter((x) => /research/i.test(x.q)).length;
    expect(research(withResearch(qs, [], ["I want to start something in food in London, but I'm not sure what yet."]))).toBe(1);
    expect(research(withResearch(qs, [], ["Open a cafe"]))).toBe(1);
    expect(research(withResearch(qs, [], ["Make a website for my coffee brand"]))).toBe(0); // one piece is made, not cut
    expect(research(withResearch(qs, [], ["Open a 30-seat cafe in Shoreditch with a full kitchen, budget £60k, opening in March next year"]))).toBe(0);
    expect(research(withResearch(qs, [{ role: "assistant", parts: [{ type: "ask" }] }], ["Open a cafe"]))).toBe(0);
    expect(research(withResearch([{ q: "Do you want me to design the logo now, or plan the whole launch?", options: ["Logo now", "Plan"], multi: false }], [], ["logo"]))).toBe(0);
  });
});
