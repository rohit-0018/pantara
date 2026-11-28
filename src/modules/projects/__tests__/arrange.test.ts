// Moving bricks on the project's map by hand (client call 2026-11-26, 14:08 to 14:27): what a drop of one brick on another can do,
// said as the project's own acts for two jobs and the plan's own for two bricks of one plan, with a loop refused before any act runs.
import { describe, it, expect } from "vitest";
import { arrangeOf, moveIn, moveOptions, topoOrder, type Arrange } from "../ui/map/arrange";
import type { ProjectView } from "../project-queries";
import type { Workspace } from "../workspace-queries";

// jobs: a (lease) ← b (design) ← c (fit-out); d (menu) waits on nothing
const jobs: Arrange = {
  projectId: "p1", jobs: ["a", "b", "c", "d"], jobDeps: { a: [], b: ["a"], c: ["b"], d: [] }, plans: [], seqOf: {},
  kind: { a: "job", b: "job", c: "job", d: "job" }, names: { a: "Lease the unit", b: "Design the fit-out", c: "Build the fit-out", d: "Write the menu" },
};
const pick = (m: Arrange, a: string, b: string, kind: string) => moveOptions(m, a, b).find((o) => o.kind === kind)!;

describe("moving one job by another (14:16: change the arrow so it comes after this)", () => {
  it("after it: the moved job waits on it alone, its old arrow taken away, and it is placed after it", () => {
    const o = pick(jobs, "c", "d", "after");
    expect(o.ok).toBe(true);
    if (o.ok) expect(o.steps).toEqual([
      { act: "dep", jobId: "c", on: "d", set: true }, { act: "dep", jobId: "c", on: "b", set: false },
      { act: "order", jobIds: ["a", "b", "d", "c"] },
    ]);
  });
  it("in the same step: it takes what that job waits on and sits just before it", () => {
    const o = pick(jobs, "d", "c", "beside");
    if (!o.ok) throw new Error(o.why);
    expect(o.steps).toEqual([{ act: "dep", jobId: "d", on: "b", set: true }, { act: "order", jobIds: ["a", "b", "d", "c"] }]);
  });
  it("before it: the job dropped on waits on the moved one as well", () => {
    const o = pick(jobs, "d", "b", "before");
    if (!o.ok) throw new Error(o.why);
    expect(o.steps).toEqual([{ act: "dep", jobId: "b", on: "d", set: true }, { act: "order", jobIds: ["a", "d", "b", "c"] }]);
  });
  it("also after it: offered only to a job that already waits on something, and keeps that arrow", () => {
    expect(moveOptions(jobs, "d", "a").map((o) => o.kind)).toEqual(["after", "beside", "before"]);
    const o = pick(jobs, "c", "d", "also");
    if (!o.ok) throw new Error(o.why);
    expect(o.steps[0]).toEqual({ act: "dep", jobId: "c", on: "d", set: true });
    expect(o.steps.some((s) => s.act === "dep" && !s.set)).toBe(false);
  });
  it("refuses a loop before any act runs, and says it in the cards' own words", () => {
    const o = pick(jobs, "a", "c", "after"); // c waits on b, which waits on a
    expect(o).toMatchObject({ ok: false, why: "Build the fit-out already comes after it." });
    expect(pick(jobs, "c", "a", "before")).toMatchObject({ ok: false, why: "It already comes after Lease the unit." });
  });
  it("says so when the job is there already, and offers nothing for a drop on itself", () => {
    expect(pick(jobs, "b", "a", "after")).toMatchObject({ ok: false, why: "It is there already." });
    expect(moveOptions(jobs, "a", "a")).toEqual([]);
  });
});

