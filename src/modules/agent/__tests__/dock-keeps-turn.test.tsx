import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const seen: Array<{ turns: unknown; threads: unknown; proposals: unknown }> = [];
vi.mock("../ui/StudioChat", () => ({ StudioChat: (p: { turns: unknown; threads: unknown; proposals: unknown }) => { seen.push(p); return null; } }));

import { StudioDock } from "../ui/StudioDock";

describe("the Studio in the Dock keeps its answer", () => {
  // @spec QA 2026-12-14 #57 · question and answer stay in the dock after the turn's refresh
  it("hands StudioChat the same empty conversation on every render, so a refresh never reads as a new one", () => {
    const page = { path: "/inbox", name: "Inbox" }, cost = { turn: 1, doc: 1, cut: 1 }, gate = { ok: true } as const;
    renderToStaticMarkup(<StudioDock page={page} cost={cost} gate={gate} />);
    renderToStaticMarkup(<StudioDock page={page} cost={cost} gate={gate} />);
    expect(seen).toHaveLength(2);
    expect(seen[1]!.turns).toBe(seen[0]!.turns);
    expect(seen[1]!.threads).toBe(seen[0]!.threads);
    expect(seen[1]!.proposals).toBe(seen[0]!.proposals);
  });
});
