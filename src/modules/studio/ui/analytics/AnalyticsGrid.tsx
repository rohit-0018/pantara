"use client";
// The analytics as a grid of square cards, two to four to a row by width and one on a phone, then the areas still to come; a card's
// press opens its rows in the sheet, and closing it gives the focus back to the card.
import { useRef, useState } from "react";
import { Card, SoonCard } from "./Card";
import { Sheet } from "./Sheet";
import type { CardSpec, SoonSpec } from "./types";
import { GRID } from "./marks";

export function AnalyticsGrid({ cards, soon, projectId }: { cards: CardSpec[]; soon: SoonSpec[]; projectId: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const from = useRef<HTMLElement | null>(null);
  const card = cards.find((c) => c.key === open) ?? null;
  return (
    <>
      <section aria-label="Analytics" className={GRID}>
        {cards.map((c, i) => <Card key={c.key} c={c} i={i} projectId={projectId} onOpen={(key, el) => { from.current = el; setOpen(key); }} />)}
      </section>
      <section aria-labelledby="an-soon" className="grid gap-3">
        <h2 id="an-soon" className="text-[11px] uppercase tracking-[0.1em] font-semibold text-ink-3">Coming soon</h2>
        <div className={GRID}>{soon.map((s, i) => <SoonCard key={s.key} s={s} i={cards.length + i} />)}</div>
      </section>
      <Sheet card={card} projectId={projectId} onClose={() => { setOpen(null); from.current?.focus(); }} />
    </>
  );
}
