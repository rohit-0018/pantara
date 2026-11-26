"use client";
// The analytics as a grid of square cards, two to four to a row by width and one on a phone, then the areas still to come; a card's
// press opens its rows in the sheet, and closing it gives the focus back to the card.
import { useRef, useState } from "react";
import { Card } from "./Card";
import { Sheet } from "./Sheet";
import type { CardSpec } from "./types";
import { GRID } from "./marks";

// the built cards only: the Coming soon row (Supply chain, Verticals, Competitors) is off until they are built (user 2026-11-25)
export function AnalyticsGrid({ cards, projectId }: { cards: CardSpec[]; projectId: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const from = useRef<HTMLElement | null>(null);
  const card = cards.find((c) => c.key === open) ?? null;
  return (
    <>
      <section aria-label="Analytics" className={GRID}>
        {cards.map((c, i) => <Card key={c.key} c={c} i={i} projectId={projectId} onOpen={(key, el) => { from.current = el; setOpen(key); }} />)}
      </section>
      <Sheet card={card} projectId={projectId} onClose={() => { setOpen(null); from.current?.focus(); }} />
    </>
  );
}
