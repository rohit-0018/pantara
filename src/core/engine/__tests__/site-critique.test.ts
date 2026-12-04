// A website's screenshot self-check (ADR-027): fixes parsed and capped, edits applied exactly once, anything doubtful leaves the page as it was.
import { describe, it, expect, vi, afterEach } from "vitest";
import { applyEdits, parseFixes, selfCheck, MAX_FIXES, type Fix } from "../site-critique";
import { withKit } from "../site-craft";
import type { ShotPort } from "../../ports/shot";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const PHOTO = `data:image/png;base64,${PNG.toString("base64")}`;
const page = withKit(`<html><head><style>.plans{display:flex}</style></head><body><div class="k-page"><section id="pricing"><div class="plans"><div>A</div><div>B</div></div><img src="${PHOTO}" alt="cup"></section></div></body></html>`)!;
const port = (n = 2): ShotPort & { seen: string[] } => { const seen: string[] = []; return { name: "fake", seen, async take(html) { seen.push(html); return { shots: Array.from({ length: n }, (_, i) => ({ viewport: i ? "phone" as const : "desktop" as const, at: 0, png: PNG })), facts: { desktop: { overflowPx: 0, unevenRows: [] } } }; } }; };
const fix: Fix = { section: "#pricing", viewport: "desktop", check: 3, severity: "high", see: "card B ends 80px above A", do: "stretch the cards" };
const reply = (json: unknown) => new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(json) }], usage: { input_tokens: 1000, output_tokens: 100 } }), { status: 200 });
const model = (...answers: unknown[]) => { const f = vi.fn(async () => reply(answers.shift())); vi.stubGlobal("fetch", f); return f; };

afterEach(() => { vi.unstubAllGlobals(); });

describe("parseFixes", () => {
  it("keeps well-formed fixes, high first, at most eight", () => {
    // @spec ADR-027 · critique JSON, at most 8 fixes, high first
    const low = { ...fix, severity: "low" }, bad = { ...fix, viewport: "tablet" };
    const out = parseFixes({ fixes: [low, bad, ...Array.from({ length: 10 }, () => fix), "x"] });
    expect(out).toHaveLength(MAX_FIXES);
    expect(out.every((f) => f.severity === "high")).toBe(true);
    expect(parseFixes(null)).toEqual([]);
  });
});

describe("applyEdits", () => {
  const html = `<style>.a{gap:8px}</style><nav><a href="#menu">Menu</a></nav><section id="menu"><p>{{kept:0}}</p><p>x</p><p>x</p></section>`;
  it("applies each edit when its find occurs exactly once", () => {
    expect(applyEdits(html, [{ find: ".a{gap:8px}", replace: ".a{gap:24px}" }])).toContain(".a{gap:24px}");
  });
  it("refuses an edit that is missing, repeated, or loses an id or a token", () => {
    // @spec ADR-027 · exact-once edits; nav ids and {{…}} slots unchanged
    expect(applyEdits(html, [{ find: "nowhere", replace: "y" }])).toBeNull();
    expect(applyEdits(html, [{ find: "<p>x</p>", replace: "<p>y</p>" }])).toBeNull();
    expect(applyEdits(html, [{ find: ' id="menu"', replace: "" }])).toBeNull();
    expect(applyEdits(html, [{ find: "{{kept:0}}", replace: "" }])).toBeNull();
    expect(applyEdits(html, [])).toBeNull();
  });
});

describe("selfCheck", () => {
  it("critiques the still page, applies the edits, sanitises them and keeps the photographs", async () => {
    // @spec ADR-027 · edit-based fix pass, sanitiseHtml after
    const f = model({ fixes: [fix] }, { edits: [{ find: ".plans{display:flex}", replace: ".plans{display:grid;align-items:stretch}" }, { find: "<div>B</div>", replace: "<div>B</div><script>alert(1)</script>" }] });
    const p = port();
    const out = await selfCheck(page, { port: p, logo: null, business: "Bean & Co" });
    expect(out.outcome).toBe("answered");
    if (out.outcome !== "answered") return;
    expect(p.seen[0]).toContain("animation:none!important"); // the still kit: no motion, no GPU
    expect(f).toHaveBeenCalledTimes(2);
    const critique = JSON.parse((f.mock.calls[0] as unknown as [string, { body: string }])[1].body);
    expect(critique.messages[0].content.filter((c: { type: string }) => c.type === "image")).toHaveLength(2);
    expect(out.applied).toBe(2);
    expect(out.html).toContain("align-items:stretch");
    expect(out.html).not.toContain("<script");
    expect(out.html).toContain(PHOTO);
    expect(out.html).toContain("/*k:v1*/");
    expect(out.usage).toMatchObject({ inputTokens: 2000, outputTokens: 200 });
  });

  it("keeps the page unchanged when an edit does not apply", async () => {
    model({ fixes: [fix] }, { edits: [{ find: "not on the page", replace: "x" }] });
    const out = await selfCheck(page, { port: port(), logo: null, business: "Bean & Co" });
    expect(out).toMatchObject({ outcome: "answered", applied: 0, html: page });
  });

  it("keeps the page unchanged when the edited page scrolls sideways on a phone", async () => {
    // @spec ADR-027 · fallback to the unchanged page on any problem
    model({ fixes: [fix] }, { edits: [{ find: ".plans{display:flex}", replace: ".plans{display:flex;white-space:nowrap}" }] });
    let n = 0;
    const p: ShotPort = { name: "fake", async take() { n++; return { shots: [{ viewport: "phone", at: 0, png: PNG }], facts: { phone: { overflowPx: n > 1 ? 40 : 0 } } }; } };
    expect(await selfCheck(page, { port: p, logo: null, business: "B" })).toMatchObject({ outcome: "answered", applied: 0, html: page });
    expect(n).toBe(2);
  });

  it("makes no fix call when nothing needs fixing, and says so when there are no screenshots", async () => {
    const f = model({ fixes: [] });
    expect(await selfCheck(page, { port: port(), logo: null, business: "B" })).toMatchObject({ outcome: "answered", html: page, fixes: [] });
    expect(f).toHaveBeenCalledTimes(1);
    expect(await selfCheck(page, { port: port(0), logo: null, business: "B" })).toMatchObject({ outcome: "error" });
    const broken: ShotPort = { name: "x", async take() { throw new Error("chromium gone"); } };
    expect(await selfCheck(page, { port: broken, logo: null, business: "B" })).toMatchObject({ outcome: "error" });
  });
});
