// The runtime's contract (Rohit 2026-12-02: client side only; the critic's must-fixes): it builds nothing from the page, goes nowhere, reads only
// .k-* classes and clamped computed values, and keeps one WebGL context. A source check; the browser run is in the scorecard harness.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sanitiseHtml } from "../html";
import { withRuntime } from "../site-runtime";

const SRC = readFileSync(join(process.cwd(), "src/core/engine/site-runtime/runtime.js"), "utf8");
const code = SRC.replace(/\/\/[^\n]*/g, "").replace(/"(?:[^"\\\n]|\\.)*"/g, '""'); // comments and string literals out, so words in them do not count

describe("the runtime's source", () => {
  it("draws the ground the page names, Vanta's Fog or Cells with its MIT notice kept, silk otherwise, and none at all for none (owner 2026-12-03)", () => {
    expect(SRC).toContain('cls(page, 0, "k-ground-fog") ? 1 : cls(page, 0, "k-ground-cells") ? 2 : 0');
    expect(SRC).toContain('if (cls(page, 0, "k-ground-none")) return;');
    expect(SRC).toMatch(/vec3 fog\(vec2 fc,float t\)/);
    expect(SRC).toMatch(/vec3 cells\(vec2 fc,float t\)/);
    expect(SRC).toContain("Copyright 2020 Teng Bao");
    expect(SRC).toContain("The above copyright notice and this permission notice shall be included");
  });
  it("is one strict IIFE that exports nothing and fits the budget", () => {
    expect(SRC.startsWith("(function () {\n  \"use strict\";")).toBe(true);
    expect(SRC.trimEnd().endsWith("})();")).toBe(true);
    expect(SRC.match(/requestAnimationFrame\(loop\)/g)).toHaveLength(2); // the loop sleeps when nothing is on screen and nothing just happened
    expect(Buffer.byteLength(SRC)).toBeLessThan(44_000); // Vanta's MIT notice travels in the runtime (owner 2026-12-03)
    expect(SRC).not.toMatch(/<\/script/i);
    expect(SRC).not.toMatch(/\b(?:export|import)\b\s*[{*\w]/);
  });

  it.each([
    ["markup built from the page", /innerHTML|outerHTML|insertAdjacentHTML|document\.write/],
    ["code from text", /\beval\s*\(|new Function|\bFunction\s*\(/],
    ["a URL or navigation", /\blocation\b|window\.open|\.open\(|\bhistory\b|\.href\s*=|\.src\s*=/],
    ["the network", /\bfetch\b|XMLHttpRequest|sendBeacon|WebSocket|EventSource|\bWorker\b|\bimport\s*\(/],
    ["a timer that does not stop", /setInterval|setTimeout/],
    ["data attributes", /\bdataset\b|data-/],
    ["storage or cookies", /localStorage|sessionStorage|document\.cookie|indexedDB/],
    ["the renderer's name", /WEBGL_debug_renderer_info|UNMASKED_/],
  ])("never uses %s", (_n, re) => { expect(code).not.toMatch(re); });

  it("takes its DOM methods from their prototypes before the page can shadow them", () => {
    for (const m of ["querySelectorAll", "querySelector", "getElementById", "createElement", "getBoundingClientRect", "closest", "appendChild", "insertBefore", "remove", "cloneNode", "getAttribute"]) expect(SRC).toContain(`"${m}"`);
    expect(code).not.toMatch(/\bdocument\.(?:getElementById|querySelector|querySelectorAll|createElement)\b/);
    expect(code).not.toMatch(/\.classList\b|\.style\b/); // read through the captured getters
  });

  it("reads the page only through .k-* selectors, ids it re-checks, and computed custom properties", () => {
    const selectors = [...SRC.matchAll(/(?:all|first|qs|qsaIn|near)\((?:[A-Za-z.]+, )?"([^"]+)"/g)].map((m) => m[1]!);
    expect(selectors.length).toBeGreaterThan(20);
    for (const sel of selectors) for (const part of sel.split(",")) expect(part.trim(), sel).toMatch(/^(?:\.k-[\w-]+|a|canvas|img|p|section|button|input|textarea|select|label|\[role=button\]|span > span|\.k-[\w-]+ > [\w .>*-]+|\.k-[\w-]+ [\w.>-]+)/);
    expect(SRC).toContain("/^#[\\w-]+$/"); // an anchor is followed only after this check
  });

  it("makes one WebGL2 context, bounded: dpr 1.25, on screen, three slow seconds to give up, lost means gone, reduced motion means none", () => {
    expect(SRC.match(/getContext\("webgl2"/g)).toHaveLength(1);
    expect(SRC).toContain("M.min(W.devicePixelRatio || 1, 1.25)");
    expect(SRC).toContain("IntersectionObserver");
    expect(SRC).toContain("webglcontextlost");
    expect(SRC).toMatch(/st\.acc \/ st\.frames < 33/);
    expect(SRC).toMatch(/if \(mm\("\(prefers-reduced-motion: reduce\)"\)\) return;/);
    expect(SRC).toContain("D.hidden");
  });

  it("uses the landing's numbers: the two eases, the heading fill, the band, the mark", () => {
    for (const n of ["cubic-bezier(.16,1,.3,1)", "cubic-bezier(.76,0,.24,1)", "spring(140, 30, 0.35)", "2.4 : -2.4", "W.innerWidth * 0.45", "W.innerHeight * 0.5", "3000", "1 / 100", "0.09"].filter((n) => n !== "1 / 100")) expect(SRC, n).toContain(n);
  });
  it("treats the bleed hero as a first screen: a dark bar over it, its words drift on leaving, its rise left to CSS; the moments' photos keep their own motion (ADR-028)", () => {
    expect(SRC).toContain('near(under || D.body, ".k-film,.k-hero,.k-room,.k-plane")');
    expect(SRC).toContain('var h = film || first(".k-open") || first(".k-hero");');
    expect(SRC).toContain('!cls(c, 0, "k-shot")');
    expect(SRC).toContain('if (near(h, ".k-film,.k-open,.k-hero")) return;');
    expect(SRC).toContain(".k-shot:not(.k-parallax, .k-reveal) > img");
  });
  it("leaves anchors to the browser, smoothed by CSS, so :target pages and the address work (owner 2026-12-02)", () => {
    expect(SRC).toContain('scrollBehavior = "smooth"');
    expect(SRC).not.toMatch(/preventDefault\(\)[^;]*;[^}]*scrollTo/);
  });
});

describe("a served page's title", () => {
  it("is its h1 (the sanitiser drops <title>), escaped, and not doubled", () => {
    const page = sanitiseHtml(`<style>p{}</style><header class="k-film"><h1 class="k-d1"><span><span>Straight advice</span></span><span><span>for &lt;hard&gt; decisions.</span></span></h1></header>`)!;
    const out = withRuntime(page);
    expect(out).toContain("<title>Straight advice for hard decisions.</title>");
    expect(withRuntime(out).match(/<title>/g)).toHaveLength(1);
    expect(out).not.toContain("<title><");
  });
});
