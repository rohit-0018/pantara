"use client";
// The Societies list's toolbar and what it filters (2026-12-07, the owner of the plain cards: "what happened to the other data"): how to
// join as one row of choices with their counts, and a search over name, owner and purpose. The cards themselves are drawn by the server;
// each sits in a FinderItem that hides when it does not match, and each section counts what is left (the way RecordTabs hides its panels).
import { createContext, useContext, useState } from "react";
import { Icon } from "@/ui/icons";
import { H2, COUNT } from "./type";

type Picked = { kind: string; q: string };
const Ctx = createContext<Picked>({ kind: "all", q: "" });
/** One way of joining, with how many societies on the page use it. */
export type FinderKind = { id: string; name: string; n: number };
/** What a card is matched on: its way of joining, and its words in lower case. */
export type FinderKey = { kind: string; hay: string };
const matches = (p: Picked, k: FinderKey) => (p.kind === "all" || p.kind === k.kind) && (!p.q || k.hay.includes(p.q));

const SEG = "shrink-0 inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-[background-color,color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

export function Finder({ kinds, total, children }: { kinds: FinderKind[]; total: number; children: React.ReactNode }) {
  const [kind, setKind] = useState("all");
  const [q, setQ] = useState("");
  return (
    <div className="grid gap-7 min-w-0">
      <div className="flex items-center justify-between gap-x-4 gap-y-3 flex-wrap min-w-0">
        <div role="group" aria-label="How to join" className="flex gap-1 rounded-full bg-sunk p-1 max-w-full overflow-x-auto max-sm:flex-wrap max-sm:rounded-[22px]">
          {[{ id: "all", name: "All", n: total }, ...kinds].map((k) => (
            <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)} className={`${SEG} ${kind === k.id ? "bg-surface text-ink shadow-[0_6px_16px_-10px_rgba(29,19,32,0.45)]" : "text-ink-2 hover:text-ink"}`}>
              {k.name}<span className={`tabular-nums rounded-full px-1.5 text-[11px] ${kind === k.id ? "bg-brand-soft text-brand-ink" : "bg-surface/70 text-ink-3"}`}>{k.n}</span>
            </button>
          ))}
        </div>
        <label className="relative block">
          <span className="sr-only">Search societies</span>
          <span aria-hidden className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3 pointer-events-none"><Icon name="search" size={15} /></span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" maxLength={80}
            className="h-10 w-[220px] max-w-full rounded-full bg-surface pl-10 pr-4 text-[13.5px] text-ink placeholder:text-ink-3 shadow-[inset_0_0_0_1px_var(--color-line)] outline-none transition-shadow focus-visible:shadow-[inset_0_0_0_1.5px_var(--color-ink)]" />
        </label>
      </div>
      <Ctx.Provider value={{ kind, q: q.trim().toLowerCase() }}>{children}</Ctx.Provider>
    </div>
  );
}

/** One card's place in the grid: hidden, not unmounted, while it does not match what is picked. */
export function FinderItem({ kind, hay, children }: FinderKey & { children: React.ReactNode }) {
  const p = useContext(Ctx);
  return <div hidden={!matches(p, { kind, hay })} className="scroll-rise grid min-w-0">{children}</div>;
}

/** A section of cards under its heading; the count beside it is what matches while something is picked, every society behind it otherwise. */
export function FinderGroup({ id, title, items, total, empty, children }: { id: string; title: string; items: FinderKey[];
  /** every society behind the heading, when the page holds only some of them */ total?: number; /** said when the section has none at all */ empty?: React.ReactNode; children: React.ReactNode }) {
  const p = useContext(Ctx);
  const picking = p.kind !== "all" || !!p.q;
  const shown = items.filter((k) => matches(p, k)).length;
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="arrive grid gap-4 scroll-mt-20 min-w-0">
      <h2 id={`${id}-h`} className={H2}>{title} <span className={COUNT}>{picking ? shown : total ?? items.length}</span></h2>
      {items.length === 0 ? empty : shown === 0 ? <p className="rounded-[18px] bg-surface px-5 py-4 text-[14px] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]">No societies match.</p> : null}
      {children}
    </section>
  );
}
