// @spec Checklist 17-22 · breaking a goal into bricks
import { describe, it, expect } from "vitest";
import { normaliseCut, FORMAT_RULES, LIMITS, SIMPLE } from "../cut";
import { JOB_TYPES } from "../../../../db/seed/system/fields";

describe("brick sizing", () => {
  it("the planner is told how small a brick is and when to split (17-20)", () => {
    expect(FORMAT_RULES).toMatch(/small enough to be checked and paid for on its own, and no smaller/);
    expect(FORMAT_RULES).toMatch(/only when one of these differs: who does it \(Pantara AI, a person, a licensed professional.*or the owner themselves\), when it can start.*or the risk/);
    expect(FORMAT_RULES).toMatch(/same doer does in one go is one job, its parts listed in its checks/);
    expect(FORMAT_RULES).toMatch(/a website a person builds is one job.*a logo is one job/);
    expect(FORMAT_RULES).toMatch(/Work that repeats.*is one job whose scope says how often/);
    expect(FORMAT_RULES).toMatch(/at least about an hour.*only a check-and-sign job/);
  });
  it("a plan aims for 5 to 15 and names further plans past about 25 (21)", () => {
    expect(SIMPLE.planRows).toEqual([5, 15]);
    expect(LIMITS.rows).toBe(25);
    expect(FORMAT_RULES).toContain("A plan aims for 5 to 15 jobs");
    expect(FORMAT_RULES).toMatch(/more than about 25, cut only the first plan.*name each further plan in leftOut/);
    expect(FORMAT_RULES).not.toMatch(/there is no target number/);
  });
  it("a cut past the ceiling keeps the first 25 rows", () => {
    const registry = JOB_TYPES.map((j) => ({ code: j.code, field: j.field, name: j.name, active: !j.gap }));
    const code = JOB_TYPES.find((j) => !j.gap)!.code;
    const rows = Array.from({ length: 30 }, (_, i) => ({ seq: i + 1, typeCode: code, title: `Piece of work number ${i + 1}`, dependsOn: [] }));
    expect(normaliseCut(rows, registry)).toHaveLength(25);
  });
});
