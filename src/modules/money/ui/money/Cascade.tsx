// The cascade: how one settled hold split, part by part, from its release record (legacy/src/app/money/page.tsx §The cascade). Since
// 2026-12-07 (the owner: "do how it works the same way" as the invoice book) it is drawn as a paper beside the road: stamped released,
// the job it paid for, one bar split by who took what, a line a part with its share, and the total.
import Link from "next/link";
import { fmt } from "@/core/money";
import { StackBar } from "@/ui/proto";
import { Mark } from "@/ui/Mark";
import type { MoneyBoard } from "../../money-queries";
import { MONEY_HUE, CHIP } from "./tones";
import { Faced } from "@/ui/FaceName";
import "./money-depth.css";

const HUES = [MONEY_HUE.solid, "var(--color-ink-3)", "var(--color-open)"];

export function Cascade({ c }: { c: MoneyBoard["cascade"] }) {
  return (
    <section aria-labelledby="split-h" className="m-paper p-6 pt-8 grid gap-5">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-[14px] font-bold tracking-[-0.02em] text-ink"><Mark size={24} />Pantara</span>
        {c && <span className="inv-stamp" data-state={c.pending ? "issued" : "paid"}>{c.pending ? "Pending" : "Released"}</span>}
      </div>
      <div className="grid gap-1.5 min-w-0">
        <h2 id="split-h" className="text-[12.5px] font-semibold text-ink-3">Your last payment</h2>
        {c ? <Link href={`/jobs/${c.code}`} className="font-display font-[800] text-[20px] leading-[1.15] tracking-[-0.03em] text-ink hover:underline underline-offset-2 [overflow-wrap:anywhere]">{c.title}</Link>
          : <b className="font-display font-[800] text-[20px] leading-[1.15] tracking-[-0.03em] text-ink">Nothing has settled yet</b>}
      </div>
      {c && (
        <>
          <StackBar height={12} legend={false} total={Number(c.amount) / 100} parts={c.parts.map((p, i) => ({ label: p.label, value: Number(p.value) / 100, hue: HUES[i % HUES.length]! }))} />
          <ul className="grid gap-3.5 border-t border-dashed border-line pt-4">
            {c.parts.map((p, i) => (
              <li key={p.key} className="flex items-center justify-between gap-3 min-w-0">
                <span className="grid gap-0.5 min-w-0">
                  <span className="text-[14px] font-semibold text-ink">{p.label}</span>
                  {p.who && <span className="text-[12.5px] text-ink-2 truncate"><Faced face={"face" in p ? p.face : null}>{p.who}</Faced></span>}
                </span>
                <span className="flex items-center gap-2.5 shrink-0">
                  {/* its share, on a tint of its part of the bar */}
                  <span className={`${CHIP} text-ink-2 tabular-nums`} style={{ background: `color-mix(in srgb, ${HUES[i % HUES.length]} 18%, var(--color-surface))` }}>{c.amount > 0n ? ((Number(p.value) / Number(c.amount)) * 100).toFixed(1) : "0"}%</span>
                  <b className="font-display font-[800] text-[16px] tracking-[-0.03em] tabular-nums text-ink">{fmt(p.value, c.currency)}</b>
                </span>
              </li>
            ))}
          </ul>
          <div className="m-total rounded-[12px] flex items-baseline justify-between gap-4 px-4 py-3">
            <span className="text-[14px] font-bold text-ink">Total</span>
            <b className="font-display font-[800] text-[24px] tracking-[-0.03em] tabular-nums text-ink">{fmt(c.amount, c.currency)}</b>
          </div>
        </>
      )}
    </section>
  );
}
