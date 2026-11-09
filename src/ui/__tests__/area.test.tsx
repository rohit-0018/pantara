import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";

vi.mock("next/link", async () => {
  const { createElement: h } = await import("react");
  return { default: ({ href, children, ...p }: { href: string; children?: React.ReactNode }) => h("a", { href, ...p }, children) };
});

import { Area, StackBar } from "../proto";

describe("Home's charts at rest", () => {
  it("a week with nothing breaks the line instead of drawing a zero (legacy draw.tsx Area)", () => {
    const html = renderToStaticMarkup(createElement(Area, { points: [3, 5, null, 4, 6, null, 2] }));
    expect(html.match(/fill="none"/g)).toHaveLength(2); // two runs drawn, the lone last week a cap
    expect(html).toContain('stroke-linecap="round"');
    expect(html).toContain("2 with nothing");
    const whole = renderToStaticMarkup(createElement(Area, { points: [3, 5, 4] }));
    expect(whole).not.toContain('preserveAspectRatio="none"'); // an unbroken run is Bklit's chart, not the run-by-run line
  });

  it("a whole of nothing still draws its track, and names every state at nought", () => {
    const html = renderToStaticMarkup(createElement(StackBar, { parts: [{ label: "Open", value: 0, hue: "#000" }, { label: "Taken", value: 0, hue: "#111" }], total: 0 }));
    expect(html).toContain("var(--color-line)");
    expect(html).toContain("Open <b"); expect(html).toContain("Taken <b");
  });
});
