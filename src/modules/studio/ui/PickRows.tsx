"use client";
// Which rows go out: each one ticked by default with its title and price, rows already posted shown and left out, and the sum
// of what is ticked said back as it changes.
import { Amount } from "@/ui/Approx";
import { useState } from "react";
import { fmt } from "@/core/money";
import { Icon } from "@/ui/icons";

type Pick = { seq: number; title: string; price: string | null; currency: string; posted: boolean; /** a capital row this company may not post yet: why */ locked?: string | null };

export function PickRows({ rows }: { rows: Pick[] }) {
  const [on, setOn] = useState(() => new Set(rows.filter((r) => !r.posted && !r.locked).map((r) => r.seq)));
  // after a save the page sends new rows without remounting this list: a row it has not seen before arrives ticked, as every row did
  // at first, a row that is gone is let go, and what the member unticked stays unticked
  const [seen, setSeen] = useState(() => rows.map((r) => r.seq).join(","));
  const now = rows.map((r) => r.seq).join(",");
  if (now !== seen) {
    const before = new Set(seen.split(",").filter(Boolean).map(Number));
    setSeen(now);
    setOn((s) => new Set([...rows.filter((r) => !r.posted && !r.locked && (s.has(r.seq) || !before.has(r.seq))).map((r) => r.seq)]));
  }
  const chosen = rows.filter((r) => on.has(r.seq));
  const by = new Map<string, bigint>();
  for (const r of chosen) if (r.price) by.set(r.currency, (by.get(r.currency) ?? 0n) + BigInt(r.price));
  const unpriced = chosen.filter((r) => !r.price).length;
  const flip = (seq: number) => setOn((s) => { const n = new Set(s); if (n.has(seq)) n.delete(seq); else n.add(seq); return n; });
  const pickable = rows.filter((r) => !r.posted && !r.locked);
  const all = pickable.length > 0 && pickable.every((r) => on.has(r.seq));
  const link = "text-[12px] font-semibold text-ink-2 hover:text-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-40 disabled:no-underline";
  return (
    <fieldset className="grid gap-2 min-w-0">
      <legend className="sr-only">Jobs to post</legend>
      <div className="flex items-center gap-3">
        <span className="mr-auto text-[11.5px] uppercase tracking-[0.1em] font-bold text-ink-2" aria-hidden>Jobs to post</span>
        <button type="button" className={link} disabled={all} onClick={() => setOn(new Set(pickable.map((r) => r.seq)))}>Select all</button>
        <button type="button" className={link} disabled={on.size === 0} onClick={() => setOn(new Set())}>Select none</button>
      </div>
      <ul className="grid gap-1 max-h-[640px] overflow-y-auto overscroll-contain -mx-1 px-1 py-1">
        {rows.map((r) => (
          <li key={r.seq} className="w-full">
            <label className={`w-full flex items-center gap-3 rounded-[12px] px-3 py-2 text-[13.5px] motion-safe:transition-colors ${r.posted || r.locked ? "bg-sunk text-ink-2" : on.has(r.seq) ? "bg-surface shadow-[var(--lift-1)] cursor-pointer" : "bg-transparent hover:bg-surface cursor-pointer text-ink-2"}`}>
              <input type="checkbox" name="seqs" value={r.seq} checked={on.has(r.seq)} disabled={r.posted || !!r.locked} aria-describedby={r.locked ? `lock-${r.seq}` : undefined} onChange={() => flip(r.seq)} className="accent-brand w-4 h-4 shrink-0" />
              <span className="font-mono text-[11.5px] text-ink-3 w-6 shrink-0 tabular-nums text-right">{r.seq}</span>
              <span className="min-w-0 flex-1 truncate" title={r.title}>{r.title}{r.locked && <span id={`lock-${r.seq}`} className="flex items-start gap-1.5 mt-0.5 text-[12px] text-ink-3 whitespace-normal"><Icon name="lock" size={12} className="mt-0.5 shrink-0" />{r.locked}</span>}</span>
              <span className="text-[12.5px] font-semibold shrink-0 tabular-nums">{r.posted ? "posted" : r.locked ? "locked" : r.price ? <Amount minor={r.price} currency={r.currency} /> : <span className="font-normal text-ink-3">no price</span>}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="text-[13px] font-semibold" aria-live="polite">
        {chosen.length ? <>Posting {chosen.length} of {pickable.length} · {[...by].map(([c, v]) => fmt(v, c)).join(" · ") || "no price yet"}{unpriced > 0 && <span className="font-normal text-ink-2"> · {unpriced} without a price</span>}</> : "Nothing ticked: Post sends every row that is not posted yet."}
      </p>
    </fieldset>
  );
}
