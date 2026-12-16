"use client";
// The Now strip (design/35, 2026-12-09): the head's four counts, read from one source (nowOf). Each is a button: it shows only those bricks on the
// map and scrolls to them; pressing it again shows all. A count of 0 is quiet, never hidden.
import { useState } from "react";
import type { Now, PlanFigures } from "../plan-figures";
import type { NowKind } from "./map-model";

const NONE: Record<NowKind, string> = { making: "None making now", made: "Nothing made yet", waiting: "Nothing is waiting on you", market: "Nothing is on the Market yet" };
const TONE: Record<NowKind, string> = { making: "text-brand-ink", made: "text-ink", waiting: "text-delivered-deep", market: "text-ink" };

export function NowStrip({ now, names, asks = 0, notPosted }: { now: Now; names: PlanFigures["names"]; asks?: number; /** nothing posted yet: the Market cell says what waits to be posted */ notPosted: boolean }) {
  const [on, setOn] = useState<NowKind | null>(null);
  const [none, setNone] = useState<string | null>(null);
  const list = (xs: string[], none: string) => (xs.length ? xs.join(", ") : none);
  const cells: { kind: NowKind; n: number; word: string; sub: string }[] = [
    { kind: "making", n: now.making, word: "Making", sub: list(names.making, notPosted && now.readyToPost + now.making === 0 ? "Not started" : "Nothing being made") },
    { kind: "made", n: now.made, word: "Made", sub: list(names.made, now.closed ? `${now.closed} done on the Market` : "Nothing yet") },
    { kind: "waiting", n: now.waiting, word: "Waiting on you", sub: [now.confirm ? `${now.confirm} to confirm` : "", now.yours ? `${now.yours} yours to do` : "", now.rules ? `${now.rules} from a Rule` : "", asks ? `${asks} ${asks === 1 ? "company asks" : "companies ask"}` : "", now.unpriced ? `${now.unpriced} need a price` : "", now.failed ? `${now.failed} stopped` : ""].filter(Boolean).join(" · ") || "Nothing needs you" },
    { kind: "market", n: now.market, word: "On the Market", sub: now.market ? "Posted, open or in hand" : now.readyToPost ? `${now.readyToPost} ready to post` : [now.closed ? `${now.closed} done` : "", now.stopped ? `${now.stopped} withdrawn` : ""].filter(Boolean).join(" · ") || "None posted" },
  ];
  const press = (k: NowKind, n: number) => {
    const map = document.getElementById("bricks");
    if (n === 0) { setOn(null); setNone(NONE[k]); if (map) delete map.dataset.focus; return; } // a count of none shows all and says so, never scrolls to nothing
    setNone(null);
    const next = on === k ? null : k;
    setOn(next);
    if (!map) return;
    if (!next) { delete map.dataset.focus; return; }
    map.dataset.focus = next;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    map.scrollIntoView({ block: "start", behavior: calm });
    map.querySelector<HTMLElement>(`[data-brick="${next}"] button[data-node], [data-brick="${next}"].pm-node`)?.focus({ preventScroll: true }); // focus pans the map to the first one (its own reveal)
  };
  return (
    <>
    <nav aria-label="Now" className="@3xl:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-px bg-line border-t border-line overflow-hidden rounded-b-[20px] -mx-4 md:-mx-5 -mb-4 md:-mb-5 mt-1">
      {cells.map((c) => (
        <button key={c.kind} type="button" aria-pressed={on === c.kind} onClick={() => press(c.kind, c.n)} className={`text-left grid gap-0.5 content-start h-[104px] overflow-hidden px-4 md:px-5 py-3.5 bg-surface transition-colors motion-reduce:transition-none hover:bg-sunk aria-pressed:bg-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink`}>
          <span className={`font-display font-[800] text-[28px] md:text-[34px] leading-none tracking-[-0.04em] tabular-nums ${c.n ? TONE[c.kind] : "text-ink-3"}`}>{c.n}</span>
          <span className="inline-flex items-center gap-2 font-semibold text-[14px] text-ink">{c.word}{c.kind === "making" && c.n > 0 && <span aria-hidden className="size-1.5 rounded-full bg-brand motion-safe:animate-pulse" />}</span>
          <span className="text-[12px] text-ink-3 truncate">{c.sub}</span>
        </button>
      ))}
    </nav>
    {none && <p role="status" className="@3xl:col-span-2 text-[13px] text-ink-2 px-1">{none}.</p>}
    </>
  );
}
