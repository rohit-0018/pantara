"use client";
// The three windows of "named most on the Wire": the server draws each list; this only chooses which one shows.
import { useState } from "react";

export function Windows({ panels, initial }: { panels: { id: string; label: string; body: React.ReactNode }[]; initial: string }) {
  const [w, setW] = useState(initial);
  return (
    <div className="grid gap-3">
      {/* the Market's switch (FieldBar): one sunk pill, the picked window in ink */}
      <div role="tablist" aria-label="Window" className="flex rounded-full p-[3px] bg-sunk">
        {panels.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={w === p.id} onClick={() => setW(p.id)}
            className={`flex-1 h-7 px-3 whitespace-nowrap rounded-full text-[12px] font-bold cursor-pointer transition-colors ${w === p.id ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}>{p.label}</button>
        ))}
      </div>
      {panels.map((p) => <div key={p.id} role="tabpanel" hidden={w !== p.id}>{p.body}</div>)}
    </div>
  );
}
