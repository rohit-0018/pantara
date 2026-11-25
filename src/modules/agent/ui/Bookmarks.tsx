"use client";
import Link from "next/link";
import type { Bookmark } from "../bookmarks";
import { STUDIO_SAY } from "./AskAbout";
import { eyebrow } from "./BrickParts";
import { Icon } from "@/ui/icons";

const action = "inline-flex items-center gap-1 h-8 px-3 rounded-full text-[12px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export function Bookmarks({ marks, threadId, onGo }: { marks: Bookmark[]; threadId: string | null; /** closes the phone sheet over the chat */ onGo: () => void }) {
  if (!marks.length) return null;
  const ask = (say: string) => window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: say }));
  const go = (cardId: string) => {
    const card = document.getElementById(`card-${cardId}`);
    if (!card) return;
    onGo();
    card.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    card.focus({ preventScroll: true });
  };
  return (
    <section aria-label="Bookmarks" className="grid gap-2">
      <h2 className={eyebrow}>Bookmarks · {marks.length}</h2>
      <ul className="stagger grid gap-2">
        {marks.map((m, i) => (
          <li key={m.key} style={{ animationDelay: `${i * 60}ms` }} className="grid gap-2 rounded-[18px] border border-line bg-paper p-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span aria-hidden className={`shrink-0 w-7 h-7 grid place-items-center rounded-full ${m.kind === "piece" ? "bg-brand text-[#1b1420]" : "bg-sunk text-ink-2"}`}>
                <Icon name={m.kind === "piece" ? "bolt" : "folder"} size={14} />
              </span>
              <span className="grid gap-0.5 min-w-0">
                <span className="text-[13px] font-semibold text-ink break-words">{m.label}</span>
                <span className="text-[11.5px] text-ink-3">{m.kind === "piece" ? "Pantara AI piece" : "Plan"} · {m.waiting ? "waiting for your yes" : "set aside"}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 pl-9">
              {m.waiting
                ? <button type="button" onClick={() => go(m.cardId)} className={`${action} bg-ink text-paper hover:opacity-90`}>Go to the card</button>
                : <button type="button" onClick={() => ask(m.ask)} className={`${action} bg-ink text-paper hover:opacity-90`}>Ask again</button>}
              {m.planId && threadId && <Link href={`/studio?c=${threadId}&plan=${m.planId}`} scroll={false} className={`${action} border border-line text-ink-2 hover:bg-sunk`}>Open it <Icon name="arrow" size={12} /></Link>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