describe("moving a brick of the plan (the plan's own editRows)", () => {
  // the plan: 1 logo, 2 site (after 1), 3 lease; 3 was posted as job "j3"
  const plan: Arrange = {
    projectId: "p1", jobs: ["j3"], jobDeps: { j3: [] },
    plans: [{ planId: "plan-1", at: "2026-11-27T10:00:00.000Z", order: [1, 2, 3], deps: { 1: [], 2: [1], 3: [] } }],
    seqOf: { "plan-1:1": { planId: "plan-1", seq: 1 }, "plan-1:2": { planId: "plan-1", seq: 2 }, j3: { planId: "plan-1", seq: 3 } },
    kind: { "plan-1:1": "brick", "plan-1:2": "brick", j3: "job" }, names: { "plan-1:1": "Logo", "plan-1:2": "Site", j3: "Lease" },
  };
  it("after a job posted from the same plan: one write with its new arrow and an order that keeps every brick after what it waits on", () => {
    const o = pick(plan, "plan-1:2", "j3", "after");
    if (!o.ok) throw new Error(o.why);
    expect(o.steps).toEqual([{ act: "plan", planId: "plan-1", at: "2026-11-27T10:00:00.000Z", order: [1, 3, 2], links: [{ seq: 2, dependsOn: [3] }] }]);
  });
  it("before a brick: the brick dropped on waits on the moved one, and the order follows the arrows", () => {
    const o = pick(plan, "plan-1:2", "plan-1:1", "before"); // 2 already waits on 1: 1 waiting on 2 is a loop
    expect(o).toMatchObject({ ok: false, why: "It already comes after Logo." });
    const p = pick(plan, "j3", "plan-1:1", "before");
    if (!p.ok) throw new Error(p.why);
    expect(p.steps).toEqual([{ act: "plan", planId: "plan-1", at: "2026-11-27T10:00:00.000Z", order: [3, 1, 2], links: [{ seq: 1, dependsOn: [3] }] }]);
  });
  it("says how to make a move across a job and an unposted brick, or two plans: post it first", () => {
    expect(pick(plan, "j3", "plan-1:1", "after")).toMatchObject({ ok: false, why: expect.stringMatching(/^Post .+ first; then it can be linked to jobs\.$/) });
    const two: Arrange = { ...plan, plans: [...plan.plans, { planId: "plan-2", at: "t", order: [1], deps: { 1: [] } }], seqOf: { ...plan.seqOf, "plan-2:1": { planId: "plan-2", seq: 1 } }, kind: { ...plan.kind, "plan-2:1": "brick" }, names: { ...plan.names, "plan-2:1": "Menu" } };
    expect(pick(two, "plan-2:1", "plan-1:1", "after")).toMatchObject({ ok: false, why: "These are in two plans; post both to link them." });
  });
});

describe("the model a page draws its moves from", () => {
  it("reads the jobs' arrows and the plan's bricks, a posted brick by its job", () => {
    const p = { id: "p1", jobs: [{ id: "j3", title: "Lease" }], deps: [] } as unknown as ProjectView;
    const b = (seq: number, title: string, after: number[], postedJobId: string | null = null) => ({ planId: "plan-1", seq, title, after: after.map((s) => ({ seq: s, title: "" })), postedJobId });
    const ws = [{ planId: "plan-1", at: "t", done: [], market: [], bricks: [b(1, "Logo", []), b(2, "Site", [1]), b(3, "Lease", [], "j3")] }] as unknown as Workspace[];
    const m = arrangeOf(p, ws);
    expect(m.kind).toEqual({ j3: "job", "plan-1:1": "brick", "plan-1:2": "brick" });
    expect(m.seqOf.j3).toEqual({ planId: "plan-1", seq: 3 });
    expect(m.plans[0]).toEqual({ planId: "plan-1", at: "t", order: [1, 2, 3], deps: { 1: [], 2: [1], 3: [] } });
  });
  it("orders by the arrows as close to the order asked as they allow", () => {
    expect(topoOrder([2, 1, 3], { 2: [1] })).toEqual([1, 2, 3]);
    expect(topoOrder([1, 2], { 1: [2], 2: [1] })).toBeNull();
    expect(moveIn(["a", "b", "c"], "a", "c", "after")).toEqual(["b", "c", "a"]);
    expect(moveIn(["a", "b", "c"], "c", "a", "before")).toEqual(["c", "a", "b"]);
  });
});
