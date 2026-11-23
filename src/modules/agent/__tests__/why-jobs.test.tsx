// "Why these jobs?" as a short tabbed card (owner, 2026-11-14): counts up front, one section at a time, no sentence about the count of jobs.
import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { BoardReasons } from "../ui/board/BoardSummary";

const hue = { solid: "#111", room: "#eee", deep: "#000" };
const brick = (seq: number, after: number[] = []) => ({ seq, title: `Job ${seq}`, hue, after: after.map((a) => ({ seq: a, title: `Job ${a}` })) });
const board = {
  total: 2, why: "Two jobs because one fewer would merge them.", assumed: "",
  bricks: [brick(1), brick(2, [1])],
  basis: { summary: "A small bistro, from a site to the doors opening.", brief: [{ q: "What cuisine?", a: "Casual bistro", state: "answered" as const }],
    answers: [{ answer: 1, effect: "A bistro sizes the kitchen.", rows: [2] }], assumptions: [{ about: "City", assumed: "A UK town.", change: "Tell me the city.", rows: [1] }], leftOut: [{ what: "A website", because: "Not asked for." }] },
  budget: { minor: "5000000", currency: "GBP", over: true, totalMinor: "9000000", unpriced: 0 },
};
const html = (props: Record<string, unknown>) => renderToStaticMarkup(createElement(BoardReasons as never, props as never));

describe("Why these jobs?", () => {
  it("leads with the summary, counts the answers, assumptions and left-out work, and opens on the member's answers", () => {
    const h = html({ board, links: false, ask: true });
    expect(h).toContain("Why these jobs?");
    expect(h).toContain("A small bistro, from a site to the doors opening.");
    for (const t of ["Your answers", "Assumed", "Left out", "Budget", "What can start"]) expect(h).toContain(t);
    expect(h).toContain("Casual bistro");
    expect(h).toContain("A bistro sizes the kitchen.");
    expect(h).not.toMatch(/one fewer|Why 2 jobs/);
  });

  it("shows an older plan's own words with any count sentence taken out", () => {
    const h = html({ board: { total: 2, why: "Two jobs because one fewer would merge them. A small kitchen first.", assumed: "A London site." }, links: false });
    expect(h).toContain("A small kitchen first.");
    expect(h).toContain("A London site.");
    expect(h).not.toMatch(/one fewer/);
  });
});
