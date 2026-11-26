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
});
