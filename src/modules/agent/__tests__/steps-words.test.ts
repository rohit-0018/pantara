// @spec call 2026-12-07 · plain waiting words: no jargon verbs, no raw tool names while a turn runs
import { describe, it, expect } from "vitest";
import { workWords, WORKING_LINES } from "../ui/steps";
import { LINE, LOOKED } from "../loop";

const JARGON = /Ponder|Cogitat|Rumina|Musing|Tinker|_/;

describe("waiting words", () => {
  it("every word a turn rotates through is plain", () => {
    const all = [workWords(null), workWords(WORKING_LINES.cut), workWords(WORKING_LINES.ai), workWords(WORKING_LINES.edit)].flatMap((w) => w.words);
    for (const w of all) expect(w).not.toMatch(JARGON);
    expect(workWords(WORKING_LINES.cut).words).toContain("Breaking it into jobs");
    expect(workWords(WORKING_LINES.ai)).toMatchObject({ task: true });
    expect(workWords(WORKING_LINES.ai).words.length).toBeGreaterThan(1);
  });
  it("every tool line is plain, the project read keeps its words, and an unnamed read never shows its tool name", () => {
    for (const f of Object.values(LINE)) for (const n of [0, 3]) expect(f(n)).not.toMatch(JARGON);
    expect(LINE.studio_project!(1)).toBe("read the project");
    for (const t of ["studio_project", "ai_visibility", "my_network", "find_investors", "draft_message"]) expect(LINE[t]).toBeDefined();
    expect(LOOKED()).toBe("looked something up");
  });
});
