"use client";
// The board's cells for one field: they rise in, and a tooltip names field, month and figure on hover or focus (design/11).
import { useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "motion/react";

type Month = { key: string; label: string; year: number };
type Tip = { text: string; x: number; y: number };

export function BoardCells({ id, name, hue, cells, months, max, row }: { id: string; name: string; hue: { solid: string; room: string }; cells: number[]; months: Month[]; max: number; row: number }) {
  const reduce = useReducedMotion();
  const [tip, setTip] = useState<Tip | null>(null);
  const show = (el: HTMLElement, i: number) => {
    const r = el.getBoundingClientRect(); const m = months[i]!; const n = cells[i]!;
    setTip({ text: `${id} · ${m.label} ${m.year} · ${n ? `${n} settled` : "none settled"}`, x: r.left + r.width / 2, y: r.top });
  };
  return (
    <>
      {cells.map((n, i) => (
        <motion.span key={i} tabIndex={-1} className="h-7 rounded-[6px] grid place-items-center font-mono font-semibold text-ink outline-none focus-visible:ring-2 focus-visible:ring-brand"
          style={{ background: n === 0 ? "var(--color-paper)" : `color-mix(in srgb, ${hue.solid} ${Math.round(12 + (n / max) * 38)}%, ${hue.room})` }}
          initial={reduce ? false : { opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1], delay: Math.min(row + i, 12) * 0.026 }}
          whileHover={reduce ? undefined : { scale: 1.08 }}
          onMouseEnter={(e) => show(e.currentTarget, i)} onMouseLeave={() => setTip(null)} onFocus={(e) => show(e.currentTarget, i)} onBlur={() => setTip(null)}>
          <span className="sr-only">{name}, {months[i]!.label} {months[i]!.year}: {n ? `${n} settled` : "none settled"}</span>
          <span aria-hidden>{n || "·"}</span>
        </motion.span>
      ))}
      {tip && createPortal(
        <span role="tooltip" className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full -mt-1.5 rounded-[8px] bg-ink px-2.5 py-1 font-mono text-[11.5px] text-paper whitespace-nowrap" style={{ left: tip.x, top: tip.y }}>{tip.text}</span>,
        document.body)}
    </>
  );
}
