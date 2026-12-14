import { describe, it, expect } from "vitest";
import { mapNodes, withSamples, layoutMap, layoutFor, chainOf, fitView, startView, boxHeight, zoomAt, NODE, ZOOM, READABLE, type MapJob, type MapBrick } from "../map";
import { mapOf } from "../map-of";
import { nodeState } from "../ui/brick/BrickCard";
import { nodeKind } from "../ui/map-model";
import type { Brick } from "../workspace-queries";
import { runList, startRun, tick, overall, aiAble, IDLE, RUN_MS } from "../run-preview";

const job = (id: string, derived: string, over: Partial<MapJob> = {}): MapJob => ({
  id, code: id.toUpperCase(), title: `Job ${id}`, state: derived === "done" ? "confirmed" : "open", label: derived === "done" ? "Both ticked" : "Open", derived, mine: false, field_name: "Protocol", hue_solid: "#2f6fed", hue_deep: "#1a3f8f",
  price: "£1,000", holder_name: null, due: null, waitsOn: [], blockedBy: [], unseenBlockers: 0, frees: 0, ...over,
});
const brick = (seq: number, over: Partial<MapBrick> = {}): MapBrick => ({ planId: "p1", seq, title: `Brick ${seq}`, fieldName: "Design", hue: { solid: "#ff9159", deep: "#a3522b" }, after: [], postedJobId: null, price: null, ai: null, ...over });

