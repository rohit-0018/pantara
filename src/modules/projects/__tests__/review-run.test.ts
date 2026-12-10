// @spec design/35 · the confirm-before-post sheet: nothing posts without it, the Studio's post included (QA 2026-12-10 #2)
import { describe, it, expect, vi, afterEach } from "vitest";
import { askReviewRun, REVIEW_RUN } from "../ui/map-model";
import { isPostAsk, nextAsks, postAsk } from "../glance";

afterEach(() => { vi.unstubAllGlobals(); });

describe("the Studio's post on a project page", () => {
  it("opens the Run section's sheet when one takes the ask, and says nothing took it otherwise", () => {
    const win = new EventTarget();
    vi.stubGlobal("window", win);
    expect(askReviewRun()).toBe(false);
    const sheet = vi.fn((e: Event) => e.preventDefault());
    win.addEventListener(REVIEW_RUN, sheet);
    expect(askReviewRun()).toBe(true);
    expect(sheet).toHaveBeenCalledTimes(1);
  });

  it("knows its own post chip, and only that one", () => {
    expect(nextAsks([], 0, { bricks: 9, ai: 0, post: 1, unpriced: 0 })).toContain(postAsk(1));
    expect(isPostAsk(postAsk(1))).toBe(true);
    expect(isPostAsk(postAsk(9))).toBe(true);
    expect(isPostAsk("Post the plan")).toBe(false);
    expect(isPostAsk("Price the 3 jobs with no price")).toBe(false);
  });
});
