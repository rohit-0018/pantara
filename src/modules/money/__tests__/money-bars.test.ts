import { describe, it, expect } from "vitest";
import { barHeights } from "../ui/money/InOut";

// "glitching in money in and out" (user 2026-11-27): a month whose money out beat its money in drew its bar past the chart's top
describe("Money in and out: the bars stay inside the chart", () => {
  it("scales by the tallest of in and out, so no bar passes 100%", () => {
    const h = barHeights([
      { key: "2026-09", label: "Sept", inn: 0n, out: 0n },
      { key: "2026-10", label: "Oct", inn: 243750n, out: 360000n },
      { key: "2026-11", label: "Nov", inn: 100000n, out: 0n },
    ]);
    expect(h[1]).toEqual({ inn: 67.7, out: 100 });
    expect(Math.max(...h.flatMap((x) => [x.inn, x.out]))).toBe(100);
    expect(h[0]).toEqual({ inn: 0, out: 0 });
    expect(h[2]!.inn).toBeGreaterThan(0);
  });
});
