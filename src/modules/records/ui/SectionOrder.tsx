"use client";
// The record's sections, in order and each shown or not, in one list that saves as it changes (fix 2026-10-23: ▲▼ rows, a separate column
// of ticks and a "Save order" button read as three controls for one thing). Drag a row or press its arrows; a move sends the form it sits
// in (an InstantForm), and so does a switch. The order goes as one hidden value, ids joined by commas, as setSectionsAction reads it.
import { useEffect, useRef, useState } from "react";
import { Switch } from "@/ui/Switch";

type Item = { id: string; label: string; shown: boolean; always: boolean };

const Arrow = ({ up }: { up?: boolean }) => <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={up ? "M3 8.5 7 4.5l4 4" : "M3 5.5l4 4 4-4"} /></svg>;

export function SectionOrder({ items, disabled }: { items: Item[]; disabled?: boolean }) {
  const [order, setOrder] = useState(items.map((i) => i.id));
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const moved = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const byId = new Map(items.map((i) => [i.id, i]));
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    box.current?.closest("form")?.requestSubmit();
  }, [order]);
  const place = (id: string, to: number) => setOrder((o) => {
    const from = o.indexOf(id);
    if (from < 0 || to < 0 || to >= o.length || from === to) return o;
    const n = o.filter((x) => x !== id); n.splice(to, 0, id);
    moved.current = true;
    return n;
  });
  return (
    // one list cut by hairlines (2026-11-27): each section a row on the surface, its place in the body face
    <div ref={box} className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)] text-[14px]" role="list" aria-label="Sections, first to last">
      <input type="hidden" name="order" value={order.join(",")} />
      {order.map((id, i) => {
        const it = byId.get(id)!;
        return (
          <div key={id} role="listitem" draggable={!disabled}
            onDragStart={(e) => { setDrag(id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id); }}
            onDragOver={(e) => { e.preventDefault(); setOver(i); }}
            onDragLeave={() => setOver((v) => (v === i ? null : v))}
            onDrop={(e) => { e.preventDefault(); if (drag) place(drag, i); setDrag(null); setOver(null); }}
            onDragEnd={() => { setDrag(null); setOver(null); }}
            className={`flex items-center gap-2.5 bg-surface pl-3.5 pr-2 py-1.5 min-h-12 ${disabled ? "" : "cursor-grab active:cursor-grabbing"} ${drag === id ? "opacity-50" : ""} ${over === i && drag && drag !== id ? "ring-2 ring-inset ring-brand" : ""}`}>
            <svg aria-hidden width="10" height="16" viewBox="0 0 10 16" className="shrink-0 text-ink-3"><g fill="currentColor">{[2, 8, 14].map((y) => <g key={y}><circle cx="2.5" cy={y} r="1.4" /><circle cx="7.5" cy={y} r="1.4" /></g>)}</g></svg>
            <span className="hidden sm:inline w-4 text-ink-3 text-[12.5px] tabular-nums text-right">{i + 1}</span>
            <span className="flex-1 min-w-0 font-semibold leading-tight [overflow-wrap:anywhere]">{it.label}</span>
            {it.always ? <span className="text-[12px] text-ink-3 text-right leading-tight w-[52px]">Always shown</span>
              : <Switch name="shown" value={id} label={`Show ${it.label} on your record`} defaultChecked={it.shown} disabled={disabled} />}
            <span className="flex">
              <button type="button" aria-label={`Move ${it.label} up`} disabled={disabled || i === 0} onClick={() => place(id, i - 1)} className="w-8 h-8 grid place-items-center rounded-full hover:bg-sunk disabled:opacity-30"><Arrow up /></button>
              <button type="button" aria-label={`Move ${it.label} down`} disabled={disabled || i === order.length - 1} onClick={() => place(id, i + 1)} className="w-8 h-8 grid place-items-center rounded-full hover:bg-sunk disabled:opacity-30"><Arrow /></button>
            </span>
          </div>
        );
      })}
    </div>
  );
}
