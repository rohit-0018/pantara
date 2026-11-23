// The restyle after Kirill's review (2026-11-22: "filled gradients and excessive AI-style coloring were viewed as inconsistent"), second lane:
// the job's money rail, the post page's head, Money, the Project page and map, the Race, the record's credential and plaques, the Members'
// Hall and the Studio plan's head are flat; a hovered element never moves out from under the cursor (house rule 2026-10-29); the inks on the
// fixed light metals stay dark in both themes; and the sticky columns clear the member's sticky top bar (56px). Functional gradients stay:
// the rail's dashes and the map's dot grid are patterns, the map's AI light is two hard-edged arcs, the keyhole is a drawn shape.
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

const read = (f: string) => readFileSync(path.resolve(__dirname, "../../..", f), "utf8");
const CSS = [
  "src/modules/jobs/ui/job/rail.css", "src/modules/jobs/ui/post/post.css", "src/modules/messages/ui/inbox/thread-depth.css",
  "src/modules/money/ui/money/money-depth.css", "src/modules/money/ui/money/vault-line.css", "src/modules/projects/ui/map.css",
  "src/modules/projects/ui/project.css", "src/modules/race/ui/depth.css", "src/modules/race/ui/stage.css",
  "src/modules/records/ui/record/depth.css", "src/modules/records/ui/record/plaque.css", "src/modules/societies/ui/hall.css",
  "src/modules/studio/ui/plan-page.css",
];
const TSX = [
  "src/modules/money/ui/money/MoneyView.tsx", "src/modules/money/ui/money/Stands.tsx", "src/modules/projects/ui/Overview.tsx",
  "src/modules/race/ui/Aside.tsx", "src/modules/race/ui/Podium.tsx", "src/modules/studio/ui/PlanHead.tsx",
];
/** the innermost `selector { body }` blocks, comments dropped */
const rules = (css: string) => [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1]!.trim(), body: m[2]! }));
/** what is left of a stylesheet once its functional gradients are taken out */
const decorative = (f: string) => rules(read(f))
  .filter((r) => !/^\.(pm-dots|hall-keyhole)$/.test(r.sel)) // a dot grid; a keyhole drawn with hard stops
  .map((r) => r.body.replace(/repeating-linear-gradient\(/g, "").replace(/linear-gradient\(#000 0 0\)/g, "")) // dashes; a mask's solid layer
  .map((b) => b.replace(/conic-gradient\(from var\(--pm-a\)[^;]*\)/g, "")) // the map's hard-edged arcs, checked on their own below
  .join("\n");
const hex = (c: string) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lum = (c: string) => hex(c).map((x) => { const v = x / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i]!, 0);
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
const prop = (body: string, name: string) => new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i").exec(body)?.[1];

describe("flat rooms (restyle 2026-11-23, lane b)", () => {
  it.each(CSS)("%s paints no decorative gradient, grain or glow filter", (f) => {
    const css = decorative(f);
    expect(css).not.toMatch(/(radial|linear|conic)-gradient\(/);
    expect(css).not.toMatch(/var\(--grain\)|--lift-pop|text-shadow|drop-shadow\(0 [1-9]/);
  });

  it.each(CSS)("%s never moves the hovered element itself", (f) => {
    const moved = rules(read(f)).filter((r) => r.sel.split(",").some((s) => /:hover(:not\([^)]*\))*$/.test(s.trim())) && /\b(transform|translate|scale)\s*:/.test(r.body));
    expect(moved.map((r) => r.sel)).toEqual([]);
  });

  it.each(TSX)("%s draws no gradient, glow, sheen or lift-pop", (f) => {
    const src = read(f);
    expect(src).not.toMatch(/(radial|linear|conic)-gradient\(/);
    expect(src).not.toMatch(/fx-sheen|race-beam|--lift-pop|inset_0_1px_0_rgba\(255,255,255/);
    expect(src).not.toMatch(/\bhoverable\b/); // .hoverable lifts the hovered element itself
  });

  it("the map's AI light is two hard-edged persimmon arcs, not a fade", () => {
    const light = /conic-gradient\(from var\(--pm-a\),([^;]*)\);/.exec(read("src/modules/projects/ui/map.css"))![1]!;
    const stops: string[] = []; let depth = 0, cur = "";
    for (const ch of light) { depth += ch === "(" ? 1 : ch === ")" ? -1 : 0; if (ch === "," && depth === 0) { stops.push(cur.trim()); cur = ""; } else cur += ch; }
    stops.push(cur.trim());
    const at = stops.map((s) => /((?:\s+\d+%?)+)$/.exec(s)![1]!.trim().split(/\s+/).map(parseFloat));
    expect(at.length).toBe(4);
    expect(at[0]![0]).toBe(0);
    // each colour starts where the last one ended: no stretch between two colours, so nothing fades
    for (let i = 1; i < at.length; i++) expect(at[i]![0], stops[i]).toBe(at[i - 1]!.at(-1));
    expect(light).not.toMatch(/brand-soft|transparent \d+%/); // the old light faded to nothing between its bright stops
  });

  it("the Radar and its stylesheet, unused since the merge, are gone", () => {
    expect(existsSync(path.resolve(__dirname, "../../../src/modules/jobs/ui/work/Radar.tsx"))).toBe(false);
    expect(existsSync(path.resolve(__dirname, "../../../src/modules/jobs/ui/work/work-depth.css"))).toBe(false);
  });

  it("the podium writes its ordinal and line in the literal ink, which clears 4.5:1 on each step's metal", () => {
    const podium = read("src/modules/race/ui/Podium.tsx");
    expect(podium).toContain('const ON_METAL = "#1b1420"');
    expect(podium).toMatch(/race-step[^"]*"[^>]*style=\{\{ color: ON_METAL \}\}/);
    expect(podium).not.toMatch(/race-step[^>]*text-ink/);
    for (const r of rules(read("src/modules/race/ui/stage.css")).filter((x) => x.sel.startsWith(".race-entrant[data-place="))) {
      expect(ratio("#1b1420", prop(r.body, "--m2")!), r.sel).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("every ink on a plaque is fixed and clears 4.5:1 on brass and on pewter, so the plaques read at night", () => {
    const all = rules(read("src/modules/records/ui/record/plaque.css"));
    const brass = all.find((r) => r.sel === ".rec-plaque")!.body, pewter = all.find((r) => r.sel === '.rec-plaque[data-metal="pewter"]')!.body;
    for (const ink of ["--color-ink", "--color-ink-2", "--color-ink-3", "--color-verified-deep", "--color-gold-ink", "--color-iron-ink", "--color-verdigris-ink"]) {
      const c = prop(brass, ink);
      expect(c, ink).toBeDefined();
      for (const metal of [prop(brass, "--m2")!, prop(pewter, "--m2")!]) expect(ratio(c!, metal), `${ink} on ${metal}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(brass).toMatch(/background:\s*var\(--m2\)/);
    expect(all.some((r) => r.sel === "[data-night] .rec-plaque .state-mark")).toBe(true);
  });

  it("the sticky columns clear the member's sticky top bar instead of sliding under it", () => {
    const market = read("src/app/(public)/market/page.tsx");
    expect(market).toContain("lg:sticky lg:top-[60px]");
    expect(market).toContain("xl:sticky xl:top-[60px]");
    expect(market).toMatch(/const stick = actor \? STICK\.bar : STICK\.none/); // signed out, the bar scrolls away
    expect(read("src/modules/projects/ui/ProjectsGrid.tsx")).toContain("lg:sticky lg:top-[88px]");
    expect(read("src/modules/jobs/ui/post/PostDesk.tsx")).toContain("sticky top-[88px]");
    expect(read("src/modules/jobs/ui/post/PostDesk.tsx")).not.toMatch(/sticky top-4\b/);
    expect(read("src/modules/projects/ui/StickySide.tsx")).toContain("const TOP = 88;");
    const tabs = read("src/modules/records/ui/record/RecordTabs.tsx");
    expect(tabs).toContain('bar ? "top-[56px]" : "top-0"');
    expect(read("src/app/(public)/record/[handle]/page.tsx")).toContain("<RecordTabs tabs={tabs} bar={!!actor}>");
  });
});
