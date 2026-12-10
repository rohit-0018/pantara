// @spec UX walk 2026-12-08 · a failed piece says one plain sentence and is made again from the chat, never a raw log
import { describe, it, expect, vi, afterEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { isValidElement, type ReactElement } from "react";
import type { WorkLive } from "@/modules/studio/ai-queries";

const live = vi.hoisted(() => ({ w: null as WorkLive | null }));
vi.mock("../ui/useWorkLive", () => ({ useWorkLive: () => ({ w: live.w, gone: false, now: Date.now() }), Progress: () => <div role="progressbar" />, OPEN_WORK: "pantara:open-work" }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {}, push: () => {} }) }));
vi.mock("@/app/_actions/studio-ai", () => ({ workLiveAction: async () => null, quoteAiWorkAction: async () => ({ ok: true }), runAiWorkAction: async () => ({ ok: true }), runCeilingAction: async () => null }));

import { WorkPart, TryAgain } from "../ui/WorkPart";
import { RunAiWorkButton } from "@/modules/studio/ui/AiWork";
import { STUDIO_SAY } from "../ui/AskAbout";

const failed: WorkLive = { id: "w1", root: "w1", planId: "p1", seq: 3, ask: null, title: "Landing page", state: "failed", form: "site", href: "/studio/p1/ai/w1", project: null, preview: null, download: "/d", excerpt: null, svg: null, concepts: [], error: "This piece did not finish. Your credits are back.", startedAt: new Date().toISOString(), typical: null, versions: [], file: null, draft: null };

afterEach(() => { live.w = null; vi.unstubAllGlobals(); });

describe("a failed piece in the chat", () => {
  it("shows its sentence as a status, a priced Make it again and Open it, nothing in monospace", () => {
    live.w = failed;
    const html = renderToStaticMarkup(<WorkPart workId="w1" />);
    expect(html).toContain('role="status"');
    expect(html).toContain("This piece did not finish. Your credits are back.");
    expect(html).toContain(">Make it again<");
    expect(html).toContain("Open it");
    expect(html).not.toContain("font-mono");
  });
  it("Try again runs the row's own priced re-run", () => {
    const el = TryAgain({ w: failed }) as ReactElement<{ planId: string; seq: number; redo: boolean }>;
    expect(isValidElement(el) && el.type).toBe(RunAiWorkButton);
    expect(el.props).toMatchObject({ planId: "p1", seq: 3, redo: true });
  });
  it("a failed change asks the same change again in the chat", () => {
    const sent: string[] = [];
    vi.stubGlobal("window", { dispatchEvent: (e: CustomEvent<string>) => { if (e.type === STUDIO_SAY) sent.push(e.detail); return true; } });
    const el = TryAgain({ w: { ...failed, ask: "make the header blue" } }) as ReactElement<{ onClick: () => void; children: string }>;
    expect(el.props.children).toBe("Try this change again");
    el.props.onClick();
    expect(sent).toEqual(['Change "Landing page": make the header blue']);
  });
});
