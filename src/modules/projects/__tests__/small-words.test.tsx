// @spec QA 2026-12-10 #11 · the small words: one "check", one true sentence about credits, the effort flyout's keys
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/project-map", () => ({ quoteRunAction: async () => ({ ok: true }), runWithEditsAction: async () => ({ ok: true, says: "" }), addProjectBrickAction: async () => ({ ok: true, says: "" }) }));

import { BusinessChecks } from "../ui/BusinessChecks";
import { MadeHere } from "../ui/MadeHere";
import { stepTo } from "@/modules/agent/ui/ModelPick";
import type { Brick, Workspace } from "../workspace-queries";

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/\s+/g, " ");

describe("the small words", () => {
  it("says the identity check is in progress once, not 'check check'", () => {
    const html = renderToStaticMarkup(<BusinessChecks projectId="p" canAct={false} checks={[{ key: "identity", name: "Identity check", state: "doing", says: "Under review", href: null, ask: null, brick: null }]} />);
    expect(text(html)).toContain("the identity check is in progress");
    expect(text(html)).not.toContain("check check");
  });
  it("a stopped piece says one thing about credits", () => {
    const b = { planId: "p", seq: 1, title: "Logo", price: null, currency: "GBP", after: [], criteria: [], scope: null, postedJobId: null, capital: null, hue: { solid: "#000", room: "#fff", deep: "#000" }, fieldName: "Design", fieldId: "DS", jobState: null,
      workSays: "Pantara AI could not finish this piece, and nothing was made up in its place. Your credits are back; try again in a minute, or post the row to the market.",
      ai: { can: true, mode: "full", what: null, by: "ai", aiHours: 1, marketWeeks: 1, work: { id: "w1", state: "failed", href: "/studio/p/ai/w1" } } } as unknown as Brick;
    const t = text(renderToStaticMarkup(<MadeHere ws={[{ planId: "p", at: "now", done: [], market: [], bricks: [b] } as Workspace]} canEdit />));
    expect(t).toContain("Your credits are back");
    expect(t).not.toContain("No credits were taken");
  });
  it("the effort levels walk with the arrows and wrap", () => {
    expect(stepTo(3, 0, "ArrowDown")).toBe(1);
    expect(stepTo(3, 2, "ArrowDown")).toBe(0);
    expect(stepTo(3, 0, "ArrowUp")).toBe(2);
    expect(stepTo(3, -1, "ArrowUp")).toBe(2);
    expect(stepTo(3, 1, "Enter")).toBeNull();
  });
});
