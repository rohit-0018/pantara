"use client";
// Every piece Pantara AI made, as small cards (call 2026-11-26, 18:27 to 18:40: "full page boxes don't fit, too much text, not clean.
// Interactive: you can add or change certain things"): the piece's face, its title and one line under it; a press opens it, and on a made
// piece Change opens its change box and Download keeps its file (a plain anchor with `download`, so no loading bar starts). A filter by
// kind sits above, and the way to make something new.
import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/ui/icons";
import { Mark } from "@/ui/Mark";
import { KIND_WORDS, kindsOf, type MadeCard, type MadeKind } from "./shape";

// a page and a text have no face of their own here: their kind's mark on a quiet ground
function Face({ c }: { c: MadeCard }) {
  if (c.thumb) return (
    <span className={`grid place-items-center h-full ${c.kind === "photo" ? "" : "bg-white p-4"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a data URL of the sanitised drawing, or the company's own stored picture */}
      <img src={c.thumb} alt="" loading="lazy" className={c.kind === "photo" ? "w-full h-full object-cover" : "max-w-full max-h-full object-contain"} />
    </span>
  );
  return (
    <span aria-hidden className="grid place-items-center h-full text-ink-3">
      {c.kind === "site"
        ? <svg width="44" height="36" viewBox="0 0 44 36" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="1.5" y="1.5" width="41" height="33" rx="5" /><path d="M1.5 9h41" /><path d="M8 16h18M8 22h28M8 28h12" strokeLinecap="round" /></svg>
        : c.kind === "text"
          ? <svg width="34" height="40" viewBox="0 0 34 40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><rect x="1.5" y="1.5" width="31" height="37" rx="5" /><path d="M8 11h18M8 17h18M8 23h18M8 29h10" /></svg>
          : <Icon name="doc" size={32} />}
    </span>
  );
}

const STATE = { running: "Being made", failed: "Did not finish" } as const;
const ACT = "relative z-10 inline-flex items-center gap-1 h-8 px-3 rounded-full text-[12.5px] font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

function Card({ c, i }: { c: MadeCard; i: number }) {
  const id = `made-${c.id}`;
  return (
    <li className="arrive mk-cardwrap" style={{ "--delay": `${80 + Math.min(i, 11) * 30}ms`, "--rise": "10px" } as React.CSSProperties}>
      <article aria-labelledby={id} className="mk-card group relative h-full flex flex-col rounded-[22px] bg-surface border border-line overflow-hidden">
        <div className="relative aspect-[4/3] bg-sunk border-b border-line">
          <Face c={c} />
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-surface/90 text-[11.5px] font-semibold text-ink-2"><Mark size={11} />{KIND_WORDS[c.kind].one}</span>
          {c.state !== "done" && <span className="absolute right-3 top-3 inline-flex items-center h-6 px-2.5 rounded-full bg-surface/90 text-[11.5px] font-semibold text-ink">{STATE[c.state]}</span>}
        </div>
        <div className="flex-1 grid content-start gap-1 p-4">
          {/* the card's own press: the title's link stretched over the card, under the actions */}
          <h2 id={id} className="text-[15px] font-semibold leading-snug text-ink line-clamp-2">
            <Link href={c.href} className="after:absolute after:inset-0 after:z-[1] after:rounded-[22px] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ink">{c.title}</Link>
          </h2>
          <p className="truncate text-[12.5px] text-ink-3">{c.version > 1 ? `Version ${c.version} · ` : ""}{c.plan}</p>
        </div>
        {(c.change || c.download) && (
          <footer className="flex items-center gap-1.5 px-4 pb-4">
            {c.change && <Link href={c.change} className={`${ACT} bg-sunk text-ink hover:bg-[color:var(--tint-brand)]`}>Change</Link>}
            {c.download && <a href={c.download} download className={`${ACT} text-ink-2 hover:bg-sunk hover:text-ink`}>Download</a>}
            <Icon name="arrow" size={14} className="ml-auto text-ink-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-ink motion-reduce:transition-none" />
          </footer>
        )}
      </article>
    </li>
  );
}

const CHIP = "inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-semibold cursor-pointer transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const GRID = "grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))]";

export function MadeShelf({ cards }: { cards: MadeCard[] }) {
  const [kind, setKind] = useState<MadeKind | null>(null);
  const kinds = kindsOf(cards);
  const shown = kind ? cards.filter((c) => c.kind === kind) : cards;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        {kinds.length > 1 && (
          <div role="group" aria-label="Show" className="flex flex-wrap gap-1.5">
            <button type="button" aria-pressed={kind === null} onClick={() => setKind(null)} className={`${CHIP} ${kind === null ? "bg-ink text-paper" : "bg-sunk text-ink-2 hover:text-ink hover:bg-line"}`}>All<span className="tabular-nums opacity-70">{cards.length}</span></button>
            {kinds.map((k) => (
              <button key={k.kind} type="button" aria-pressed={kind === k.kind} onClick={() => setKind(k.kind)} className={`${CHIP} ${kind === k.kind ? "bg-ink text-paper" : "bg-sunk text-ink-2 hover:text-ink hover:bg-line"}`}>{KIND_WORDS[k.kind].many}<span className="tabular-nums opacity-70">{k.n}</span></button>
            ))}
          </div>
        )}
        <Link href="/studio" className="ml-auto inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-brand text-[13px] font-semibold text-[#1b1420] transition-[scale] active:scale-[0.98] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Make something new<Icon name="arrow" size={14} /></Link>
      </div>
      <ul aria-label="Made by Pantara AI" className={GRID}>{shown.map((c, i) => <Card key={c.id} c={c} i={i} />)}</ul>
    </div>
  );
}
