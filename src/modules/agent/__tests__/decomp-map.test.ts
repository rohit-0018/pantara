// The decomposition map's layout (client call 2026-11-07, P10): columns by dependency depth, chains for hover, at most three notes.
import { describe, it, expect } from "vitest";
import { depths, layout, chainOf, shapeNotes, NODE_W, COL_GAP, PAD } from "../ui/board/graph";

const diamond = [{ seq: 1, after: [] }, { seq: 2, after: [1] }, { seq: 3, after: [1] }, { seq: 4, after: [2, 3] }];

describe("decomposition map layout", () => {
  it("puts each job one column past the longest chain it waits on", () => {
    const d = depths([...diamond, { seq: 5, after: [4, 1] }]);
    expect([...d].sort((a, b) => a[0] - b[0])).toEqual([[1, 0], [2, 1], [3, 1], [4, 2], [5, 3]]);
  });

  it("counts a missing job or a loop as nothing, and never hangs", () => {
    const d = depths([{ seq: 1, after: [2] }, { seq: 2, after: [1] }, { seq: 3, after: [99] }]);
    expect(d.get(3)).toBe(0);
    expect(d.size).toBe(3);
    expect(layout([{ seq: 1, after: [2] }, { seq: 2, after: [1] }]).nodes).toHaveLength(2);
  });

  it("lays a split and a merge out with one edge per kept dependency", () => {
    const l = layout(diamond);
    expect(l.cols).toBe(3);
    expect(l.rows).toBe(2);
    expect(l.edges.map((e) => `${e.from}>${e.to}`).sort()).toEqual(["1>2", "1>3", "2>4", "3>4"]);
    expect(l.width).toBe(PAD * 2 + 3 * NODE_W + 2 * COL_GAP);
    const y = (s: number) => l.nodes.find((n) => n.seq === s)!.y;
    expect(y(1)).toBeGreaterThan(y(2)); // the lone first job sits centred against the column of two
    expect(y(1)).toBeLessThan(y(3));
  });

  it("draws nothing for an empty plan", () => {
    expect(layout([])).toMatchObject({ nodes: [], edges: [], cols: 0, width: 0, height: 0 });
  });

  it("lights a job's whole chain, up and down, and nothing beside it", () => {
    const rows = [...diamond, { seq: 5, after: [] }];
    expect([...chainOf(rows, 2)].sort()).toEqual([1, 2, 4]);
    expect([...chainOf(rows, 5)]).toEqual([5]);
  });

  it("reads the shape in at most three notes from the rows alone", () => {
    expect(shapeNotes(diamond)).toEqual(["Job 1 opens 2 jobs once it is done.", "Job 4 waits for 2 jobs to finish.", "1 can start now; the longest chain is 3 jobs in a row."]);
    expect(shapeNotes([{ seq: 1, after: [] }, { seq: 2, after: [] }])).toEqual(["All 2 jobs can start at once."]);
    expect(shapeNotes([{ seq: 1, after: [] }])).toEqual([]);
    expect(shapeNotes([{ seq: 1, after: [], locked: true }, { seq: 2, after: [] }]).at(-1)).toBe("1 can start now; the longest chain is 1 job in a row.");
  });
});
