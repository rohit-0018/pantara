// @spec §Directory · status report 2026-12-11, B17: shortlisted companies side by side, saying only what the reader may see
import { describe, it, expect } from "vitest";
import { comparing, leftOut, toggled, compareRows, COMPARE_MAX, type Compared } from "../compare";

const co = (handle: string, o: Partial<Compared> = {}): Compared => ({ handle, name: handle, score: 60, deliveries: 2, trade: "Design", location: "Leeds", size: "2 to 10", fields: ["DS"], available: null, hidden: [], ...o });
const rows = (cs: Compared[]) => Object.fromEntries(compareRows(cs, (id) => ({ DS: "Design", PR: "Engineering" })[id] ?? id).map((r) => [r.label, r]));

describe("which companies are compared", () => {
  it("starts with the first three; then only those the address names that are on the list, four at most", () => {
    const all = ["a", "b", "c", "d", "e"];
    expect(comparing(undefined, all)).toEqual(["a", "b", "c"]);
    expect(comparing("e,a,a,stranger", all)).toEqual(["e", "a"]);
    expect(comparing("", all)).toEqual([]);
    expect(comparing("a,b,c,d,e", all)).toHaveLength(COMPARE_MAX);
    expect(toggled(["a", "b"], "a")).toEqual(["b"]);
    expect(toggled(["a", "b"], "c")).toEqual(["a", "b", "c"]);
    expect(toggled(["a", "b", "c", "d"], "e")).toEqual(["a", "b", "c", "d"]);
    expect(leftOut("a,b,c,d,e", all)).toEqual(["e"]);
    expect(leftOut("a,b", all)).toEqual([]);
    expect(leftOut(undefined, all)).toEqual([]);
  });
});

describe("what each row says", () => {
  it("marks the highest only where they differ", () => {
    const r = rows([co("a", { score: 82 }), co("b", { score: 60 })]);
    expect(r.Score).toMatchObject({ cells: ["82 of 100", "60 of 100"], best: [0] });
    expect(r["Jobs delivered"]!.best).toEqual([]); // both two
    expect(r["Works in"]!.cells).toEqual(["Design", "Design"]);
  });
  it("what a company keeps private reads Private, and what it never said reads Not said", () => {
    const r = rows([co("a", { score: null, location: null, hidden: ["score", "location"] }), co("b", { location: null, fields: [] })]);
    expect(r.Score).toMatchObject({ cells: ["Private", "60 of 100"], best: [] });
    expect(r.Where!.cells).toEqual(["Private", "Not said"]);
    expect(r["Works in"]!.cells[1]).toBe("Not said");
  });
});
