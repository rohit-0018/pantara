// @spec design/29 §What's next: Pantara AI's rows are made first, then the rest is posted (user 2026-11-26).
import { describe, it, expect } from "vitest";
import type { BoardData } from "@/core/agent/turns";
import { whatsNext } from "../whats-next";

const brick = (seq: number, o: Record<string, unknown> = {}) => ({ seq, title: `Job ${seq}`, postedJobId: null, after: [], ...o });
const board = (bricks: unknown[], unpriced: number[] = []) => ({ planId: "p", state: "draft", unpriced, bricks }) as unknown as BoardData;
const ai = (state?: "running" | "done") => ({ ai: { can: true, mode: "full", by: "ai", what: null, aiHours: 1, marketWeeks: 2, work: state ? { id: "w", state, href: "/x" } : null } });

describe("what's next after a plan", () => {
  it("offers Pantara AI's own rows first, never as a post", () => {
    expect(whatsNext(board([brick(1, ai()), brick(2)], [2]))).toMatchObject({ title: "Pantara AI can make 1 job first", go: { label: "Build it", open: 1 } });
    expect(whatsNext(board([brick(1, ai())]))).toMatchObject({ why: "Made here for credits; nothing to post." });
  });
  it("posts the market's rows once Pantara AI's are made or running", () => {
    expect(whatsNext(board([brick(1, ai("done")), brick(2)]))).toMatchObject({ title: "Post 1 job ready now" });
    expect(whatsNext(board([brick(1, ai("running"))]))).toBeNull();
  });
  // @spec QA 16 Dec F-1 · the owner's own job is never a post; done, what waits on it is ready
  it("never offers a You job as a post, and a done one lets what waits on it start", () => {
    const you = (done: boolean) => brick(2, { yours: { done, ready: [], links: [] } });
    const rows = (done: boolean) => [brick(1), you(done), brick(3, { after: [{ seq: 2, title: "Job 2" }] })];
    expect(whatsNext(board(rows(false)))).toMatchObject({ title: "Post 1 job ready now", go: { say: "Post only the 1 step that can start now" } });
    expect(whatsNext(board(rows(true)))).toMatchObject({ title: "Post 2 jobs ready now", go: { say: "Post the plan" } });
    expect(whatsNext(board([you(true)]))).toBeNull();
  });
});
