import { describe, it, expect } from "vitest";
import { splitRow, mergeRows, removeRow, acyclic, type ShapeRow } from "../reshape";

// 1 → 2 → 4, 1 → 3 → 4: a diamond, the shape that shows whether dependencies stay coherent
const plan = (): ShapeRow[] => [
  { seq: 1, title: "Emission schedule", price: "100001", currency: "GBP", criteria: ["Schedule published", "Unlocks dated", "Reviewed"], scope: "The schedule.", dependsOn: [] },
  { seq: 2, title: "Launch contract", price: "50000", currency: "GBP", criteria: ["Deployed"], scope: "The contract.", dependsOn: [1] },
  { seq: 3, title: "Simulation", price: null, currency: "GBP", criteria: ["Report"], scope: null, dependsOn: [1] },
  { seq: 4, title: "Airdrop", price: "20000", currency: "GBP", criteria: ["Sent"], scope: "", dependsOn: [2, 3] },
];

describe("splitting and merging plan rows", () => {
  it("a split row: the first half keeps what it waits on, the second waits on the first and takes over what waited on the whole", () => {
    // @spec §The Studio · 4
    const r = splitRow(plan(), 1);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.rows.map((x) => x.seq)).toEqual([1, 5, 2, 3, 4]); // the second half sits beside the first
    const [first, second] = [r.rows.find((x) => x.seq === 1)!, r.rows.find((x) => x.seq === 5)!];
    expect([first.title, second.title]).toEqual(["Emission schedule (part 1)", "Emission schedule (part 2)"]);
    expect(first.dependsOn).toEqual([]);
    expect(second.dependsOn).toEqual([1]);
    expect(r.rows.find((x) => x.seq === 2)!.dependsOn).toEqual([5]);
    expect(r.rows.find((x) => x.seq === 3)!.dependsOn).toEqual([5]);
    expect([first.price, second.price]).toEqual([50001n, 50000n]); // halved; the odd penny stays with the first, nothing lost
    expect([first.criteria, second.criteria]).toEqual([["Schedule published", "Unlocks dated"], ["Reviewed"]]);
    expect(acyclic(r.rows)).toBe(true);
    // a row with one check gives both halves that check, and an unpriced row stays unpriced
    const s3 = splitRow(plan(), 3);
    if (s3.ok) { expect(s3.rows.filter((x) => x.title.startsWith("Simulation")).map((x) => [x.criteria, x.price])).toEqual([[["Report"], null], [["Report"], null]]); }
    expect(splitRow(plan(), 9)).toMatchObject({ ok: false });
    expect(splitRow(plan().map((x) => (x.seq === 2 ? { ...x, postedJobId: "00000000-0000-0000-0000-000000000000" } : x)), 2)).toMatchObject({ ok: false });
  });

  it("a merge: the union of what both waited on minus each other, prices summed, checks joined up to five, scopes joined", () => {
    // @spec §The Studio · 4
    const r = mergeRows(plan(), 3, 2);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.rows.map((x) => x.seq)).toEqual([1, 2, 4]);
    const m = r.rows.find((x) => x.seq === 2)!;
    expect(m.title).toBe("Launch contract and Simulation");
    expect(m.dependsOn).toEqual([1]);
    expect(m.price).toBe(50000n); // an unpriced row adds nothing
    expect(m.criteria).toEqual(["Deployed", "Report"]);
    expect(m.scope).toBe("The contract.");
    expect(r.rows.find((x) => x.seq === 4)!.dependsOn).toEqual([2]); // waited on both: now on the one row, once
    // a row that depends on the other merges without waiting on itself
    const chain = mergeRows(plan(), 1, 2);
    if (chain.ok) { const one = chain.rows.find((x) => x.seq === 1)!; expect(one.dependsOn).toEqual([]); expect(one.price).toBe(150001n); expect(chain.rows.find((x) => x.seq === 3)!.dependsOn).toEqual([1]); }
    // checks are capped at five
    const many = plan().map((x) => (x.seq === 2 ? { ...x, criteria: ["a", "b", "c", "d"] } : x.seq === 3 ? { ...x, criteria: ["e", "f"] } : x));
    const capped = mergeRows(many, 2, 3);
    if (capped.ok) expect(capped.rows.find((x) => x.seq === 2)!.criteria).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("a merge that would make a loop, of a row with itself, across currencies or of a posted row is refused in words", () => {
    // 1 and 4 have 2 and 3 between them: merged, the row would come both before and after them
    expect(mergeRows(plan(), 1, 4)).toMatchObject({ ok: false, says: expect.stringContaining("cannot merge") });
    expect(mergeRows(plan(), 2, 2)).toMatchObject({ ok: false });
    expect(mergeRows(plan().map((x) => (x.seq === 3 ? { ...x, currency: "EUR" } : x)), 2, 3)).toMatchObject({ ok: false, says: expect.stringContaining("currencies") });
    expect(mergeRows(plan().map((x) => (x.seq === 3 ? { ...x, postedJobId: "00000000-0000-0000-0000-000000000000" } : x)), 2, 3)).toMatchObject({ ok: false });
    expect(mergeRows(plan(), 2, 8)).toMatchObject({ ok: false, says: "There is no row 8 to merge." });
  });
  it("a removed row: what waited on it waits on what it waited on; a posted row or the last row stays", () => {
    // @spec §The Studio · 4
    const r = removeRow(plan(), 2);
    expect(r).toMatchObject({ ok: true });
    if (!r.ok) return;
    expect(r.rows.map((x) => x.seq)).toEqual([1, 3, 4]);
    expect(r.rows.find((x) => x.seq === 4)!.dependsOn).toEqual([1, 3]);
    expect(acyclic(r.rows)).toBe(true);
    expect(removeRow(plan().map((x) => (x.seq === 2 ? { ...x, postedJobId: "00000000-0000-0000-0000-000000000000" } : x)), 2)).toMatchObject({ ok: false });
    expect(removeRow([plan()[0]!], 1)).toMatchObject({ ok: false });
    expect(removeRow(plan(), 9)).toMatchObject({ ok: false, says: "There is no row 9 to remove." });
  });
});
