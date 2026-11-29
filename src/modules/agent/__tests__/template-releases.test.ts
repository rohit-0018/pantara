// A template in release phases (client call 2026-11-26, 25:31): phase 1 about 15 jobs, then phase 2 and 3; stages never split.
import { describe, it, expect } from "vitest";
import { releasesOf } from "../ui/TemplateCards";

const g = (n: number) => ({ steps: Array.from({ length: n }, (_, i) => i) });
describe("release phases", () => {
  it("puts whole stages into phase 1 up to about 15 jobs, the rest after; a large rest becomes phases 2 and 3", () => {
    const seventeen = releasesOf([g(4), g(9), g(2), g(2)]);
    expect(seventeen.map((r) => r.jobs)).toEqual([15, 2]);
    expect(seventeen[1]!.groups[0]!.n).toBe(4); // numbering runs on
    const big = releasesOf([g(6), g(8), g(7), g(6), g(5), g(4)]);
    expect(big.map((r) => r.n)).toEqual([1, 2, 3]); expect(big[0]!.jobs).toBe(14);
    expect(big.reduce((t, r) => t + r.jobs, 0)).toBe(36);
    expect(releasesOf([g(10)]).map((r) => r.jobs)).toEqual([10]);
  });
});
