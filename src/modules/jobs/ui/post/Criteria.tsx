"use client";
// What done means: one line per check, two to start, one more on request (up to the act's twenty). Empty lines are dropped on post;
// the first is required, as the act requires one (gap P1-12).
import { useState } from "react";
import { Input } from "@/ui/prim";

export function Criteria({ initial, onChange }: { initial: string[]; onChange: () => void }) {
  const [rows, setRows] = useState(() => [...initial, ...Array(Math.max(0, 2 - initial.length)).fill("")].slice(0, 20) as string[]);
  return (
    <div className="grid gap-2">
      {rows.map((c, i) => (
        <div key={i} className="flex items-center gap-2">
          <span aria-hidden className="grid place-items-center w-6 h-6 rounded-[7px] border-2 border-line shrink-0 font-mono text-[10.5px] text-ink-3">{i + 1}</span>
          <Input name="criteria" defaultValue={c} maxLength={300} required={i === 0} placeholder={`Criterion ${i + 1}`} aria-label={`Criterion ${i + 1}`} />
        </div>
      ))}
      {rows.length < 20 && <button type="button" onClick={() => { setRows((r) => [...r, ""]); onChange(); }} className="justify-self-start ml-8 rounded-full bg-sunk px-3.5 h-8 text-[13px] font-semibold text-ink hover:bg-line">+ Add a check</button>}
    </div>
  );
}
