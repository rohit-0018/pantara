// One move between places (Kirill's call 2026-11-26, 9:15 and 34:00: "one consistent animation throughout", "open and fold into two
// screens"): the opening split's halves close over the page when a place is pressed and part on the new one, well under a second.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { splitMachine, switchesPlace, SPLIT } from "../SplitReveal";

const el = () => ({ dataset: {} as Record<string, string | undefined> });

describe("the split between places", () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date("2026-11-27T10:00:00Z")); });
  afterEach(() => { vi.useRealTimers(); });

  it("pressed: the halves close, stay shut until the new place is drawn, and part; about 0.7s in all on a quick page", () => {
    // @spec Navigation · switching places (call 2026-11-26, 9:15 to 9:35)
    const e = el(); let drawn = false;
    const m = splitMachine(e, () => drawn);
    m.close();
    expect(e.dataset.phase).toBe("close");
    vi.advanceTimersByTime(SPLIT.CLOSE);
    expect(e.dataset.phase).toBe("shut");
    m.arrive(); drawn = true; // the router moved and the page is in
    vi.advanceTimersByTime(SPLIT.HOLD + 16);
    expect(e.dataset.phase).toBe("open");
    vi.advanceTimersByTime(SPLIT.OPEN);
    expect(e.dataset.phase).toBeUndefined();
    expect(SPLIT.CLOSE + SPLIT.HOLD + 16 + SPLIT.OPEN).toBeLessThan(800);
  });

  it("a page that arrives while the halves are still closing parts them once they meet", () => {
    const e = el();
    const m = splitMachine(e, () => true);
    m.close(); vi.advanceTimersByTime(50); m.arrive();
    expect(e.dataset.phase).toBe("close");
    vi.advanceTimersByTime(SPLIT.CLOSE - 50 + SPLIT.HOLD + 16);
    expect(e.dataset.phase).toBe("open");
  });

  it("nothing pressed (Back, a link in a page): shut over the new page at once, then part", () => {
    const e = el();
    const m = splitMachine(e, () => true);
    m.arrive();
    expect(e.dataset.phase).toBe("shut");
    vi.advanceTimersByTime(SPLIT.HOLD + 16);
    expect(e.dataset.phase).toBe("open");
  });

  it("a slow page parts the halves anyway, and a press that led nowhere opens them again", () => {
    const slow = el();
    const a = splitMachine(slow, () => false);
    a.arrive();
    vi.advanceTimersByTime(SPLIT.MAX_HOLD - 20);
    expect(slow.dataset.phase).toBe("shut");
    vi.advanceTimersByTime(40);
    expect(slow.dataset.phase).toBe("open");
    const lost = el();
    const b = splitMachine(lost, () => true);
    b.close(); vi.advanceTimersByTime(SPLIT.CLOSE + SPLIT.MAX_PENDING - 1);
    expect(lost.dataset.phase).toBe("shut");
    vi.advanceTimersByTime(1);
    expect(lost.dataset.phase).toBe("open");
  });

  it("plays between the parts of the app, Settings and a record included; a page inside the same part moves without it", () => {
    expect(switchesPlace("/market", "/work")).toBe(true);
    expect(switchesPlace("/settings", "/money")).toBe(true);
    expect(switchesPlace("/inbox", "/settings")).toBe(true); // a page in no place is a part of its own (2026-11-28: "on all pages")
    expect(switchesPlace("/studio", "/record/acme")).toBe(true);
    expect(switchesPlace("/market", "/jobs/PJ-1")).toBe(true);
    expect(switchesPlace("/market", "/directory")).toBe(false); // Companies is inside the Market
    expect(switchesPlace("/market", "/market/saved")).toBe(false);
    expect(switchesPlace("/inbox", "/inbox/requests")).toBe(false);
    expect(switchesPlace("/record/acme", "/record/acme/history")).toBe(false);
    expect(switchesPlace("/settings", "/settings?tab=company")).toBe(false);
  });

  it("is the one move: the member pages no longer rise on their own, the switch is skipped under reduced motion, and it never takes a press", () => {
    const root = path.resolve(__dirname, "../../..");
    expect(readFileSync(path.join(root, "src/app/(member)/template.tsx"), "utf8")).not.toContain("route-in");
    const css = readFileSync(path.join(root, "src/ui/split.css"), "utf8");
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.split-move\s*\{\s*display:\s*none/);
    expect(css).toMatch(/\.split-move\s*\{[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/\.split-move\s*\{\s*--cell:\s*24px;\s*--gap:\s*5px;/); // the mark's cells are sized by these (globals .sr-cell), set on .sr only
  });
});
