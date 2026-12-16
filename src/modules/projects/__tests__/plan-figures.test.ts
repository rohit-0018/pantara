// The Summary counts the project's whole work (owner 2026-11-28): posted jobs, the plan's bricks not posted yet and Pantara AI's pieces.
import { describe, it, expect } from "vitest";
import { planFigures, nowOf } from "../plan-figures";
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
  it("counts the owner's own jobs and the handed-in jobs to confirm as waiting on them, the same rows Home lists", () => {
    // @spec Checklist 46 · the to-do list: what waits on the owner, one source for the project and Home
    const f = planFigures(ws([
      brick(1, { title: "Open a business bank account", yours: { done: false, ready: [], links: [] } } as never),
      brick(2, { title: "Register for VAT", yours: { done: true, ready: [], links: [] } } as never), // done: off the list
      brick(3, { title: "Logo", postedJobId: "j1", jobState: "delivered" }), // handed in: the owner confirms
      brick(4, { title: "Website", postedJobId: "j2", jobState: "accepted" }), // in hand: waits on the other side
      brick(5, { price: "60000" }),
    ]));
    expect(f).toMatchObject({ yours: 1, confirm: 1, yoursDone: 1, unpriced: 0, toPost: 1 });
    expect(f.names.waiting).toEqual(["Logo", "Open a business bank account"]);
    const now = nowOf({ figures: { total: 2, closed: 0, stopped: 0 }, jobs: [] } as never, f, 1);
    expect(now).toMatchObject({ waiting: 3, yours: 1, confirm: 1, done: 1, all: 2 + 1 + 2 });
  });
  it("leaves the owner's own jobs out of what the plan comes to, and keeps locked ones as the plan card does (QA 2026-12-14 A)", () => {
    // @spec design/19 "You" jobs count in no cost; studio/board planCost counts locked rows
    const f = planFigures(ws([brick(1, { price: "52000" }), brick(2, { price: "12000", yours: { done: false, ready: [], links: [] } }), brick(3, { price: "30000", locked: true })]));
    expect(f.planned).toEqual({ GBP: 82000n });
  });
  it("a project with no plan has nothing to add", () => {
    expect(planFigures([])).toEqual({ toPost: 0, ready: 0, capital: 0, ai: { total: 0, made: 0, making: 0 }, failed: 0, unpriced: 0, yours: 0, confirm: 0, yoursDone: 0, names: { making: [], made: [], waiting: [] }, planned: {}, money: [], start: null, weeks: null, startPlan: null });
  });
});
