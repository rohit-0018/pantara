// @spec Checklist 34 · Long work runs in the background and always finishes: progress shows the moment Run is pressed (34.2), and the
// finished work appears on the brick, with the run's line saying where it is (34.4).
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/project-map", () => ({ quoteRunAction: async () => ({ ok: true }), runWithEditsAction: async () => ({ ok: true, says: "" }), runProjectAction: async () => ({ ok: true, says: "" }) }));
vi.mock("@/app/_actions/studio", () => ({ setByAction: async () => ({ ok: true }) }));
vi.mock("@/app/_actions/studio-ai", () => ({ workLiveAction: async () => null }));
const live = vi.hoisted(() => ({ w: null as unknown }));
vi.mock("@/modules/agent/ui/useWorkLive", async (orig) => ({ ...(await orig<object>()), useWorkLive: () => ({ w: live.w, gone: false, now: Date.now() }) }));

import { aiShownOf } from "../ui/ProjectMap";
import { afterRun, FINISHED_SAYS } from "../ui/RunProject";
import { STARTING_SHARE } from "../ui/run-context";
import { NodeCard } from "../ui/map/NodeCard";
import type { MapNode } from "../map";

const node = (ai: MapNode["ai"]) => ({
  id: "plan-1:2", kind: "brick", title: "Shop name, logo and brand look", code: "#2", field: { name: "Design", solid: "#ff9159", deep: "#a3522b" }, state: "draft",
  label: "Not started", after: [], price: "30 credits", holder: null, due: null, href: "/studio/plan-1", waitsOn: [], blockedBy: [], unseenBlockers: 0, frees: 0, planId: "plan-1", seq: 2, ai,
}) as unknown as MapNode;
const read = (f: string) => readFileSync(f, "utf8");

describe("progress shows as soon as Run is pressed (34.2)", () => {
  it("a brick just started reads as being made, its bar moving, before the server's next read", () => {
    const n = node({ state: "idle", href: null, what: "Logo" });
    expect(aiShownOf(n, null, {})).toEqual({ state: "idle" });
    expect(aiShownOf(n, new Set(["plan-1:2"]), {})).toEqual({ state: "running", progress: STARTING_SHARE });
    expect(aiShownOf(n, new Set(["plan-1:9"]), {})).toEqual({ state: "idle" });
    // a piece made before and made again reads as being made too
    expect(aiShownOf(node({ state: "done", href: "/studio/plan-1/ai/w1", what: null }), new Set(["plan-1:2"]), {})?.state).toBe("running");
  });
  it("once the server says it runs, its own bar stands", () => {
    expect(aiShownOf(node({ state: "running", href: "/studio/plan-1/ai/w1", what: null }), new Set(["plan-1:2"]), { w1: 0.4 })).toEqual({ state: "running", progress: 0.4 });
  });
  it("the press says which bricks start before the write, and a refusal takes them back", () => {
    const run = read("src/modules/projects/ui/RunProject.tsx");
    expect(run.indexOf("sayStarting(quotes!.list")).toBeGreaterThan(-1);
    expect(run.indexOf("sayStarting(quotes!.list")).toBeLessThan(run.indexOf("await runWithEditsAction"));
    expect(run).toMatch(/if \(!o\.ok\) \{ sayStarting\(\[\]\)/);
    const made = read("src/modules/projects/ui/MadeHere.tsx");
    expect(made).toMatch(/sayStarting\(\[`\$\{a\.planId\}:\$\{a\.seq\}`\]\)/);
    expect(made).toMatch(/if \(!o\.ok\) sayStarting\(\[\]\)/);
  });
});

describe("the finished work appears on the brick (34.4)", () => {
  const at = { x: 0, y: 44, col: 0 };
  const card = (ai: MapNode["ai"], shown: ReturnType<typeof aiShownOf>) =>
    renderToStaticMarkup(<NodeCard n={node(ai)} at={at} ai={shown} picking={false} pickable={false} selected={false} dim={false} onPress={() => {}} onFocus={() => {}} />);

  it("a made logo is drawn on its brick, with room kept for it beside the title", () => {
    live.w = { id: "w1", state: "done", form: "visual", svg: "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 10 10\"><rect width=\"10\" height=\"10\"/></svg>", preview: null, excerpt: null };
    const html = card({ state: "done", href: "/studio/plan-1/ai/w1", what: null }, { state: "done" });
    expect(html).toContain("data-made-still");
    expect(html).toMatch(/<img src="data:image\/svg\+xml/);
    expect(html).toContain("pr-11");
  });
  it("nothing is drawn while it is made, or before the piece is read", () => {
    live.w = { id: "w1", state: "running", form: "visual", svg: null, preview: null, excerpt: null };
    expect(card({ state: "running", href: "/studio/plan-1/ai/w1", what: null }, { state: "running", progress: 0.3 })).not.toContain("data-made-still");
    live.w = null;
    expect(card({ state: "done", href: "/studio/plan-1/ai/w1", what: null }, { state: "done" })).not.toContain("data-made-still");
  });
  it("the run's line says where the work is once the last piece lands, and keeps what it said of the Market", () => {
    const says = { ok: true, text: "Pantara AI is making 2 pieces: 40 credits used, 28,821 left. Posted 3 jobs." };
    expect(afterRun(2, 1, says)).toBe(says);
    expect(afterRun(1, 0, says)).toEqual({ ok: true, text: `${FINISHED_SAYS} Posted 3 jobs.` });
    expect(afterRun(0, 2, says)).toBe(says); // the refresh that first shows them being made changes nothing
    const refused = { ok: false, text: "Pantara AI is making none." };
    expect(afterRun(1, 0, refused)).toBe(refused);
  });
  it("a finished piece's Download reads in both themes: its own fill, never laid over the ghost button's", () => {
    const f = read("src/modules/projects/ui/WorkResult.tsx");
    expect(f).not.toMatch(/\$\{ghost\} bg-ink/);
    expect(f).toMatch(/download className=\{solid\}/);
  });
});
