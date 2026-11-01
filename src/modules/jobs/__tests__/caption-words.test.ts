// The Market feed's caption: a post's brief is shown whole up to 35 words (JobPost), then cut with an ellipsis (hamilton/uiexperiment).
import { describe, it, expect } from "vitest";
import { wordsUpTo } from "../ui/market/words";

describe("wordsUpTo", () => {
  it("keeps a brief of 100 words or fewer as it is", () => {
    const hundred = Array.from({ length: 100 }, (_, i) => `w${i}`).join(" ");
    expect(wordsUpTo(hundred, 100)).toBe(hundred);
    expect(wordsUpTo("  Short brief.  ")).toBe("Short brief.");
  });
  it("cuts a longer one at 100 words, without a stray stop before the ellipsis", () => {
    const words = Array.from({ length: 140 }, (_, i) => (i === 99 ? "end." : `w${i}`));
    const cut = wordsUpTo(words.join(" "), 100);
    expect(cut.endsWith("end…")).toBe(true);
    expect(cut.split(/\s+/)).toHaveLength(100);
  });
});
