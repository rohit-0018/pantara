"use client";
// A card's moves as the prototype draws them (legacy WorkActs): a row of buttons, each opening one inline panel that says in plain
// words what the move does before the form under it runs the act. One panel open at a time; "Not yet" closes it.
import { useId, useState } from "react";
import { Button } from "@/ui/prim";

export type Ask = { key: string; label: string; primary?: boolean; q: string; note: React.ReactNode; form: React.ReactNode };

export function Asks({ asks, lead }: { asks: Ask[]; /** a plain link that sits first in the row (Edit) */ lead?: React.ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  const id = useId();
  const on = asks.find((a) => a.key === open) ?? null;
  return (
    <div className="grid gap-2.5 min-w-0">
      <div className="flex gap-2 flex-wrap items-center justify-end">
        {lead}
        {asks.map((a) => (
          <Button key={a.key} type="button" size="sm" tone={a.primary ? "brand" : "quiet"} aria-expanded={open === a.key} aria-controls={open === a.key ? `${id}-panel` : undefined}
            className={a.primary ? "min-h-10 px-5 text-[14px]" : "min-h-10"} onClick={() => setOpen(open === a.key ? null : a.key)}>{a.label}</Button>
        ))}
      </div>
      {on && (
        <div id={`${id}-panel`} role="region" aria-label={on.q} className="grid gap-2 rounded-[14px] bg-sunk p-3.5 min-w-0">
          <span className="text-[13.5px] font-bold">{on.q}</span>
          <span className="text-[13px] text-ink-2 leading-[1.45]">{on.note}</span>
          <div className="flex gap-2 flex-wrap items-end [&>form]:min-w-0 [&>form]:flex-1">
            {on.form}
            <Button type="button" size="sm" tone="line" className="min-h-10" onClick={() => setOpen(null)}>Not yet</Button>
          </div>
        </div>
      )}
    </div>
  );
}
