"use client";
// One template on the Studio's start screen (Kirill 2026-11-22): a picture for the kind of business, the Pantara badge, the name, and the
// commercial facts at a glance: cost and time (estimates), its bricks drawn in their fields' colours, how much it covers, and its price in
// credits. The name's button covers the card, so a press anywhere opens the guided questions; the card holds no other control.
import { useId } from "react";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import type { TemplateCard } from "./shape";
import { TemplateScene } from "./TemplateScene";

export const priceWords = (credits: number) => (credits ? `${credits} credit${credits === 1 ? "" : "s"}` : "Free");

export function TemplateCardView({ card, price, onOpen, delay = 0 }: { card: TemplateCard; price: number; onOpen: (el: HTMLButtonElement) => void; delay?: number }) {
  const id = useId();
  const tone = { "--f": card.field.solid, "--hue-ink": card.field.deep, "--delay": `${delay}ms` } as React.CSSProperties;
  return (
    <article style={tone} className="arrive group relative h-full grid grid-rows-[auto_1fr] overflow-hidden rounded-[20px] border bg-[color-mix(in_srgb,var(--f)_5%,var(--color-surface))] border-[color-mix(in_srgb,var(--f)_24%,var(--color-line))] transition-[transform,border-color] duration-300 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--f)_62%,var(--color-line))] has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-offset-2 has-[button:focus-visible]:outline-brand motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative h-[112px] overflow-hidden" style={{ backgroundColor: card.field.deep }}>
        {/* its kind of business, drawn and moving (Kirill: "imagery or animation can vary by industry"); placeholders until the final art */}
        <div aria-hidden className="absolute inset-0 transition-transform duration-[900ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100"><TemplateScene kind={card.scene} solid={card.field.solid} deep={card.field.deep} /></div>
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#120a1f]/80 pl-1 pr-2.5 py-1 text-[11px] font-semibold text-white"><Mark size={16} />Pantara template</span>
      </div>
      <div className="grid content-between gap-3.5 p-4">
        <div className="grid gap-1.5">
          <span className="flex items-center justify-between gap-2">
            <span className="hue-ink inline-flex min-w-0 items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em]"><span aria-hidden className="size-2 shrink-0 rounded-[3px] bg-[var(--f)]" /><span className="truncate">{card.field.name}</span></span>
            {card.questions.length > 0 && <span className="shrink-0 text-[11px] text-ink-3">{card.questions.length + 4} questions</span>}
          </span>
          <h3 className="min-h-[2.75em] text-[15.5px] font-semibold leading-snug text-ink">
            <button type="button" onClick={(e) => onOpen(e.currentTarget)} aria-describedby={`${id}-f ${id}-p`} className="line-clamp-2 text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">{card.title}</button>
          </h3>
        </div>
        <dl id={`${id}-f`} className="grid grid-cols-2 gap-1.5">
          <Fact label="Cost" est value={card.cost.say} />
          <Fact label="Time" est value={card.weeks.say} />
          <div className="grid gap-1 rounded-[12px] bg-sunk/70 px-2.5 py-2">
            <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">Bricks</dt>
            <dd className="flex items-center gap-2 text-[13px] font-semibold text-ink"><span className="font-mono tabular-nums">{card.bricks}</span>
              {/* the bricks pop in one after another once the card is on screen (ui/motion Reveal, in the shelf) */}
              <span aria-hidden className="flex flex-wrap gap-[3px]">{card.spread.flatMap((s) => Array.from({ length: s.n }, (_, i) => ({ s, key: `${s.id}${i}` }))).map((b, k) => <span key={b.key} title={b.s.name} className="pop h-2.5 w-[5px] rounded-[2px]" style={{ background: b.s.solid, "--i": k } as React.CSSProperties} />)}</span>
              <span className="sr-only">in {card.spread.map((s) => `${s.n} ${s.name}`).join(", ")}</span></dd>
          </div>
          <div className="grid gap-1 rounded-[12px] bg-sunk/70 px-2.5 py-2">
            <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">Coverage · est.</dt>
            <dd className="flex items-center gap-2 text-[13px] font-semibold text-ink"><span className="font-mono tabular-nums">{card.coverage}%</span>
              <span aria-hidden className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><span className="grow-x block h-full rounded-full bg-[color-mix(in_srgb,var(--f)_75%,var(--color-ink))]" style={{ width: `${card.coverage}%`, "--i": 4 } as React.CSSProperties} /></span></dd>
          </div>
        </dl>
        <div className="flex items-center justify-between gap-2 border-t border-[color-mix(in_srgb,var(--f)_18%,var(--color-line))] pt-3 text-[12.5px]">
          <span id={`${id}-p`} className="text-ink-3">Price <b className="font-semibold text-ink-2">{priceWords(price)}</b></span>
          <span aria-hidden className="inline-flex items-center gap-1.5 font-semibold text-ink">Use template<Icon name="arrow" size={14} className="transition-transform duration-300 ease-[cubic-bezier(.16,1,.3,1)] motion-safe:group-hover:translate-x-1 motion-safe:group-has-[button:focus-visible]:translate-x-1 motion-reduce:transition-none" /></span>
        </div>
      </div>
    </article>
  );
}

function Fact({ label, value, est }: { label: string; value: string; est?: boolean }) {
  return (
    <div className="grid gap-1 rounded-[12px] bg-sunk/70 px-2.5 py-2">
      <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-3">{label}{est && " · est."}</dt>
      <dd className="truncate font-mono text-[13px] font-semibold tabular-nums text-ink">{value}</dd>
    </div>
  );
}
