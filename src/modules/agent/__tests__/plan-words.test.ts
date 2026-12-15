// A project with nothing posted yet is said from its plan (live e2e 2026-11-28): "This project has no jobs yet" sat beside eight planned jobs.
import { describe, it, expect } from "vitest";
import { planWords } from "../loop";

const row = (price: string | null, by: string, posted = false) => ({ seq: 1, title: "x", price, posted, by });
describe("a project's plan in words, with no model", () => {
  it("says how many jobs the plan has, what they come to and who makes them", () => {
    // @spec design/34 cycle 2
    const text = JSON.stringify({ jobs: [], plans: [{ rows: [row("600.00", "market"), row("800.00", "market"), row(null, "Pantara AI"), row("300.00", "Pantara AI", true)] }] });
    expect(planWords(text, "GBP")).toBe("Nothing is posted yet. The plan has 3 jobs, about £1,400 in all: Pantara AI makes 1, the other 2 go to the Market. Post the ones you are ready for from the map.");
  });
  it("with no plan, says so and offers to plan it", () => {
    expect(planWords(JSON.stringify({ jobs: [] }))).toMatch(/^Nothing is planned or posted here yet/);
    expect(planWords("This project has no jobs yet.")).toBe("Nothing is posted here yet.");
  });
});
