// @spec design/31 G15 · tool lines in plain words, no raw tool names while a turn runs
import { describe, it, expect } from "vitest";
import { LINE, LOOKED, lineOf } from "../loop";

const JARGON = /Ponder|Cogitat|Rumina|Musing|Tinker|_/;

describe("waiting words", () => {
  it("every tool line is plain, the project read keeps its words, and an unnamed read never shows its tool name", () => {
    for (const f of Object.values(LINE)) for (const n of [0, 3]) expect(f(n)).not.toMatch(JARGON);
    expect(LINE.studio_project!(1)).toBe("read the project");
    for (const t of ["studio_project", "ai_visibility", "my_network", "find_investors", "draft_message", "my_jobs", "my_deliveries", "market_prices", "compare_periods"]) expect(LINE[t]).toBeDefined();
    expect(LOOKED()).toBe("looked something up");
  });
  it("a read line never says fewer rows than the answer counted (QA 2026-12-12 #50)", () => {
    expect(lineOf("my_jobs", { rows: 127, counted: { n: 232 } })).toBe("read 232 jobs posted, 127 ongoing");
    expect(lineOf("my_jobs", { rows: 3 })).toBe("read 3 ongoing jobs");
    expect(lineOf("my_jobs", { rows: 5, counted: { n: 5 } })).toBe("read 5 ongoing jobs");
    expect(lineOf("my_deliveries", { rows: 4 })).toBe("read 4 confirmed deliveries");
  });
});
