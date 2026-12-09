"use client";
// Engage next (design/42 C7), the one loud thing on Today: an index card per person worth a message now, its tab naming the reason in a word,
// the reasons under the name, and Draft a message opening in the card.
import Link from "next/link";
import { useState } from "react";
import { DraftPanel } from "./DraftPanel";
import { Face } from "./marks";
import type { EventChannel } from "../schema";

export type DeckCard = { id: string; name: string; sub: string | null; reasons: string[]; channels: EventChannel[]; channel: EventChannel | null };

/** The tab's word, from the strongest reason. */
export function tabWord(reason: string | undefined): { word: string; quiet?: boolean } {
  if (!reason) return { word: "Worth a hello", quiet: true };
  if (reason.startsWith("They wrote last")) return { word: "Waiting on you" };
  if (reason.startsWith("You marked them priority")) return { word: "Priority" };
  if (reason.startsWith("They had")) return { word: "Has news" };
  if (reason.startsWith("Your watch found")) return { word: "A way in" };
  if (reason.startsWith("Their company fits")) return { word: "Good fit" };
  if (reason.startsWith("Quiet for") || reason.startsWith("A close friend")) return { word: "Gone quiet", quiet: true };
  return { word: "Not spoken yet", quiet: true };
}

export function Deck({ cards }: { cards: DeckCard[] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul className="crm-cards" aria-label="Engage next">
      {cards.map((c, i) => {
        const t = tabWord(c.reasons[0]);
        return (
          <li key={c.id} className="crm-card" style={{ "--i": i } as React.CSSProperties}>
            <span className="crm-tab-ear" data-tone={t.quiet ? "quiet" : undefined}>{t.word}</span>
            <div className="flex items-center gap-3 min-w-0">
              <Face name={c.name} size={42} />
              <div className="grid min-w-0">
                <Link href={`/contacts/${c.id}`} className="font-[700] text-[15.5px] leading-snug truncate hover:underline">{c.name}</Link>
                {c.sub && <span className="text-[13px] text-ink-2 truncate">{c.sub}</span>}
              </div>
            </div>
            <ul className="grid gap-1 text-[13.5px] leading-[1.45] text-ink-2">
              {c.reasons.map((r, k) => <li key={r} className={k === 0 ? "text-ink font-[600]" : ""}>{r}</li>)}
            </ul>
            {open === c.id ? <DraftPanel contactId={c.id} channels={c.channels} initial={c.channel} compact /> : (
              <div className="flex gap-2 flex-wrap pt-1">
                <button type="button" className="crm-btn crm-btn-brand h-9 px-4 text-[13.5px]" onClick={() => setOpen(c.id)}>Draft a message</button>
                <Link href={`/contacts/${c.id}`} className="crm-btn crm-btn-line h-9 px-4 text-[13.5px]">Open</Link>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
