// The wall groups a page's rows by project (walkthrough 2026-10-26): a step is drawn under its own project in step order, never in one
// grid with another project's steps, and a job on its own keeps the list's order.
import { describe, it, expect } from "vitest";
import { wallGroups } from "../ui/market/MarketWall";

describe("the wall's groups", () => {
  it("puts each step under its project in step order, projects in the order they first come, the rest as listed", () => {
    const rows = ["a3", "solo1", "b2", "a1", "solo2", "a2", "b1"].map((id) => ({ id }));
    const steps = new Map([["a1", 1], ["a2", 2], ["a3", 3]].map(([id, step]) => [id as string, { projectId: "A", step: step as number }]));
    for (const [id, step] of [["b1", 1], ["b2", 2]] as const) steps.set(id, { projectId: "B", step });
    const { groups, alone } = wallGroups(rows, steps);
    expect(groups.map((g) => [g.projectId, g.rows.map((r) => r.id)])).toEqual([["A", ["a1", "a2", "a3"]], ["B", ["b1", "b2"]]]);
    expect(alone.map((r) => r.id)).toEqual(["solo1", "solo2"]);
  });
});
