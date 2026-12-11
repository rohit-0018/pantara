import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { FieldMark } from "../proto";

describe("a field mark beside a long title (My Work QA, 13 Nov)", () => {
  it("keeps its box at least as wide as the mark, so a flex row cannot squeeze the title under it", () => {
    const html = renderToStaticMarkup(<FieldMark id="PR" hue={{ solid: "#000", room: "#eee", deep: "#111" }} size={30} />);
    expect(html).toMatch(/^<span class="inline-flex[^"]*" style="min-width:30px"/);
  });
});

describe("a field mark's hidden label in a scrolling row (QA 2026-12-10 #1)", () => {
  it("sits in a positioned box, so the absolute sr-only label cannot widen the page", () => {
    const html = renderToStaticMarkup(<FieldMark id="PR" hue={{ solid: "#000", room: "#eee", deep: "#111" }} size={30} />);
    expect(html).toContain('<span class="sr-only">PR</span>');
    expect(html).toMatch(/<span class="relative grid[^"]*"[^>]*><svg/);
  });
});
