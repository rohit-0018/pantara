// The Plans page's drawings, as numbers (client via the user, 2026-12-01: Xeeno's bricks and credits chart, the investors on their own
// page with the same kind of switch): how many bricks a cap's use stacks and how many it says as "+N", the credits ring's arcs and shares,
// and which plans the page opens on from its address.
import { describe, it, expect } from "vitest";
import { brickStack, BRICKS_DRAWN, donutArcs, shareWords, plansFor } from "../ui/plan-views";

describe("a cap's use as a stack of bricks", () => {
  it("one brick a slot in use, at most twelve drawn, the rest said as +N", () => {
    expect(BRICKS_DRAWN).toBe(12);
    expect(brickStack(0)).toEqual({ cubes: [], more: 0 });
    expect(brickStack(1).cubes).toHaveLength(1);
    expect(brickStack(7)).toMatchObject({ more: 0 });
    expect(brickStack(7).cubes).toHaveLength(7);
    expect(brickStack(12)).toMatchObject({ more: 0 });
    expect(brickStack(27)).toMatchObject({ more: 15 });
    expect(brickStack(27).cubes).toHaveLength(12);
    expect(brickStack(-3)).toEqual({ cubes: [], more: 0 });
  });
  it("the floor fills before the second layer, and every brick on the second layer stands on one below it", () => {
    const { cubes } = brickStack(12);
    expect(cubes.filter((c) => c.gz === 0)).toHaveLength(9);
    for (const c of cubes.filter((x) => x.gz === 1)) expect(cubes.some((b) => b.gz === 0 && b.gx === c.gx && b.gy === c.gy && b.at < c.at)).toBe(true);
    expect(brickStack(9).cubes.every((c) => c.gz === 0)).toBe(true);
  });
  it("drawn farthest first, so a nearer brick is painted over a farther one", () => {
    const depth = (c: { gx: number; gy: number; gz: number }) => c.gx + c.gy + c.gz;
    const { cubes } = brickStack(12);
    for (let i = 1; i < cubes.length; i++) expect(depth(cubes[i]!)).toBeGreaterThanOrEqual(depth(cubes[i - 1]!));
    // each brick keeps the place it was laid in, so they drop in the order they were laid, not the order they are painted
    expect([...cubes].sort((a, b) => a.at - b.at).map((c) => c.at)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });
});

describe("the credits ring", () => {
  const kinds = [{ kind: "answer", label: "Questions", n: 444 }, { kind: "ai_work_std", label: "Pantara AI work, full", n: 280 }, { kind: "ai_change_small", label: "Pantara AI tweaks", n: 10 }, { kind: "decompose", label: "Cuts", n: 0 }];
  it("each spend an arc of the ring in its share, end to end, nothing spent left out", () => {
    const arcs = donutArcs(kinds);
    expect(arcs.map((a) => a.kind)).toEqual(["answer", "ai_work_std", "ai_change_small"]);
    expect(arcs[0]!.from).toBe(0);
    expect(arcs.at(-1)!.to).toBeCloseTo(1, 10);
    for (let i = 1; i < arcs.length; i++) expect(arcs[i]!.from).toBeCloseTo(arcs[i - 1]!.to, 10);
    expect(arcs[0]!.to).toBeCloseTo(444 / 734, 10);
  });
  it("a colour follows its kind, never its rank; a kind with no colour of its own is drawn as the rest", () => {
    const a = donutArcs(kinds), b = donutArcs([kinds[1]!, kinds[0]!]);
    expect(a.find((x) => x.kind === "answer")!.slot).toBe(b.find((x) => x.kind === "answer")!.slot);
    expect(a.find((x) => x.kind === "ai_change_small")!.slot).toBeNull();
    expect(new Set(a.map((x) => x.slot).filter((s) => s !== null)).size).toBe(2);
  });
  it("a share in whole percent, a sliver said as under 1%", () => {
    expect(shareWords(25 / 1259)).toBe("2%");
    expect(shareWords(0.004)).toBe("under 1%");
    expect(shareWords(0.5)).toBe("50%");
    expect(shareWords(0)).toBe("0%");
  });
  it("nothing spent draws no arc", () => {
    expect(donutArcs([])).toEqual([]);
    expect(donutArcs([{ kind: "answer", label: "Questions", n: 0 }])).toEqual([]);
  });
});

describe("which plans the page opens on", () => {
  it("the companies' plans, unless the address asks for the investors' (?for=investor, #investor, or an investor plan's own anchor)", () => {
    expect(plansFor()).toBe("companies");
    expect(plansFor("investor")).toBe("investors");
    expect(plansFor("investors")).toBe("investors");
    expect(plansFor(null, "#investor")).toBe("investors");
    expect(plansFor(null, "#plan-investor_pro")).toBe("investors");
    expect(plansFor(null, "#plan-house")).toBe("companies");
    expect(plansFor(null, "#ladder")).toBe("companies");
    expect(plansFor("companies", "#credits")).toBe("companies");
  });
});
