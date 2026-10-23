// The front door's one line about its fields: the busiest, said only as "more than any other" when it is, and the biggest beside it.
import { describe, it, expect } from "vitest";
import { entering, type FieldTally } from "../door";

const f = (id: string, n: number, gbp: number, companies = 0, settled = 0, open = true): FieldTally => ({ id, name: id, open, n, gbp, companies, settled });

describe("the field you are now entering", () => {
  it("names the field with the most open jobs and, beside it, the one with the most money when that is another", () => {
    const e = entering([f("PR", 16, 51_000_00), f("CP", 6, 456_000_00), f("GR", 0, 0)], "do");
    expect(e).toMatchObject({ side: "do", field: { id: "PR" }, n: 16, of: 22, most: true, aside: { kind: "biggest", name: "CP", gbp: 456_000_00 } });
  });

  it("says what is on the table when the busiest is also the biggest", () => {
    expect(entering([f("FE", 6, 7_650_00), f("SC", 3, 5_500_00)], "do")).toMatchObject({ field: { id: "FE" }, aside: { kind: "table", gbp: 7_650_00 } });
  });

  it("does not claim more than any other field on a tie, and names nothing when nothing is open", () => {
    expect(entering([f("FE", 2, 100), f("SC", 2, 50)], "do")).toMatchObject({ field: { id: "FE" }, most: false });
    expect(entering([f("FE", 0, 0), f("SC", 0, 0)], "do")).toBeNull();
  });

  it("ignores a field not open for posting", () => {
    expect(entering([f("CM", 9, 900, 0, 0, false), f("FE", 1, 100)], "do")).toMatchObject({ field: { id: "FE" }, of: 10 });
  });

  it("on the hiring side, names the field with the most companies that finished work there", () => {
    expect(entering([f("PR", 5, 0, 1, 4), f("SC", 0, 0, 3, 3), f("FE", 0, 0, 3, 1)], "need")).toMatchObject({ side: "need", field: { id: "SC" }, companies: 3, most: false, settled: 3 });
    expect(entering([f("PR", 5, 0, 0, 0)], "need")).toBeNull();
  });
});
