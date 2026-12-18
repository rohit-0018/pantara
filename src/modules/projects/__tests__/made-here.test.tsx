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

describe("Open on a made piece", () => {
  // @spec design/51 · a plan's own page; live check 2026-12-18: Open on a plan page did nothing, the list that answers it was only on the project page
  it("is answered on every page that shows Made for this project: the page also holds the results, with Open, Download and Run again", async () => {
    const { readdirSync, readFileSync, statSync } = await import("node:fs");
    const { join } = await import("node:path");
    const pages: string[] = [];
    const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f === "page.tsx") pages.push(p); } };
    walk(join(process.cwd(), "src/app"));
    const shelves = pages.filter((p) => readFileSync(p, "utf8").includes('from "@/modules/projects/ui/MadeHere"'));
    expect(shelves.length).toBeGreaterThan(1); // the project page and the plan page
    for (const p of shelves) expect(readFileSync(p, "utf8"), p).toMatch(/<AiResults\b/);
  });
});
