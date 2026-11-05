import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Order } from "../ui/Order";
import { stepsOf } from "../steps";
import type { ProjectView } from "../project-queries";

const W = 196, HT = 84;

function draw(ids: string[], waits: [string, string][]) {
  const jobs = ids.map((id) => ({ id, code: id, title: id, state: "open", derived: "open", price: 1000n, currency: "GBP", hue_solid: "#888", mine: false }));
  const deps = waits.map(([job_id, depends_on_job_id]) => ({ job_id, depends_on_job_id }));
  const o = stepsOf(jobs, deps);
  const html = renderToStaticMarkup(<Order p={{ jobs: o.rows, steps: o.steps, deep: o.deep, deps } as unknown as ProjectView} />);
  const cards = [...html.matchAll(/<a [^>]*>/g)].map((m) => m[0]).filter((t) => t.includes('href="/jobs/')).map((t) => {
    const st = Object.fromEntries(t.match(/style="([^"]+)"/)![1]!.split(";").map((kv) => kv.split(":")).map(([k, v]) => [k, parseFloat(v ?? "")]));
    return { code: t.match(/href="\/jobs\/([^"]+)"/)![1]!, x: st.left!, y: st.top! };
  });
  const lines = [...html.matchAll(/<path d="(M [^"]+)"/g)].map((m) => {
    const t = m[1]!.split(" "); let x = 0, y = 0; const pts: [number, number][] = [];
    for (let i = 0; i < t.length; i += 2) { if (t[i] === "M") { x = +t[i + 1]!; y = +t[i + 2]!; i++; } else if (t[i] === "H") x = +t[i + 1]!; else y = +t[i + 1]!; pts.push([x, y]); }
    return pts;
  });
  const through = lines.flatMap((pts) => pts.slice(1).flatMap(([x2, y2], i) => {
    const [x1, y1] = pts[i]!;
    return cards.filter((c) => Math.max(x1, x2) > c.x + 1 && Math.min(x1, x2) < c.x + W - 1 && Math.max(y1, y2) > c.y + 1 && Math.min(y1, y2) < c.y + HT - 1).map((c) => c.code);
  }));
  return { html, lines, through };
}

describe("the order draws each wait once and never across a card (PR #26)", () => {
  it("a wait already implied by a chain is not drawn again", () => {
    expect(draw(["A", "B", "C"], [["B", "A"], ["C", "B"], ["C", "A"]]).lines).toHaveLength(2);
  });

  it("a wait that skips a step runs outside the cards, not through the one in between", () => {
    const { lines, through } = draw(["A", "X", "B", "C"], [["B", "X"], ["C", "B"], ["C", "A"]]);
    expect(lines).toHaveLength(3);
    expect(through).toEqual([]);
    expect(lines.some((pts) => pts.some(([, y]) => y < 0))).toBe(true);
  });

  it("two waits that skip steps never share a track, and the box makes room for both", () => {
    const { html, lines, through } = draw(["A", "X", "Z", "B", "B2", "C", "D"], [["B", "X"], ["B2", "Z"], ["C", "A"], ["C", "B"], ["D", "Z"], ["D", "B2"], ["D", "A"]]);
    expect(through).toEqual([]);
    const lanes = lines.filter((pts) => pts.length > 4).map((pts) => pts[2]![1]);
    expect(new Set(lanes).size).toBe(lanes.length);
    expect(html).toMatch(/margin-(top|bottom):6px/);
  });

  it("a wait on a job not in the drawing never hides a real line", () => {
    expect(draw(["A", "B"], [["B", "A"], ["B", "ghost"], ["ghost", "A"]]).lines).toHaveLength(1);
  });
});
