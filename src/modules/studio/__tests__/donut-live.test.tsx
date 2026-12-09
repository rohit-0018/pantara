// Home's Your work donut answers the pointer and a press (user 2026-12-01: "when hovered it should kind of expand as well as get
// highlighted", "same when I click this chart"): the large one is the live donut, its legend rows buttons, the total in the middle until a
// part is picked; a card's small donut stays still.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { ChartView } from "../ui/analytics/charts";

const segs = [{ label: "Late", value: 4, color: "#e11d48", note: "4" }, { label: "Your move", value: 1, color: "#ff4d2e", note: "1" }, { label: "Done", value: 6, color: "#12b76a", note: "6" }];
const css = readFileSync(path.resolve(__dirname, "../../../app/globals.css"), "utf8");

describe("the live donut (user 2026-12-01)", () => {
  it("the large donut is live: each part and each legend row can be picked, the middle says the total until one is", () => {
    const html = renderToStaticMarkup(<ChartView big chart={{ kind: "donut", segs, label: "Your work" }} />);
    expect(html.match(/class="draw-seg donut-seg cursor-pointer"/g)).toHaveLength(3);
    expect(html.match(/<button type="button" aria-pressed="false"/g)).toHaveLength(3);
    expect(html).toMatch(/donut-figure[^>]*>(?:<span[^>]*>)?11(?:<\/span>)?<\/b><span[^>]*>jobs<\/span>/); // the total counts up in its own span (2026-12-08)
    expect(renderToStaticMarkup(<ChartView chart={{ kind: "donut", segs, label: "Your work" }} />)).not.toContain("donut-seg"); // a card's stays still
  });
  it("a picked part steps out and thickens, the rest step back, and reduced motion keeps the look without the glide", () => {
    expect(css).toMatch(/\.donut-seg\[data-off\] \{ opacity: \.32; \}/);
    expect(css).toMatch(/\.donut-row\[data-on\] \{ background: color-mix\(in srgb, var\(--seg\) 14%, transparent\); \}/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\r?\n  \.donut-seg \{ transition:/);
    expect(css).toMatch(/\.split-seg:hover \{ flex-grow: calc\(var\(--g, 1\) \+ var\(--sum, 1\) \* \.12\); height: 180%;/); // the bars widen and stand taller
  });
});
