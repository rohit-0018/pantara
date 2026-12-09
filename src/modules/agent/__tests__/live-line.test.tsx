// @spec design/31 · the live work line, the work card, the memory label and the project pill (Studio redesign 2026-12-09)
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { WorkLive } from "@/modules/studio/ai-queries";

const st = vi.hoisted(() => ({ states: [] as (WorkLive | undefined)[] }));
vi.mock("../ui/useWorkLive", () => ({ useWorkStates: () => st.states, useWorkLive: (id: string) => ({ w: st.states.find((w) => w?.id === id) ?? null, gone: false, now: Date.now() }), OPEN_WORK: "pantara:open-work" }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }) }));
vi.mock("@/app/_actions/studio-ai", () => ({ workLiveAction: async () => null, quoteAiWorkAction: async () => ({ ok: true }), runAiWorkAction: async () => ({ ok: true }), runCeilingAction: async () => null }));

import { WorkGroup } from "../ui/WorkGroup";
import { ProjectPill } from "../ui/ProjectPill";
import { ContextRing } from "../ui/ContextRing";
import { workIds } from "../ui/TurnParts";

const w = (id: string, state: WorkLive["state"], title = id): WorkLive => ({ id, root: id, planId: "p", seq: 1, ask: null, title, state, form: "text", href: "/studio/made", project: null, preview: null, download: "/studio/made", excerpt: null, svg: null, concepts: [], error: state === "failed" ? "It stopped before it finished." : null, startedAt: new Date().toISOString(), typical: null, versions: [], file: null, draft: null });
const ids = ["a", "b", "c", "d", "e", "f"];

describe("the work card", () => {
  it("lists every piece: made opens, making says its state, failed says one sentence and Try again", () => {
    st.states = [w("a", "done", "Meme market report"), w("b", "running", "Coin image"), w("c", "failed", "Marketing plan")];
    const h = renderToStaticMarkup(<WorkGroup ids={["a", "b", "c"]} />);
    expect(h).toContain("Meme market report");
    expect(h).toContain(">Made<");
    expect(h).toContain(">Making<");
    expect(h).toContain(">Open</button>");
    expect(h).toContain("It stopped before it finished.");
    expect(h).toContain("Make it again");
  });
  it("two pieces of a turn make one card, a single one stays itself", () => {
    expect(workIds([{ type: "work", workId: "a" }, { type: "text", text: "x" }, { type: "work", workId: "b" }, { type: "work", workId: "a" }] as never)).toEqual(["a", "b"]);
  });
});

describe("the memory label and the project pill", () => {
  const meter = { used: 4_000, window: 200_000, share: 0.02, earlier: 0 };
  it("says the share in words on wide screens and keeps the accessible name", () => {
    const h = renderToStaticMarkup(<ContextRing words meter={meter} />);
    expect(h).toContain("of memory used");
    expect(h).toContain('aria-label="About 2% of Pantara AI&#x27;s context used');
    expect(renderToStaticMarkup(<ContextRing meter={meter} />)).not.toContain("of memory used");
  });
  it("a column's pill is fixed; the Studio's offers another project or a new chat", () => {
    expect(renderToStaticMarkup(<ProjectPill id="p1" title="Launch a meme coin." />)).not.toContain("<button");
    const h = renderToStaticMarkup(<ProjectPill id="p1" title="Launch a meme coin." others={[{ id: "p2", title: "Tea brand" }]} />);
    expect(h).toContain('aria-label="In Launch a meme coin.. Change project"');
    expect(h).toContain('aria-expanded="false"');
  });
});
