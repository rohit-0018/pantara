import { describe, it, expect } from "vitest";
import { inLine, dropRow, acyclic, type ShapeRow } from "../reshape";
import { cutShapes } from "../studio-queries";

// 1 → 2 → 4, 1 → 3 → 4: a diamond, three steps deep, two at once
const plan = (): ShapeRow[] => [
  { seq: 1, title: "Emission schedule", price: "1000", currency: "GBP", criteria: ["Done"], dependsOn: [] },
  { seq: 2, title: "Launch contract", price: "2000", currency: "GBP", criteria: ["Done"], dependsOn: [1] },
  { seq: 3, title: "Simulation", price: null, currency: "GBP", criteria: ["Done"], dependsOn: [1] },
  { seq: 4, title: "Airdrop", price: "500", currency: "GBP", criteria: ["Done"], dependsOn: [2, 3] },
];

describe("the three ways to cut a plan", () => {
  it("counts steps and people at once from the rows, and weeks only when every row has a measured duration", () => {
    // @spec §The Studio · 3, 7
    const measured = { 1: { weeks: 2 }, 2: { weeks: 3 }, 3: { weeks: 1 }, 4: { weeks: 1.5 } };
    expect(cutShapes(plan(), measured)).toEqual({
      one: { jobs: 1, steps: 1, atOnce: 1, weeks: null },
      line: { jobs: 4, steps: 4, atOnce: 1, weeks: 7.5 },
      cut: { jobs: 4, steps: 3, atOnce: 2, weeks: 6.5 }, // 2 + max(3, 1) + 1.5
      inLine: false,
    });
    const short = cutShapes(plan(), { ...measured, 3: { weeks: null } });
    expect([short.line.weeks, short.cut.weeks]).toEqual([null, null]); // one row unmeasured: no shape claims a duration
  });

  it("puts every row in a line, refusing once a row is posted", () => {
    const r = inLine(plan());
    expect(r.ok && r.rows.map((x) => x.dependsOn)).toEqual([[], [1], [2], [3]]);
    expect(r.ok && cutShapes(r.rows, {}).inLine).toBe(true);
    expect(inLine([{ ...plan()[0]!, postedJobId: "00000000-0000-4000-8000-000000000000" }, plan()[1]!])).toMatchObject({ ok: false });
  });

  it("takes a row out and joins what waited on it to what it waited on", () => {
    const r = dropRow(plan(), 2);
    expect(r.ok && r.rows.map((x) => [x.seq, x.dependsOn])).toEqual([[1, []], [3, [1]], [4, [1, 3]]]);
    expect(r.ok && acyclic(r.rows)).toBe(true);
    expect(dropRow(plan(), 9)).toMatchObject({ ok: false });
    expect(dropRow([plan()[0]!], 1)).toMatchObject({ ok: false });
  });
});
