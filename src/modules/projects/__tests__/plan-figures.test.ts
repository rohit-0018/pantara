// The Summary counts the project's whole work (owner 2026-11-28): posted jobs, the plan's bricks not posted yet and Pantara AI's pieces.
import { describe, it, expect } from "vitest";
import { planFigures } from "../plan-figures";
import type { Workspace, Brick } from "../workspace-queries";

const brick = (seq: number, o: Partial<Brick>): Brick => ({ planId: "p", seq, title: `Job ${seq}`, price: null, currency: "GBP", fieldId: "GN", fieldName: "Other work", hue: { solid: "", room: "", deep: "" }, typeName: null, typeCode: null, scope: null, criteria: [], phase: null, postedJobId: null, after: [], unlocks: [], jobState: null, jobCode: null, ...o } as Brick);
const ws = (bricks: Brick[]): Workspace[] => [{ planId: "p", at: "now", done: [], market: [], bricks }];

describe("a project's whole work", () => {
  it("counts the bricks to post, Pantara AI's pieces made and being made, and what the bricks come to", () => {
    // @spec project cycle 1
    const f = planFigures(ws([
      brick(1, { ai: { can: true, by: "ai", what: "report", aiHours: 1, marketWeeks: 1, work: { state: "done" } } as never }),
      brick(2, { ai: { can: true, by: "ai", what: "copy", aiHours: 1, marketWeeks: 1, work: { state: "done" } } as never }),
      brick(3, { ai: { can: true, by: "ai", what: "plan", aiHours: 1, marketWeeks: 1, work: { state: "running" } } as never }),
      brick(4, { price: "60000" }), brick(5, { price: "80000" }), brick(6, {}),
      brick(7, { price: "100000", postedJobId: "j" }), // posted: counted with the jobs, not here
      brick(8, { capital: { kind: "raise", locked: false, why: null } } as never),
    ]));
    expect(f).toMatchObject({ toPost: 3, ai: { total: 3, made: 2, making: 1 }, planned: { GBP: 140000n } });
  });
  it("a project with no plan has nothing to add", () => {
    expect(planFigures([])).toEqual({ toPost: 0, ready: 0, capital: 0, ai: { total: 0, made: 0, making: 0 }, failed: 0, unpriced: 0, names: { making: [], made: [], waiting: [] }, planned: {} });
  });
});
