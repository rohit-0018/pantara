// @spec design/31 G15 · tool lines in plain words, no raw tool names while a turn runs
import { describe, it, expect } from "vitest";
import { LINE, LOOKED } from "../loop";

const JARGON = /Ponder|Cogitat|Rumina|Musing|Tinker|_/;

describe("waiting words", () => {
  it("every tool line is plain, the project read keeps its words, and an unnamed read never shows its tool name", () => {
    for (const f of Object.values(LINE)) for (const n of [0, 3]) expect(f(n)).not.toMatch(JARGON);
    expect(LINE.studio_project!(1)).toBe("read the project");
    for (const t of ["studio_project", "ai_visibility", "my_network", "find_investors", "draft_message"]) expect(LINE[t]).toBeDefined();
    expect(LOOKED()).toBe("looked something up");
  });
});
