// @spec QA 2026-12-10 #13 · Made for this project fills the row when nothing is on the way; beside On the way it keeps its column
import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/app/_actions/project-map", () => ({ quoteRunAction: async () => ({ ok: true }), runWithEditsAction: async () => ({ ok: true, says: "" }) }));

import { MadeHere } from "../ui/MadeHere";
import type { Brick, Workspace } from "../workspace-queries";

const piece = (seq: number, state: "done" | "running" | "failed" | null) => ({ planId: "p", seq, title: `Piece ${seq}`, price: null, currency: "GBP", after: [], criteria: [], scope: null, postedJobId: null, capital: null, hue: { solid: "#000", room: "#fff", deep: "#000" }, fieldName: "Design", fieldId: "DS", jobState: null,
  ai: { can: true, mode: "full", what: null, by: "ai", aiHours: 1, marketWeeks: 1, work: state && { id: `w${seq}`, state, href: `/studio/p/ai/w${seq}` } } }) as unknown as Brick;
const draw = (bricks: Brick[]) => renderToStaticMarkup(<MadeHere ws={[{ planId: "p", at: "now", done: [], market: [], bricks } as Workspace]} canEdit />);
const list = (html: string) => /<ul class="(flex gap-3[^"]*)"/.exec(html)![1]!;

describe("Made for this project", () => {
  it("lets six made pieces fill the row when nothing is on the way", () => {
    expect(list(draw([1, 2, 3, 4, 5, 6].map((s) => piece(s, "done"))))).not.toContain("md:max-w-[560px]");
  });
  it("keeps the made column capped beside the pieces on the way", () => {
    expect(list(draw([piece(1, "done"), piece(2, null)]))).toContain("md:max-w-[560px]");
  });
  it("counts what is not made yet as each piece reads, never \"on the way\" beside \"Not started\" (QA 15 Dec L-P4)", () => {
    const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    expect(text(draw([piece(1, "done"), piece(2, null)]))).toContain("1 piece made · 1 not started");
    expect(text(draw([piece(1, "running"), piece(2, "failed"), piece(3, null)]))).toContain("0 pieces made · 1 being made · 1 stopped · 1 not started");
  });
});
