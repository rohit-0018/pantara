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
  return (
    <fieldset className="grid gap-2 min-w-0">
      <legend className="block text-[11.5px] uppercase tracking-[0.08em] font-semibold text-ink-3 mb-1.5">Jobs to post</legend>
      <ul className="grid gap-1.5">
        {rows.map((r) => (
          <li key={r.seq} className="w-full">
            <label className={`w-full flex items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-[13.5px] ${r.posted || r.locked ? "bg-sunk text-ink-2" : "bg-surface cursor-pointer"}`}>
              <input type="checkbox" name="seqs" value={r.seq} checked={on.has(r.seq)} disabled={r.posted || !!r.locked} aria-describedby={r.locked ? `lock-${r.seq}` : undefined} onChange={() => flip(r.seq)} className="accent-brand w-4 h-4 shrink-0" />
              <span className="font-mono text-[11.5px] text-ink-3 w-6 shrink-0">#{r.seq}</span>
              <span className="min-w-0 flex-1 break-words">{r.title}{r.locked && <span id={`lock-${r.seq}`} className="flex items-start gap-1.5 mt-0.5 text-[12px] text-ink-3"><Icon name="lock" size={12} className="mt-0.5 shrink-0" />{r.locked}</span>}</span>
              <span className="text-[12.5px] font-semibold shrink-0 tabular-nums">{r.posted ? "posted" : r.locked ? "locked" : r.price ? <Amount minor={r.price} currency={r.currency} /> : "no price"}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="text-[13px] font-semibold" aria-live="polite">
        {chosen.length ? <>Posting {chosen.length} of {rows.filter((r) => !r.posted && !r.locked).length} · {[...by].map(([c, v]) => fmt(v, c)).join(" · ") || "no price yet"}{unpriced > 0 && <span className="font-normal text-ink-2"> · {unpriced} without a price</span>}</> : "Nothing ticked: Post sends every row that is not posted yet."}
      </p>
    </fieldset>
  );
}