describe("the project's map", () => {
  it("draws the owner's own jobs as Yours then Done with no price, and a locked brick as Locked (QA 2026-12-14 A)", () => {
    // @spec design/19 "You" jobs: the map word is "Yours" until Mark done, then "Done" · client checklist 2026-12-14 locked bricks
    const b = (seq: number, o: Partial<Brick>) => ({ planId: "p1", seq, title: `Row ${seq}`, price: "12000", currency: "GBP", fieldId: "GN", fieldName: "Other work", hue: { solid: "#000", room: "", deep: "#000" }, after: [], postedJobId: null, ...o }) as Brick;
    const p = { id: "pr", jobs: [], deps: [] } as never;
    const nodes = mapOf(p, [{ planId: "p1", at: "t", done: [], market: [b(1, { yours: { done: false, ready: [], links: [] } }), b(2, { yours: { done: true, ready: [], links: [] } }), b(3, { locked: true }), b(4, {})] }], {} as never, { samples: false });
    const said = nodes.map((n) => [nodeState(n, null).word, n.price, nodeKind(n, null)]);
    expect(said).toEqual([["Yours", null, "waiting"], ["Done", null, "made"], ["Locked", "£120", "waiting"], ["Not posted", "£120", "next"]]);
    expect(nodes.map((n) => n.hold ?? null)).toEqual(["yours", null, "locked", null]);
  });
  it("draws jobs with their links and the plan's unposted bricks; a posted brick is drawn as its job", () => {
    // @spec §Projects · 2 (see which jobs are blocked) · Kirill 2026-11-22: the map is the project's main view
    const jobs = [job("a", "done"), job("b", "blocked")];
    const deps = [{ job_id: "b", depends_on_job_id: "a" }, { job_id: "b", depends_on_job_id: "gone" }];
    const bricks = [
      brick(1, { postedJobId: "a" }),
      brick(2, { after: [{ seq: 1 }], ai: { by: "ai", what: "A logo", work: { state: "done", href: "/studio/p1/ai/w1" } } }),
      brick(3, { after: [{ seq: 2 }], ai: { by: "ai", what: null, work: null } }),
      brick(4, { after: [{ seq: 3 }, { seq: 9 }] }),
      brick(5, { postedJobId: "elsewhere" }),
    ];
    const nodes = mapNodes(jobs, deps, bricks);
    expect(nodes.map((n) => n.id)).toEqual(["a", "b", "p1:2", "p1:3", "p1:4"]);
    expect(nodes.find((n) => n.id === "b")).toMatchObject({ state: "waiting", after: ["a"], href: "/jobs/B" });
    expect(nodes.find((n) => n.id === "p1:2")).toMatchObject({ state: "done", after: ["a"], ai: { state: "done", href: "/studio/p1/ai/w1" }, frees: 1 });
    expect(nodes.find((n) => n.id === "p1:3")).toMatchObject({ state: "draft", ai: { state: "idle", href: null } });
    expect(nodes.find((n) => n.id === "p1:4")).toMatchObject({ ai: null, after: ["p1:3"] }); // a seq the plan does not have links nothing
  });

  it("adds two marked sample AI bricks only when nothing on the map is Pantara AI's", () => {
    const nodes = mapNodes([job("a", "done"), job("b", "open")], [{ job_id: "b", depends_on_job_id: "a" }], []);
    const s = withSamples(nodes, "/studio?project=x");
    expect(s.filter((n) => n.sample).map((n) => [n.id, n.after])).toEqual([["sample:brand", []], ["sample:launch", ["b"]]]);
    expect(s.every((n) => !n.sample || (n.ai && n.href === "/studio?project=x"))).toBe(true);
    expect(withSamples(s, "/x")).toBe(s);
    expect(withSamples([], "/x").find((n) => n.id === "sample:launch")!.after).toEqual(["sample:brand"]);
  });

  it("lays nodes out in columns by depth, centres a short column, and keeps a column for the add place", () => {
    const nodes = [{ id: "a", after: [] }, { id: "b", after: [] }, { id: "c", after: ["a", "b"], state: "draft" as const }, { id: "d", after: ["c", "loop"] }];
    const l = layoutMap(nodes, true);
    expect(l.cols).toBe(3);
    expect([l.at.a!.col, l.at.b!.col, l.at.c!.col, l.at.d!.col]).toEqual([0, 0, 1, 2]);
    expect(l.at.c!.y).toBe((l.at.a!.y + l.at.b!.y) / 2); // the one-node column sits centred against the two
    expect(l.edges.map((e) => `${e.from}>${e.to}`)).toEqual(["a>c", "b>c", "c>d"]);
    expect(l.add.x).toBe(NODE.padX + 3 * (NODE.w + NODE.col));
    expect(l.width).toBe(NODE.padX * 2 + 3 * NODE.w + NODE.addW + 3 * NODE.col);
    expect(layoutMap(nodes).width).toBe(NODE.padX * 2 + 3 * NODE.w + 2 * NODE.col);
    expect(layoutMap([], true)).toMatchObject({ cols: 0, edges: [], add: { x: NODE.padX } });
  });

  it("wraps a long step into sub-columns of at most four, keeps its links, and fits a drawing by whole columns", () => {
    const nine = [{ id: "r", after: [] as string[] }, ...Array.from({ length: 9 }, (_, i) => ({ id: `n${i}`, after: ["r"] }))];
    const l = layoutMap(nine, true);
    const xs = new Set(Array.from({ length: 9 }, (_, i) => l.at[`n${i}`]!.x));
    expect(xs.size).toBe(3); // 9 at 4 a column: three columns of three
    expect(new Set(Array.from({ length: 9 }, (_, i) => l.at[`n${i}`]!.col))).toEqual(new Set([1]));
    expect(l.edges).toHaveLength(9);
    expect(l.height).toBe(NODE.padTop + 3 * NODE.h + 2 * NODE.row + NODE.padBottom);
    expect(layoutMap(nine, true, 4, true).add.x).toBeLessThan(l.add.x); // tucked into the last step, not a column of its own
    expect(layoutFor(nine, true, { width: 700, height: 600 }).width).toBeLessThanOrEqual(l.width);
    const six = layoutMap(Array.from({ length: 6 }, (_, i) => ({ id: `s${i}`, after: i ? [`s${i - 1}`] : [] })));
    const v = fitView(six, { width: 902, height: 460 }, 16, READABLE);
    const [end, next] = six.cuts.filter(([e]) => e * v.k + v.x <= 902 - 16).at(-1)!;
    expect(next * v.k + v.x).toBeGreaterThanOrEqual(902 - 40); // the next step starts under the right edge's fade, none is cut across
    expect(end * v.k + v.x).toBeLessThanOrEqual(902 - 16);
  });

  it("survives a loop and lights a node's whole chain", () => {
    const loop = [{ id: "a", after: ["b"] }, { id: "b", after: ["a"] }];
    expect(Object.keys(layoutMap(loop).at).sort()).toEqual(["a", "b"]);
    const nodes = [{ id: "a", after: [] }, { id: "b", after: ["a"] }, { id: "c", after: ["b"] }, { id: "x", after: [] }];
    expect([...chainOf(nodes, "b")].sort()).toEqual(["a", "b", "c"]);
  });

  it("fits the drawing to its box and zooms about a point", () => {
    const v = fitView({ width: 1000, height: 400 }, { width: 532, height: 400 });
    expect(v.k).toBe(0.5);
    expect(v).toMatchObject({ x: 16, y: 100 });
    expect(fitView({ width: 100, height: 100 }, { width: 1000, height: 1000 }).k).toBe(1.1); // never blown up past a little over life size
    expect(zoomAt({ x: 0, y: 0, k: 1 }, 1.5, 100, 50)).toEqual({ x: -50, y: -25, k: 1.5 }); // the point under the pointer stays put
    expect(zoomAt({ x: 0, y: 0, k: 1 }, 9, 0, 0).k).toBe(ZOOM.max);
  });

  it("opens on the whole drawing when it reads, else on step 1 at a size that reads; the box grows with the drawing within bounds", () => {
    expect(startView({ width: 500, height: 200 }, { width: 900, height: 500 })).toEqual(fitView({ width: 500, height: 200 }, { width: 900, height: 500 }));
    const phone = startView({ width: 1400, height: 300 }, { width: 358, height: 420 });
    expect(phone).toEqual({ k: READABLE, x: 16, y: (420 - 300 * READABLE) / 2 }); // a phone opens on the first column, legible, and pans for the rest
    expect([boxHeight({ height: 100 }), boxHeight({ height: 400 }), boxHeight({ height: 2000 })]).toEqual([500, 560, 620]);
    expect(zoomAt({ x: 0, y: 0, k: 1 }, 0.01, 0, 0).k).toBe(ZOOM.min);
  });
});

