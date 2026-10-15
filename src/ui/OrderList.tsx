"use client";
// An order a person sets by moving rows up and down, handed to the form as one hidden value (clarity review, 2026-10-15:
// nobody should type codes in order). The value is the ids joined by the separator the action already reads.
import { useState } from "react";

export function OrderList({ name, items, separator = ",", labelOf }: { name: string; items: { id: string; label: string }[]; separator?: string; labelOf?: (id: string) => string }) {
  const [order, setOrder] = useState(items.map((i) => i.id));
  const label = (id: string) => labelOf?.(id) ?? items.find((i) => i.id === id)?.label ?? id;
  const move = (i: number, by: -1 | 1) => setOrder((o) => { const n = [...o]; const j = i + by; if (j < 0 || j >= n.length) return o; [n[i], n[j]] = [n[j]!, n[i]!]; return n; });
  return (
    <div className="grid gap-1 text-[13px]">
      <input type="hidden" name={name} value={order.join(separator)} />
      {order.map((id, i) => (
        <div key={id} className="flex items-center gap-2 rounded-[10px] bg-sunk px-2 py-1">
          <span className="w-5 text-ink-3 font-mono text-[11px]">{i + 1}</span>
          <span className="flex-1 min-w-0 truncate">{label(id)}</span>
          <button type="button" aria-label={`Move ${label(id)} up`} disabled={i === 0} onClick={() => move(i, -1)} className="px-2 py-0.5 rounded-full hover:bg-line disabled:opacity-30">▲</button>
          <button type="button" aria-label={`Move ${label(id)} down`} disabled={i === order.length - 1} onClick={() => move(i, 1)} className="px-2 py-0.5 rounded-full hover:bg-line disabled:opacity-30">▼</button>
        </div>
      ))}
    </div>
  );
}
