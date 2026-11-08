"use client";
// The board's pieces in the thread (design/29 §Board in the chat): the same section components as the canvas, bricks closed until opened.
import { useState } from "react";
import type { BoardData, Part } from "@/core/agent/turns";
import { OnBoard } from "../CanvasJobs";
import { BoardSummary, BoardReasons } from "./BoardSummary";
import { BoardPhases } from "./BoardPhases";
import { BoardUnpriced } from "./BoardUnpriced";
import { BoardBricks } from "./BoardBricks";
import { DecompMap, OpenProject } from "./DecompMap";

const FIRST = 5;

export function BoardPart({ part, canvasPlanId, threadId }: { part: Extract<Part, { type: "board" }>; /** the plan the canvas shows; the links go nowhere for another */ canvasPlanId?: string; threadId: string | null }) {
  const { sections, compact } = part;
  const [saved, setSaved] = useState<BoardData | null>(null); // the board as an edit here left it; the stored part is the one drawn
  const board = saved ?? part.board;
  const [all, setAll] = useState(false);
  const onCanvas = board.planId === canvasPlanId;
  const open = (seq?: number) => onCanvas && <OnBoard seq={seq}>Open on the board</OnBoard>;
  if (compact) return <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5"><BoardSummary board={board} compact /><OpenProject planId={board.planId} small /></div>;
  const shown = all ? board.bricks : board.bricks.slice(0, FIRST);
  return (
    <div className="grid gap-3 max-w-[560px]">
      {sections.includes("summary") && <section className="grid gap-1.5"><BoardSummary board={board} /><BoardReasons board={board} />{open()}</section>}
      {(sections.includes("summary") || sections.includes("bricks")) && board.bricks.length === board.total && <DecompMap bricks={board.bricks} planId={board.planId} />}
      {sections.includes("phases") && <section className="grid gap-1.5"><BoardPhases board={board} />{open()}</section>}
      {sections.includes("unpriced") && <section><BoardUnpriced board={board} link={onCanvas}>{board.unpriced.length > 0 && open(board.unpriced[0])}</BoardUnpriced></section>}
      {sections.includes("bricks") && board.bricks.length > 0 && (
        <section className="grid gap-2">
          <BoardBricks bricks={shown} all={board.state !== "posted" && board.bricks.length === board.total ? board.bricks.map((b) => b.seq) : undefined /* a board of some bricks only cannot name the whole order */} edit={threadId ? { planId: board.planId, at: board.at, threadId, fields: board.fields, rows: board.bricks.map((b) => ({ seq: b.seq, title: b.title })), onSaved: (b) => setSaved({ ...b, bricks: b.bricks.filter((x) => part.board.bricks.some((o) => o.seq === x.seq)) }) } : undefined} />
          <div className="flex items-center gap-3">
            {board.bricks.length > FIRST && <button type="button" aria-expanded={all} onClick={() => setAll((a) => !a)} className="text-[12px] font-semibold text-ink underline underline-offset-2 hover:no-underline">{all ? "Show fewer" : `Show all ${board.bricks.length}`}</button>}
            {open()}
          </div>
        </section>
      )}
    </div>
  );
}
