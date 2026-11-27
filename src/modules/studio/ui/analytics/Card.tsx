"use client";
// One square analytics card (Kirill, 2026-11-22): title, one big figure, a small chart, one short line and one way on. A press anywhere
// opens the rows behind the figure; the way on sits above that press, as a company card's controls sit above its name's box.
import { Icon } from "@/ui/icons";
import { ChartView } from "./charts";
import { MoveLink } from "./parts";
import { IconTile, SampleTag, Tag } from "./marks";
import { CountFigure, Reveal } from "@/ui/motion";
import type { CardSpec, SoonSpec } from "./types";

// a card is as tall as its row, not forced square (2026-11-25: the square left dead ground under a short chart): the head, the figure, the
// chart, one line, then the way on and Details under a hairline
const BOX = "relative h-full flex flex-col gap-4 rounded-[22px] p-5 min-h-[288px]";

export function Card({ c, i, projectId, onOpen }: { c: CardSpec; i: number; projectId: string; onOpen: (key: string, from: HTMLElement) => void }) {
  const id = `an-${c.key}`;
  return (
    // the Market's motion (2026-11-23): arriving in turn, rising as it comes up the screen (its own box, so the hover's lift is untouched),
    // the figure counting up and the chart drawing itself once on screen
    <div className="arrive h-full" style={{ "--delay": `${120 + Math.min(i, 11) * 30}ms`, "--rise": "10px" } as React.CSSProperties}>
    <div className="scroll-rise h-full">
    <div className="mk-cardwrap h-full">
      <article aria-labelledby={id} className={`group mk-card ${BOX} bg-surface border border-line`} style={{ "--row-hue": c.accent } as React.CSSProperties}>
        <header className="flex items-center gap-3 min-w-0">
          <IconTile icon={c.icon} accent={c.accent} size={36} />
          {/* the span truncates: the house h2 balances its lines (text-wrap), which outranks a utility on the h2 itself */}
          <h2 id={id} className="min-w-0 font-display font-[800] text-[18px] leading-tight tracking-[-0.025em] text-ink"><span className="block truncate">{c.title}</span></h2>
          {c.sample && <span className="ml-auto"><SampleTag /></span>}
        </header>
        <p className="flex items-baseline gap-1.5 min-w-0">
          <span className="font-display font-[800] text-[44px] leading-none tracking-[-0.04em] text-ink whitespace-nowrap"><CountFigure text={c.figure} /></span>
          {c.unit && <span className="truncate text-[13.5px] text-ink-2">{c.unit}</span>}
        </p>
        <Reveal className="flex-1 min-h-[64px] grid content-center">
          {c.chart ? <ChartView chart={c.chart} /> : <span className="h-2 rounded-full bg-sunk" aria-hidden />}
        </Reveal>
        <p className="text-[13px] leading-snug text-ink-2 truncate" title={c.line}>{c.line}</p>{/* one line (call 2026-11-26: "less text") */}
        <footer className="flex items-center justify-between gap-2 pt-4 border-t border-line">
          {c.action ? <MoveLink move={c.action} projectId={projectId} /> : <span />}
          <span aria-hidden className="inline-flex items-center gap-1 text-[12.5px] font-medium text-ink-3 transition-colors group-hover:text-ink">Details<Icon name="chevron" size={12} className="transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" /></span>
        </footer>
        {/* the card's own press: under the way on (z-10), over everything else */}
        <button type="button" onClick={(e) => onOpen(c.key, e.currentTarget)} aria-haspopup="dialog" aria-label={`${c.title}: open the details behind it`}
          className="absolute inset-0 z-[1] rounded-[22px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink" />
      </article>
    </div>
    </div>
    </div>
  );
}

/** An area that is coming: drawn quiet, nothing to press. */
export function SoonCard({ s, i }: { s: SoonSpec; i: number }) {
  return (
    <div className="arrive h-full" style={{ "--delay": `${120 + Math.min(i, 11) * 30}ms`, "--rise": "10px" } as React.CSSProperties}>
      <article aria-label={`${s.title}, coming soon`} className="scroll-rise h-full flex flex-col gap-4 rounded-[20px] p-5 min-h-[180px] border border-dashed border-line bg-paper">
        <header className="flex items-center gap-2.5 min-w-0">
          <IconTile icon={s.icon} accent="var(--color-ink-3)" />
          <h2 className="min-w-0 text-[14px] font-semibold text-ink-2"><span className="block truncate">{s.title}</span></h2>
          <span className="ml-auto"><Tag title="Not built yet">Coming soon</Tag></span>
        </header>
        <div className="flex-1 grid content-center gap-2" aria-hidden>
          {[78, 52, 64].map((w) => <span key={w} className="h-2 rounded-full bg-sunk" style={{ width: `${w}%` }} />)}
        </div>
        <p className="text-[12.5px] leading-snug text-ink-2">{s.line}</p>
      </article>
    </div>
  );
}
