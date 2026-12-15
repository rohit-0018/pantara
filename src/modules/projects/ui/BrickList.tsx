"use client";
// The Bricks as compact rows (design/35, 2026-12-09), for the List view and a phone: its field's mark, the title, who makes it and its one state word, its price.
// A row opens the brick on the map (the same OPEN_BRICK as Run's names).
import { Mark } from "@/ui/Mark";
import { FieldMark } from "@/ui/proto";
import { fmt } from "@/core/money";
import type { Workspace } from "../workspace-queries";
import { OPEN_BRICK, brickState } from "./map-model";

const INK = { making: "text-brand-ink", made: "text-verified-deep", waiting: "text-delivered-deep", market: "text-ink-2", next: "text-ink-3" } as const;

export function BrickList({ ws }: { ws: Workspace[] }) {
  return (
    <div className="grid gap-4">
      {ws.map((w) => (
        <ul key={w.planId} aria-label="Bricks" className="grid rounded-[20px] border border-line bg-surface px-3 md:px-4">
          {(w.bricks ?? [...w.done, ...w.market]).map((b) => {
            const st = brickState(b), ai = b.ai?.by === "ai";
            return (
              <li key={b.seq} className="border-b border-line last:border-b-0">
                <button type="button" onClick={() => window.dispatchEvent(new CustomEvent(OPEN_BRICK, { detail: `${w.planId}:${b.seq}` }))} className="tap-44 w-full min-h-[60px] grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 py-2.5 text-left rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
                  <FieldMark id={b.fieldId} hue={b.hue} size={28} />
                  <span className="grid gap-0.5 min-w-0">
                    <span className="text-[14px] font-medium leading-snug line-clamp-2 text-ink">{b.title}</span>
                    <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-3 min-w-0"><span className="truncate">{b.fieldName}</span>{ai && <Mark size={12} />}<span className={`font-semibold ${INK[st.kind]}`}>{st.word}</span></span>
                  </span>
                  <span className="text-[13px] font-semibold tabular-nums text-ink text-right">{b.yours ? "" : b.price !== null && !ai ? fmt(BigInt(b.price), b.currency) : ai && b.ai?.credits ? `${b.ai.credits} credits` : "No price"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ))}
    </div>
  );
}
