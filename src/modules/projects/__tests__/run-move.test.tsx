// @spec client call 2026-12-07, 10:56 and 01:05:50 · Edit on Run this project: drag or move a brick between Pantara AI and the Market
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/project-map", () => ({ quoteRunAction: async () => ({ ok: true }), runProjectAction: async () => ({ ok: true, says: "" }), postReadyAction: async () => ({ ok: true, says: "" }) }));
vi.mock("@/app/_actions/studio", () => ({ setByAction: async () => ({ ok: true }) }));

import { RunProject, moveTo } from "../ui/RunProject";
import type { Brick } from "../workspace-queries";

const brick = (seq: number, title: string, ai?: Partial<NonNullable<Brick["ai"]>>, more: Partial<Brick> = {}) => ({
  planId: "plan-1", seq, title, price: "60000", currency: "GBP", after: [], criteria: [], postedJobId: null, capital: null, hue: { solid: "#000" }, fieldName: "Research",
  ...(ai && { ai: { can: true, mode: "full", what: null, by: "market", aiHours: 1, marketWeeks: 2, work: null, ...ai } }), ...more,
}) as unknown as Brick;

describe("where a brick may be moved", () => {
  it("Pantara AI's go to the Market; a Market one goes to Pantara AI only when it can make the whole piece", () => {
    expect(moveTo(brick(1, "Research", { by: "ai" }))).toBe("market");
    expect(moveTo(brick(2, "Research", { by: "market" }))).toBe("ai");
    expect(moveTo(brick(3, "Company set-up"))).toBeNull();
    expect(moveTo(brick(4, "Website build", { mode: "preview" }))).toBeNull();
    expect(moveTo(brick(5, "Research", { by: "ai", work: { id: "w", state: "running", href: "/studio/made" } }))).toBeNull();
    expect(moveTo(brick(6, "Research", { by: "market" }, { postedJobId: "j" }))).toBeNull();
    expect(moveTo(brick(7, "Research", { by: "ai" }, { price: null }))).toBeNull(); // with no Market price it would drop out of both lanes
  });
});

describe("Run this project", () => {
  it("has Edit for whoever may change it, and tags Market bricks Pantara AI can do", () => {
    const html = renderToStaticMarkup(<RunProject planId="plan-1" at="t" bricks={[brick(1, "Market research", { by: "market" }), brick(2, "Company set-up")]} canEdit />);
    expect(html).toMatch(/<button type="button"[^>]*>Edit<\/button>/);
    expect(html.match(/Pantara AI can do this/g)).toHaveLength(1);
    expect(renderToStaticMarkup(<RunProject planId="plan-1" at="t" bricks={[brick(1, "Market research", { by: "market" })]} canEdit={false} />)).not.toContain(">Edit<");
  });
});
