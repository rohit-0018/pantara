"use client";
// The jobs list and the order editor take the same place: "Edit the order" swaps one for the other, so the order is changed in one spot only.
import { useState } from "react";

export function OrderMode({ list, reorder, lead }: { list: React.ReactNode; reorder: React.ReactNode | null; lead?: React.ReactNode }) {
  const [editing, setEditing] = useState(false);
  return (
    <div className="grid gap-4 min-w-0">
      <div className="flex items-center gap-2 flex-wrap">
        {lead}
        {reorder && (
          <button type="button" aria-pressed={editing} onClick={() => setEditing(!editing)}
            className={`btn-depth pj-press ml-auto h-9 px-4 rounded-full border text-[13px] font-semibold inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${editing ? "btn-dark bg-ink border-ink text-paper" : "border-line bg-surface text-ink hover:border-ink/30"}`}>
            <svg aria-hidden width="12" height="14" viewBox="0 0 10 16" fill="currentColor">{[2, 8, 14].map((y) => <g key={y}><circle cx="2.5" cy={y} r="1.4" /><circle cx="7.5" cy={y} r="1.4" /></g>)}</svg>
            {editing ? "Done" : "Edit the order"}
          </button>
        )}
      </div>
      {editing && reorder ? (
        <div className="rounded-[20px] bg-sunk p-4 grid gap-3 tab-in">
          <div><div className="text-[14px] font-semibold">The order, first to last</div><p className="text-[12.5px] text-ink-2">Drag a job, or use its arrows. It saves as you move it. Within a step this is the order jobs are listed in.</p></div>
          {reorder}
        </div>
      ) : list}
    </div>
  );
}
