// @spec design/35 · the confirm sheet's due dates follow the order of the work (QA 2026-12-11 #4)
import { describe, it, expect } from "vitest";
import { chainDues } from "../ui/map-model";

const now = Date.parse("2026-12-11T09:00:00Z");
const b = (seq: number, weeks: number | null, after: number[] = []) => ({ seq, weeks, after: after.map((s) => ({ seq: s })) });

describe("due dates on the confirm sheet", () => {
  it("puts a job that waits on others its own weeks after their latest due, never earlier", () => {
    const d = chainDues([b(1, 1), b(2, 0.5, [1]), b(3, 1, [1, 2]), b(4, 1)], {}, now);
    expect(d[1]).toBe("2026-12-18");
    expect(d[2]).toBe("2026-12-21");
    expect(d[3]).toBe("2026-12-28");
    expect(d[4]).toBe("2026-12-18"); // waits on nothing
    for (const [s, after] of [[2, [1]], [3, [1, 2]]] as const) for (const a of after) expect(d[s]! >= d[a]!).toBe(true);
  });
  it("keeps the member's own date, and chains the rest after it", () => {
    const d = chainDues([b(1, 1), b(2, 1, [1])], { 1: "2027-01-10" }, now);
    expect(d).toEqual({ 1: "2027-01-10", 2: "2027-01-17" });
  });
  it("survives a loop in the order", () => {
    expect(Object.keys(chainDues([b(1, 1, [2]), b(2, 1, [1])], {}, now))).toHaveLength(2);
  });
});