describe("the run preview", () => {
  const nodes = withSamples(mapNodes([job("a", "open")], [], [brick(2, { ai: { by: "ai", what: null, work: { state: "running", href: "/w" } } })]), "/s");

  it("Pantara AI first takes every brick it could make, earliest step first; Only what I pick takes the picked ones", () => {
    // a brick already being made is not made twice; a market job is never Pantara AI's
    expect(nodes.filter(aiAble).map((n) => n.id)).toEqual([]); // the plan has an AI brick, so no samples are drawn, and it is running
    const s = withSamples(mapNodes([job("a", "open")], [], []), "/s");
    expect(runList(s, "ai", new Set())).toEqual(["sample:brand", "sample:launch"]);
    expect(runList(s, "pick", new Set(["sample:launch", "a"]))).toEqual(["sample:launch"]);
    expect(runList(s, "pick", new Set())).toEqual([]);
  });

  it("makes two at a time, starts the next as one finishes, and ends", () => {
    let s = startRun(["x", "y", "z"]);
    expect(s).toMatchObject({ phase: "running", active: ["x", "y"], queue: ["z"] });
    let r = tick(s, RUN_MS / 2); s = r.state;
    expect(r.justFinished).toEqual([]);
    expect(overall(s)).toBeCloseTo(1 / 3);
    r = tick(s, RUN_MS / 2); s = r.state;
    expect(r.justFinished).toEqual(["x", "y"]);
    expect(s).toMatchObject({ phase: "running", active: ["z"], queue: [] });
    r = tick(s, RUN_MS * 5); s = r.state;
    expect(r.justFinished).toEqual(["z"]);
    expect(s).toMatchObject({ phase: "done", finished: ["x", "y", "z"] });
    expect(tick(s, 100).state).toBe(s);
    expect(startRun([])).toBe(IDLE);
  });
});
