"use client";
// The rows behind a card, in a sheet at the right (the whole width on a phone): the figure, its chart, every row it was made from, the
// findings turned into work for the Studio, and the pages that go on. The native dialog traps focus, closes on Escape and gives it back.
import { useEffect, useRef } from "react";
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { ChartView } from "./charts";
import { CountFigure, Reveal } from "@/ui/motion";
import { MoveLink, useAsk } from "./parts";
import { DOOR, IconTile, QUIET, SampleTag } from "./marks";
import type { CardSpec, Row } from "./types";

// one row of a group: its colour, its name over its detail, its figure; a row that goes somewhere carries a chevron (2026-11-25: one list
// cut by hairlines, the figures in the body face)
function RowLine({ r }: { r: Row }) {
  const body = (
    <>
      <span aria-hidden className="mt-1.5 size-2.5 rounded-[3px]" style={{ background: r.color ?? "var(--color-ink-4)" }} />
      <span className="min-w-0 grid gap-0.5">
        <span className="truncate text-[13.5px] font-medium text-ink">{r.label}</span>
        {r.sub && <span className="truncate text-[12px] text-ink-3">{r.sub}</span>}
      </span>
      <span className="grid justify-items-end gap-0.5 text-right">
        {r.value && <span className="text-[13px] font-semibold text-ink tabular-nums whitespace-nowrap">{r.value}</span>}
        {r.tag && <span className="text-[11.5px] text-ink-3 whitespace-nowrap">{r.tag}</span>}
      </span>
    </>
  );
  return (
    <li>
      {r.href
        ? <Link href={r.href} className="group grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-start gap-3 bg-surface px-4 py-3 transition-colors hover:bg-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink">{body}<Icon name="chevron" size={13} className="mt-1 text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" /></Link>
        : <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 bg-surface px-4 py-3">{body}</div>}
    </li>
  );
}

const OUT = "cubic-bezier(.16,1,.3,1)", IN = "cubic-bezier(.7,0,.84,0)";
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Sheet({ card, projectId, onClose }: { card: CardSpec | null; projectId: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const shutting = useRef(false);
  const ask = useAsk(projectId);
  // opening (2026-11-25, "a cool animation when it opens and closes"): the panel glides in from the edge, the room behind dims, and the
  // sheet's parts arrive in turn, each rising a little; the figure counts up as the card's does
  useEffect(() => {
    const d = ref.current;
    if (!d || !card || d.open) return;
    d.showModal();
    if (still()) return;
    d.animate([{ transform: "translateX(100%)" }, { transform: "none" }], { duration: 520, easing: OUT });
    d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: "ease-out", pseudoElement: "::backdrop" });
    [...(d.querySelector("[data-sheet-body]")?.children ?? [])].forEach((el, i) =>
      el.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: 140 + i * 60, easing: OUT, fill: "backwards" }));
  }, [card]);
  // closing, however it is asked for (the close button, Escape, a press on the dimmed room): the panel slides back out and the room
  // lightens, then the dialog closes; with reduced motion it closes at once
  const shut = () => {
    const d = ref.current;
    if (!d?.open || shutting.current) return;
    if (still()) { d.close(); return; }
    shutting.current = true;
    d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-in", pseudoElement: "::backdrop", fill: "forwards" });
    d.animate([{ transform: "none" }, { transform: "translateX(100%)" }], { duration: 300, easing: IN, fill: "forwards" }).onfinish = () => {
      d.close();
      d.getAnimations({ subtree: true }).forEach((a) => a.cancel()); // the next opening starts clean
      shutting.current = false;
    };
  };
  const c = card;
  return (
    <dialog ref={ref} aria-labelledby="an-sheet-title" onClose={onClose} onCancel={(e) => { e.preventDefault(); shut(); }} onClick={(e) => { if (e.target === ref.current) shut(); }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full sm:w-[min(500px,100vw)] max-w-none p-0 overflow-y-auto overscroll-contain bg-surface text-ink sm:rounded-l-[24px] shadow-[var(--lift-2)] backdrop:bg-[#0a060f]/50">
      {c && (
        // the sheet in the house's grammar (2026-11-25): the head, the figure and its chart in a ringed panel with the lead under it, the proposed
        // work as cards with a sign in the brand's tint, each group as one list cut by hairlines, the ways on as doors across the sheet
        <div data-sheet-body className="grid content-start gap-7 min-h-full px-5 py-5 sm:px-7 sm:py-6">{/* the whole height, so a press below a short sheet is the sheet's, not the room's */}
          <header className="flex items-center gap-3">
            <IconTile icon={c.icon} accent={c.accent} size={40} />
            <h2 id="an-sheet-title" className="min-w-0 font-display font-[800] text-[22px] leading-tight tracking-[-0.03em]">{c.title}</h2>
            {c.sample && <SampleTag />}
            <button type="button" onClick={shut} aria-label="Close" className="ml-auto grid place-items-center size-9 shrink-0 rounded-full bg-sunk text-ink-2 transition-colors hover:bg-line hover:text-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-ink"><Icon name="x" size={15} /></button>
          </header>
          <div className="grid gap-4">
            <div className="grid gap-4 rounded-[20px] p-5 shadow-[inset_0_0_0_1px_var(--color-line)]">
              <p className="flex items-baseline gap-1.5"><span className="font-display font-[800] text-[44px] leading-none tracking-[-0.035em]"><CountFigure text={c.figure} /></span>{c.unit && <span className="text-[14px] text-ink-2">{c.unit}</span>}</p>
              {c.chart && <Reveal><ChartView chart={c.chart} /></Reveal>}
            </div>
            <p className="text-[13.5px] leading-[1.55] text-ink-2">{c.detail.lead}</p>
          </div>
          {c.detail.proposals.length > 0 && (
            <section aria-labelledby="an-prop" className="grid gap-3">
              <h3 id="an-prop" className="text-[15px] font-semibold text-ink">Proposed work</h3>
              <ul className="grid gap-2.5">
                {c.detail.proposals.map((p) => (
                  <li key={p.say} className="grid gap-3.5 rounded-[18px] p-4 shadow-[inset_0_0_0_1px_var(--color-line)]">
                    <div className="flex items-start gap-3">
                      <span aria-hidden className="grid place-items-center size-9 shrink-0 rounded-[10px]" style={{ background: "var(--tint-brand)", color: "var(--color-brand-ink)" }}><Icon name="bolt" size={17} /></span>
                      <span className="grid gap-1 min-w-0">
                        <b className="text-[14px] font-semibold leading-snug text-ink">{p.say}</b>
                        <span className="text-[12.5px] leading-[1.5] text-ink-3">“{p.ask}”</span>
                      </span>
                    </div>
                    <button type="button" onClick={() => ask(p.ask)} className={`group/move justify-self-start ${QUIET}`}>Ask the Studio<Icon name="arrow" size={13} className="transition-transform duration-200 group-hover/move:translate-x-0.5 motion-reduce:transition-none" /></button>
                  </li>
                ))}
              </ul>
              <p className="text-[12px] leading-[1.5] text-ink-3">Sent to this project&apos;s conversation in the Studio as your message. The Studio answers with bricks you can post.</p>
            </section>
          )}
          {c.detail.groups.map((g) => (
            <section key={g.title} aria-label={g.title} className="grid gap-2.5">
              <h3 className="text-[15px] font-semibold text-ink">{g.title}</h3>
              {g.rows.length
                ? <ul className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">{g.rows.map((r, i) => <RowLine key={`${r.label}-${i}`} r={r} />)}</ul>
                : <p className="rounded-[14px] bg-sunk px-4 py-3 text-[13px] text-ink-3">{g.empty ?? "Nothing here."}</p>}
            </section>
          ))}
          {c.detail.moves.length > 0 && <nav aria-label="Go on" className="grid gap-2">{c.detail.moves.map((m) => <MoveLink key={m.label} move={m} projectId={projectId} className={DOOR} />)}</nav>}
        </div>
      )}
    </dialog>
  );
}
