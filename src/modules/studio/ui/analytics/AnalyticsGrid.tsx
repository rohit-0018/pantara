"use client";
// The analytics as sections that open and close (Kirill, call 2026-11-26: "more interactive, more live, bolder titles, less text"): money and
// time, people and prices, the plan. Each head says its figures in a word or two, so a folded section still reads; the cards in it are two
// to four to a row by width and one on a phone. A card's press opens its rows in the sheet, and closing it gives the focus back to the card.
import { useRef, useState } from "react";
import { Card } from "./Card";
import { Sheet } from "./Sheet";
import { Fold } from "./Fold";
import { CountFigure } from "@/ui/motion";
import type { CardSpec } from "./types";
import { GRID } from "./marks";

/** The sections in the order Kirill read the cards out; a card in none of them lands in the last. */
export const SECTIONS = [
  { key: "money", title: "Money and time", cards: ["spend", "progress", "timeline"] },
  { key: "people", title: "People and prices", cards: ["who", "price"] },
  { key: "plan", title: "The plan", cards: ["split", "legal", "capital"] },
] as const;

export function sectionsOf(cards: CardSpec[]) {
  const known = new Set<string>(SECTIONS.flatMap((s) => s.cards));
  return SECTIONS.map((s, i) => ({ key: s.key, title: s.title, cards: cards.filter((c) => (s.cards as readonly string[]).includes(c.key) || (i === SECTIONS.length - 1 && !known.has(c.key))) })).filter((s) => s.cards.length);
}

// the built cards only: the Coming soon row (Supply chain, Verticals, Competitors) is off until they are built (user 2026-11-25)
export function AnalyticsGrid({ cards, projectId }: { cards: CardSpec[]; projectId: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const from = useRef<HTMLElement | null>(null);
  const card = cards.find((c) => c.key === open) ?? null;
  const sections = sectionsOf(cards);
  // a card's turn across the page, so the cards arrive one after another down the sections
  const turn = new Map(sections.flatMap((s) => s.cards).map((c, i) => [c.key, i]));
  return (
    <>
      <section aria-label="Analytics" className="grid gap-9">
        {sections.map((s) => (
          <Fold key={s.key} label={s.title} bodyClass="pt-5" className="arrive" headClass="rounded-[14px]"
            head={
              <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5">
                <span className="font-display font-[800] text-[24px] md:text-[28px] leading-none tracking-[-0.035em] text-ink">{s.title}</span>
                {/* the figures said once more, short, so a folded section still reads */}
                <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px] text-ink-3">
                  {s.cards.map((c) => <span key={c.key} className="whitespace-nowrap"><b className="font-semibold text-ink-2"><CountFigure text={c.figure} /></b>{c.unit ? ` ${c.unit}` : ""}</span>)}
                </span>
              </span>
            }>
            <div className={GRID}>
              {s.cards.map((c) => <Card key={c.key} c={c} i={turn.get(c.key) ?? 0} projectId={projectId} onOpen={(key, el) => { from.current = el; setOpen(key); }} />)}
            </div>
          </Fold>
        ))}
      </section>
      <Sheet card={card} projectId={projectId} onClose={() => { setOpen(null); from.current?.focus(); }} />
    </>
  );
}
