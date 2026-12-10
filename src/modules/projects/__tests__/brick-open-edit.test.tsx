// @spec client call 2026-12-07, 01:06:12 · the tick selects a brick, its name opens it, and a brick not yet made or posted has Edit
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/link", () => ({ default: ({ href, children, ...p }: { href: string; children: React.ReactNode }) => <a href={href} {...p}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/projects", () => ({ editPlanBrickAction: async () => ({ ok: true }) }));
vi.mock("@/app/_actions/project-map", () => ({ quoteRunAction: async () => ({ ok: true, quotes: [], total: 0, skipped: [] }), runProjectAction: async () => ({ ok: true, says: "" }), postReadyAction: async () => ({ ok: true, says: "" }) }));
vi.mock("@/app/_actions/studio", () => ({ setByAction: async () => ({ ok: true }), postPlanAction: async () => ({ ok: true }) }));
vi.mock("@/app/_actions/studio-ai", () => ({ workLiveAction: async () => null }));

import { RunProject } from "../ui/RunProject";
import { BrickControls } from "../ui/Workspace";
import type { Brick, Workspace } from "../workspace-queries";

const brick = (seq: number, title: string, ai?: Partial<NonNullable<Brick["ai"]>>) => ({
  planId: "plan-1", seq, title, price: "60000", currency: "GBP", after: [], criteria: [], weeks: 2, weeksFrom: "default", priceFrom: "estimate", priceSource: null,
  suggested: null, capital: null, postedJobId: null, hue: { solid: "#000", room: "#eee", deep: "#111" }, fieldId: "LE", fieldName: "Legal", scope: null, jobState: null, jobCode: null,
  ...(ai && { ai: { can: true, mode: "full", what: "a plan", by: "ai", aiHours: 1, marketWeeks: 2, work: null, ...ai } }),
}) as unknown as Brick;
const ws = (bricks: Brick[]) => ({ planId: "plan-1", at: "t", done: bricks.filter((b) => b.ai?.by === "ai"), market: bricks.filter((b) => b.ai?.by !== "ai"), bricks }) as unknown as Workspace;

describe("a brick in the run list", () => {
  it("is ticked by its box and opened by its name, two separate controls", () => {
    const html = renderToStaticMarkup(<RunProject planId="plan-1" at="t" bricks={[brick(1, "Company set-up"), brick(2, "Coin supply plan", {})]} canEdit openable />);
    expect(html).toMatch(/<input type="checkbox"[^>]*aria-label="Include Company set-up"/);
    expect(html).toMatch(/<button type="button" title="Open this brick"[^>]*>[\s\S]*?Company set-up/);
    expect((html.match(/<label[\s\S]*?<\/label>/g) ?? []).map((l) => l.replace(/<[^>]+>/g, "")).some((t) => t.includes("Company set-up"))).toBe(false); // the name is not the tick's words
  });
  it("has no open button where no map can open it (the Studio's plan page)", () => {
    const html = renderToStaticMarkup(<RunProject planId="plan-1" at="t" bricks={[brick(1, "Company set-up")]} canEdit />);
    expect(html).not.toContain("Open this brick");
    expect(html).toContain("Company set-up");
  });
});

describe("Edit brick in a brick's details", () => {
  it("is offered on a market brick and on a Pantara AI brick not made yet, without a price for the AI one", () => {
    const m = brick(1, "Company set-up"), a = brick(2, "Coin supply plan", {});
    const market = renderToStaticMarkup(<BrickControls b={m} w={ws([m, a])} canEdit />);
    const ai = renderToStaticMarkup(<BrickControls b={a} w={ws([m, a])} canEdit />);
    expect(market).toContain("Edit brick");
    expect(market).toContain("Price (GBP)");
    expect(ai).toContain("Edit brick");
    expect(ai).not.toContain("Price (GBP)");
  });
  it("is not offered once Pantara AI has made it, once it is posted, or to a reader who cannot edit", () => {
    const made = brick(2, "Coin supply plan", { work: { id: "w1", state: "done", href: "/studio/made" } }), posted = { ...brick(1, "Company set-up"), postedJobId: "j1" } as Brick;
    expect(renderToStaticMarkup(<BrickControls b={made} w={ws([made])} canEdit />)).toBe("");
    expect(renderToStaticMarkup(<BrickControls b={posted} w={ws([posted])} canEdit />)).toBe("");
    expect(renderToStaticMarkup(<BrickControls b={brick(1, "Company set-up")} w={ws([brick(1, "Company set-up")])} canEdit={false} />)).toBe("");
  });
});
