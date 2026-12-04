"use client";
// The Insights page's sections (Kirill, call 2026-11-26): a box each, a bold title and one figure that counts up, opened and closed with a
// press; inside, the rows behind the figure as one hairline list and at most one way on. Every section with rows starts open; the empty ones
// are one line each at the foot (user 2026-11-29). Little text.
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { CountFigure } from "@/ui/motion";
import { Fold } from "../analytics/Fold";
import { IconTile, QUIET } from "../analytics/marks";
import { Rows } from "../analytics/rows";
import type { InsightSection, Headline } from "./shape";

// the house's flat box (design/11): the surface, a hairline, one radius; at rest it is quiet, the press warms the head
const BOX = "rounded-[22px] bg-surface border border-line";

export function InsightsView({ sections }: { sections: InsightSection[] }) {
  // a section with nothing to show is one quiet line at the foot, not a box that opens on "nothing yet" (user 2026-11-29)
  const full = sections.filter((s) => s.rows.length > 0), empty = sections.filter((s) => s.rows.length === 0);
  return (
    <div className="grid gap-3">
      {full.map((s, i) => (
        <div key={s.key} className="arrive" style={{ "--delay": `${80 + i * 50}ms`, "--rise": "10px" } as React.CSSProperties}>
          <Fold label={s.title} open className={BOX} headClass="rounded-[22px] px-4 py-4 sm:px-5 transition-colors hover:bg-sunk/60 motion-reduce:transition-none" bodyClass="px-4 pb-5 sm:px-5 grid gap-3"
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
      {empty.length > 0 && (
        <section aria-labelledby="in-empty" className={`${BOX} px-4 py-4 sm:px-5 grid gap-2`}>
          <h2 id="in-empty" className="text-[13px] font-semibold text-ink-3">Nothing to read yet</h2>
          <ul className="grid gap-1.5">
            {empty.map((s) => (
              <li key={s.key} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                <Icon name={s.icon} size={14} className="text-ink-3" />
                <b className="font-semibold text-ink">{s.title}</b>
                <span className="text-ink-2">{s.empty}</span>
                {s.move && <Link href={s.move.href} className="ml-auto text-[12.5px] font-semibold text-ink underline-offset-2 hover:underline">{s.move.label}</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

const TONE: Record<Headline["tone"], string> = { good: "var(--color-verified)", money: "var(--color-brand)", time: "var(--color-held)", people: "var(--color-verified)", watch: "var(--color-open)" };
/** each headline's glyph in its tone: the line says what it is about, never a coloured dot before it (house rule, 2026-12-01) */
const GLYPH: Record<Headline["tone"], "check" | "money" | "bolt" | "people" | "eye"> = { good: "check", money: "money", time: "bolt", people: "people", watch: "eye" };

/** The project's whole work, the same figures as its card in the picker, then what matters now in a line each. */
export function InsightsTop({ figures, headlines }: { figures: { label: string; value: string; sub?: string }[]; headlines: Headline[] }) {
  return (
    <div className="grid gap-3">
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px rounded-[22px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
        {figures.map((f) => (
          <div key={f.label} className="bg-surface grid gap-1 px-4 py-3.5 min-w-0">
            <dt className="text-[12px] font-semibold text-ink-3">{f.label}</dt>
            <dd className="font-display font-[800] text-[24px] leading-none tracking-[-0.03em] tabular-nums text-ink">{f.value}</dd>
            {f.sub && <dd className="text-[12px] text-ink-2 truncate">{f.sub}</dd>}
          </div>
        ))}
      </dl>
      <section aria-labelledby="in-now" className={`${BOX} px-4 py-4 sm:px-5 grid gap-2.5`}>
        <h2 id="in-now" className="font-display font-[800] text-[18px] tracking-[-0.025em] text-ink">What matters now</h2>
        {headlines.length ? (
          <ul className="grid gap-2">
            {headlines.map((h) => (
              <li key={h.text} className="flex items-start gap-2.5 text-[14px] leading-[1.5] text-ink">
                <span aria-hidden className="mt-[3px] shrink-0 grid" style={{ color: TONE[h.tone] }}><Icon name={GLYPH[h.tone]} size={15} /></span>
                {h.href ? <Link href={h.href} className="hover:underline underline-offset-2">{h.text}</Link> : <span>{h.text}</span>}
              </li>
            ))}
          </ul>
        ) : <p className="text-[13.5px] text-ink-2">Nothing to report yet. Post a job, or let Pantara AI make one, and this fills in.</p>}
      </section>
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
