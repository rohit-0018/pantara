// The restyle after Kirill's review (2026-11-22: "filled gradients and excessive AI-style coloring were viewed as inconsistent"): the depth
// pass's decorative gradients, glows, sheens and drifting blobs are flat on these pages, a hovered element never moves out from under the
// cursor (house rule 2026-10-29), and a toast reads in both themes. Functional gradients stay: the wizard's segment rules are a
// repeating pattern, not a fill.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { TOAST_CLASS } from "../Toasts";

const read = (f: string) => readFileSync(path.resolve(__dirname, "../../..", f), "utf8");
const CSS = [
  "src/app/(member)/capital/capital.css", "src/app/(member)/(home)/home-depth.css", "src/app/(member)/societies/new/new-society.css",
  "src/app/(operator)/ops/ops.css", "src/app/(public)/faucet/faucet.css", "src/app/(public)/help/help.css", "src/app/(public)/promises/promises.css",
  "src/modules/accounts/ui/entry.css", "src/modules/accounts/ui/onboarding/wizard.css", "src/modules/accounts/ui/settings/hero.css",
  "src/modules/agent/ui/sidebar.css", "src/modules/agent/ui/templates.css", "src/modules/assistant/ui/assistant.css",
  "src/modules/public/ui/front.css", "src/modules/pairs/ui/pair.css", "src/modules/search/ui/search.css", "src/ui/fx/fx.css",
];
const TSX = [
  "src/modules/premium/ui/Stage.tsx", "src/modules/premium/ui/YourPlan.tsx", "src/modules/premium/ui/Compare.tsx", "src/modules/moderation/ui/TrustSide.tsx",
  "src/modules/accounts/ui/EntryCard.tsx", "src/modules/accounts/ui/settings/Hero.tsx", "src/app/(member)/capital/page.tsx",
];
/** the innermost `selector { body }` blocks, comments dropped */
const rules = (css: string) => [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1]!.trim(), body: m[2]! }));

describe("flat surfaces (restyle 2026-11-23)", () => {
  it.each(CSS)("%s paints no decorative gradient", (f) => {
    // the one exception: House's two premium buttons in the Studio's column, their ground, beam and shine, at the client's ask (call
    // 2026-11-26, 10:26: "both of them need to have a premium animation around it"; user 2026-11-27); a gradient anywhere else still fails
    const css = read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/[^{}]*\.house-(word|btn|chip)\b[^{}]*\{[^{}]*\}/g, "");
    expect(css).not.toMatch(/radial-gradient|conic-gradient/);
    expect(css.replace(/repeating-linear-gradient\(/g, "")).not.toMatch(/linear-gradient\(/);
  });

  it.each(CSS)("%s never moves the hovered element itself", (f) => {
    const moved = rules(read(f)).filter((r) => r.sel.split(",").some((s) => /:hover(:not\([^)]*\))*$/.test(s.trim())) && /\b(transform|translate|scale)\s*:/.test(r.body));
    expect(moved.map((r) => r.sel)).toEqual([]);
  });

  it.each(TSX)("%s draws no gradient, glow blob or sheen", (f) => {
    const src = read(f);
    expect(src).not.toMatch(/(radial|linear|conic)-gradient\(/);
    expect(src).not.toMatch(/fx-sheen|BorderBeam|entry-glow|sh-glow|capital-glow/);
  });

  it("the sheen and the border beam are no-ops, their classes kept for the pages that still carry them", () => {
    const fx = rules(read("src/ui/fx/fx.css"));
    expect(fx.find((r) => r.sel === ".fx-sheen")?.body).toMatch(/display:\s*none/);
    expect(fx.find((r) => r.sel === ".fx-beam")?.body).toMatch(/display:\s*none/);
  });

  it("a toast is a surface chip, never the ink (white at night)", () => {
    expect(TOAST_CLASS).toContain("bg-surface");
    expect(TOAST_CLASS).toContain("text-ink");
    expect(TOAST_CLASS).not.toMatch(/\bbg-ink\b|\btext-paper\b/);
  });

  it("Help and Promises stick below the sticky top bar, not under it", () => {
    expect(read("src/app/(public)/help/page.tsx")).toContain("lg:sticky lg:top-[88px]");
    expect(read("src/app/(public)/promises/page.tsx")).toContain("lg:sticky lg:top-[88px]");
    expect(read("src/app/(public)/help/page.tsx") + read("src/app/(public)/promises/page.tsx")).not.toMatch(/lg:sticky lg:top-4\b/);
  });
});
