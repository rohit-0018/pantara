// The empty Studio's suggestions turn on their own (Kirill 2026-11-22: "rotating items refresh only after reload"): the scheduling, pure.
import { describe, it, expect } from "vitest";
import { startRotation, swapOnce, turnOrder, type Rotation } from "../ui/rotation";

const run = (r: Rotation, pool: number, isLink: (n: number) => boolean, times: number) => {
  const out: (Rotation & { slot: number })[] = [];
  for (let i = 0; i < times; i++) { const s = swapOnce(r, pool, isLink); if (!s) break; out.push(s); r = s; }
  return out;
};

describe("the suggestions' rotation", () => {
  const none = () => false;
  it("turns one slot at a time, from the last slot back to the first, each to an entry no other slot shows", () => {
    const steps = run(startRotation(12, 4), 12, none, 8);
    expect(steps.map((s) => s.slot)).toEqual([3, 2, 1, 0, 3, 2, 1, 0]);
    for (const s of steps) expect(new Set(s.slots).size).toBe(4);
    expect(steps[0]!.slots).toEqual([0, 1, 2, 4]);
    expect(steps.at(-1)!.slots.every((n) => n < 12)).toBe(true);
  });
  it("keeps a link where it is and never brings one in", () => {
    const link = (n: number) => n === 0 || n === 7;
    expect(turnOrder([0, 1, 2, 3], link)).toEqual([3, 2, 1]);
    const steps = run(startRotation(10, 4), 10, link, 12);
    for (const s of steps) { expect(s.slots[0]).toBe(0); expect(s.slots.slice(1)).not.toContain(7); }
  });
  it("wraps round the pool and stops when there is nothing new to show", () => {
    expect(run(startRotation(6, 4), 6, none, 20)).toHaveLength(20);
    expect(swapOnce(startRotation(4, 4), 4, none)).toBeNull();
    expect(swapOnce(startRotation(3, 4), 3, none)).toBeNull();
    expect(swapOnce(startRotation(5, 2), 5, (n) => n < 2)).toBeNull(); // both shown are links: nothing turns
  });
});
