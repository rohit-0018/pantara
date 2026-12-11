// @spec design/35 · the confirm-before-post sheet: nothing posts without it, the Studio's post included (QA 2026-12-10 #2)
import { describe, it, expect, vi, afterEach } from "vitest";
import { askReviewRun, takeReview, REVIEW_RUN, type ReviewAsk } from "../ui/map-model";
import { isPostAsk, nextAsks, postAsk } from "../glance";

afterEach(() => { vi.unstubAllGlobals(); });

describe("the Studio's post on a project page", () => {
  it("opens the sheet of the plan's own Run section, says busy when it cannot open, and none when the page has no Run for it", () => {
    const win = new EventTarget();
    vi.stubGlobal("window", win);
    expect(askReviewRun("b")).toBe("none");
    const opened: string[] = []; let canB = true;
    const run = (planId: string, can: () => boolean) => win.addEventListener(REVIEW_RUN, (e) => { if (takeReview((e as CustomEvent<ReviewAsk>).detail, planId, can())) opened.push(planId); });
    run("a", () => true); run("b", () => canB);
    expect(askReviewRun("b")).toBe("opened");
    expect(opened).toEqual(["b"]); // plan B's card never opens plan A's sheet (review of QA 2026-12-10)
    canB = false;
    expect(askReviewRun("b")).toBe("busy");
    expect(askReviewRun("c")).toBe("none");
    expect(askReviewRun()).toBe("opened"); // the column's chip names no plan: the first Run that can takes it
  });

  it("knows its own post chip, and only that one", () => {
    expect(nextAsks([], 0, { bricks: 9, ai: 0, post: 1, unpriced: 0 })).toContain(postAsk(1));
    expect(isPostAsk(postAsk(1))).toBe(true);
    expect(isPostAsk(postAsk(9))).toBe(true);
    expect(isPostAsk("Post the plan")).toBe(false);
    expect(isPostAsk("Price the 3 jobs with no price")).toBe(false);
  });
});
