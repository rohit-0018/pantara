import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { Monogram, markRadius } from "../ui/wire/Monogram";

describe("the Wire's marks and motion (user 2026-11-27)", () => {
  it("a company's mark is a rounded square as everywhere in the app, never a circle", () => {
    // @spec §The feed (user 2026-11-27: "rounded icons like in our app")
    expect([40, 32, 24, 20, 16].map(markRadius)).toEqual([10, 10, 10, 5, 4]);
    const html = renderToStaticMarkup(<Monogram name="Dev Co" size={40} />);
    expect(html).toContain("border-radius:10px");
    expect(html).not.toContain("rounded-full");
    expect(html).toContain(">DC<");
  });

  it("each act's motion waits for the pointer, a press or a change, inside reduced motion's guard; the liked look alone never animates", () => {
    // @spec §The feed (user 2026-11-27: "animations for each action")
    const css = readFileSync(path.join(process.cwd(), "src/modules/feed/ui/wire/wire-depth.css"), "utf8");
    const guarded = [...css.matchAll(/@media \(prefers-reduced-motion: no-preference\) \{([\s\S]*?)\n\}/g)].map((m) => m[1]).join("\n");
    for (const sel of [".wa-reply[aria-expanded=\"true\"]", ".wa-quote[aria-expanded=\"true\"]", ".wl-wrap[data-like=\"up\"] .wa-i svg", ".wl-wrap[data-like=\"down\"] .wa-n", ".wa-views:hover .wa-bar", ".wa-offer[aria-expanded=\"true\"] .wa-plus", ".wa-share[data-said] .wa-arrow", ".wire-more > summary:hover .wa-dot", ".act-fold[data-open] .act-panel"])
      expect(guarded, sel).toContain(sel);
    // the liked look itself never animates: the like's motion keys off the press (data-like, set only by a press), so a page that loads
    // with a liked heart plays nothing
    for (const m of css.matchAll(/([^{}]*\.wl[^{}]*)\{([^}]*)\}/g)) if (m[2]!.includes("animation")) expect(m[1], m[1]).toMatch(/data-like|:active/);
    expect(css.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/g, "")).not.toMatch(/animation: wa-/);
  });
});
