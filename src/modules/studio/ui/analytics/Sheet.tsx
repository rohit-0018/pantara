"use client";
// The rows behind a card, in a sheet at the right (the whole width on a phone): the figure, its chart, every row it was made from, the
// findings turned into work for the Studio, and the pages that go on. The native dialog traps focus, closes on Escape and gives it back.
import { useEffect, useRef } from "react";
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { ChartView } from "./charts";
import { Reveal } from "@/ui/motion";
import { MoveLink, useAsk } from "./parts";
import { IconTile, LINE, QUIET, SampleTag } from "./marks";
import type { CardSpec, Row } from "./types";

function RowLine({ r }: { r: Row }) {
  const body = (
    <>
      <span aria-hidden className="mt-1 size-2.5 rounded-[3px]" style={{ background: r.color ?? "var(--color-ink-4)" }} />
      <span className="min-w-0 grid">
        <span className="truncate text-[13px] text-ink">{r.label}</span>
        {r.sub && <span className="truncate text-[11.5px] text-ink-3">{r.sub}</span>}
      </span>
      <span className="grid justify-items-end text-right">
        {r.value && <span className="font-mono text-[12px] text-ink-2 tabular-nums whitespace-nowrap">{r.value}</span>}
        {r.tag && <span className="text-[11px] text-ink-3 whitespace-nowrap">{r.tag}</span>}
      </span>
    </>
  );
  const grid = "grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2.5 rounded-[10px] px-2 py-1.5 -mx-2";
  return <li>{r.href ? <Link href={r.href} className={`${grid} hover:bg-sunk focus-visible:outline-2 focus-visible:outline-ink`}>{body}</Link> : <div className={grid}>{body}</div>}</li>;
}

export function Sheet({ card, projectId, onClose }: { card: CardSpec | null; projectId: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const ask = useAsk(projectId);
  useEffect(() => {
    const d = ref.current;
    if (!d || !card || d.open) return;
    d.showModal();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) d.animate([{ transform: "translateX(28px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.16,1,.3,1)" });
  }, [card]);
  const c = card;
  return (
    <dialog ref={ref} aria-labelledby="an-sheet-title" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full sm:w-[min(480px,100vw)] max-w-none p-0 overflow-y-auto overscroll-contain bg-surface text-ink border-l border-line backdrop:bg-[#0a060f]/50">
      {c && (
        <div className="grid gap-6 px-5 py-5 sm:px-6">
          <header className="flex items-center gap-2.5">
            <IconTile icon={c.icon} accent={c.accent} size={36} />
            <h2 id="an-sheet-title" className="min-w-0 font-display font-[800] text-[22px] leading-none tracking-[-0.03em]">{c.title}</h2>
            {c.sample && <SampleTag />}
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="ml-auto grid place-items-center size-9 shrink-0 rounded-full bg-sunk text-ink-2 hover:text-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-ink"><Icon name="x" size={15} /></button>
          </header>
          <div className="grid gap-4">
            <p className="flex items-baseline gap-1.5"><span className="font-display font-[800] text-[44px] leading-none tracking-[-0.035em]">{c.figure}</span>{c.unit && <span className="text-[14px] text-ink-2">{c.unit}</span>}</p>
            {c.chart && <Reveal><ChartView chart={c.chart} /></Reveal>}
            <p className="text-[13px] leading-[1.5] text-ink-2">{c.detail.lead}</p>
          </div>
          {c.detail.proposals.length > 0 && (
            <section aria-labelledby="an-prop" className="grid gap-2.5 rounded-[14px] border border-line p-4">
              <h3 id="an-prop" className="text-[11px] uppercase tracking-[0.1em] font-semibold text-ink-3">Proposed work</h3>
              <ul className="grid gap-3">
                {c.detail.proposals.map((p) => (
                  <li key={p.say} className="grid gap-1.5">
                    <b className="text-[13.5px] font-semibold text-ink">{p.say}</b>
                    <span className="text-[12.5px] leading-snug text-ink-3">“{p.ask}”</span>
                    <button type="button" onClick={() => ask(p.ask)} className={`group/move justify-self-start ${QUIET}`}>Ask the Studio<Icon name="arrow" size={13} /></button>
                  </li>
                ))}
              </ul>
              <span className="text-[11.5px] text-ink-3">Sent to this project&apos;s conversation in the Studio as your message. The Studio answers with bricks you can post.</span>
            </section>
          )}
          {c.detail.groups.map((g) => (
            <section key={g.title} aria-label={g.title} className="grid gap-1.5">
              <h3 className="text-[11px] uppercase tracking-[0.1em] font-semibold text-ink-3">{g.title}</h3>
              {g.rows.length ? <ul className="grid gap-px">{g.rows.map((r, i) => <RowLine key={`${r.label}-${i}`} r={r} />)}</ul> : <p className="text-[12.5px] text-ink-3">{g.empty ?? "Nothing here."}</p>}
            </section>
          ))}
          {c.detail.moves.length > 0 && <nav aria-label="Go on" className="flex flex-wrap gap-2 pt-1">{c.detail.moves.map((m) => <MoveLink key={m.label} move={m} projectId={projectId} className={LINE} />)}</nav>}
        </div>
      )}
    </dialog>
  );
}
