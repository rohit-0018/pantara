"use client";
// The Insights page's sections (Kirill, call 2026-11-26): a box each, a bold title and one figure that counts up, opened and closed with a
// press; inside, the rows behind the figure as one hairline list and at most one way on. The first two start open. Little text.
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { CountFigure } from "@/ui/motion";
import { Fold } from "../analytics/Fold";
import { IconTile, QUIET } from "../analytics/marks";
import { Rows } from "../analytics/rows";
import type { InsightSection } from "./shape";

// the house's flat box (design/11): the surface, a hairline, one radius; at rest it is quiet, the press warms the head
const BOX = "rounded-[22px] bg-surface border border-line";

export function InsightsView({ sections }: { sections: InsightSection[] }) {
  return (
    <div className="grid gap-3">
      {sections.map((s, i) => (
        <div key={s.key} className="arrive" style={{ "--delay": `${80 + i * 50}ms`, "--rise": "10px" } as React.CSSProperties}>
          <Fold label={s.title} open={i < 2} className={BOX} headClass="rounded-[22px] px-4 py-4 sm:px-5 transition-colors hover:bg-sunk/60 motion-reduce:transition-none" bodyClass="px-4 pb-5 sm:px-5 grid gap-3"
            head={
              <span className="flex items-center gap-3.5 min-w-0">
                <IconTile icon={s.icon} accent={s.accent} size={40} />
                <span className="min-w-0 flex-1 font-display font-[800] text-[20px] sm:text-[22px] leading-tight tracking-[-0.03em] text-ink truncate">{s.title}</span>
                <span className="shrink-0 grid justify-items-end leading-none">
                  <b className="font-display font-[800] text-[26px] sm:text-[30px] tracking-[-0.035em] text-ink"><CountFigure text={s.figure} /></b>
                  <span className="mt-1 text-[12px] text-ink-3 whitespace-nowrap">{s.unit}</span>
                </span>
              </span>
            }>
            <Rows rows={s.rows} empty={s.empty} />
            {s.move && <Link href={s.move.href} className={`group/move justify-self-start ${QUIET}`}>{s.move.label}<Icon name="arrow" size={13} className="transition-transform duration-200 group-hover/move:translate-x-0.5 motion-reduce:transition-none" /></Link>}
          </Fold>
        </div>
      ))}
    </div>
  );
}

/** Without House: what Insights reads, each a closed box with a lock, no figure; one way to House. Nothing sampled, nothing made up. */
export function InsightsLocked({ titles }: { titles: string[] }) {
  return (
    <div className="grid gap-3">
      <section aria-labelledby="in-lock" className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[22px] border border-line bg-surface p-5 md:px-6">
        <span aria-hidden className="house-badge relative overflow-hidden grid place-items-center size-11 shrink-0 rounded-[12px]"><Icon name="crown" size={20} /></span>
        <div className="grid gap-1 min-w-0 flex-1 basis-[240px]">
          <h2 id="in-lock" className="font-display font-[800] text-[20px] tracking-[-0.03em] text-ink">Part of House</h2>
          <p className="text-[13.5px] text-ink-2">Insights read your own projects.</p>
        </div>
        <Link href="/premium#plan-house" className="inline-flex items-center gap-1.5 h-10 shrink-0 rounded-full house-badge house-row px-5 text-[13.5px] font-semibold transition-[scale] active:scale-[0.98] motion-reduce:transition-none">See House on Plans<Icon name="arrow" size={14} /></Link>
      </section>
      <ul aria-label="What Insights read" className="grid gap-px rounded-[22px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
        {titles.map((t) => (
          <li key={t} className="flex items-center gap-3 bg-surface px-5 py-4 text-ink-3">
            <Icon name="lock" size={14} />
            <span className="font-display font-[800] text-[18px] tracking-[-0.025em] text-ink-2">{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
