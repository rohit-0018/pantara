// Where it all is (legacy MoneyMap): one band per currency, split in the four states, each as wide as its share of everything in play.
// The four are one whole: held here is money on work not yet delivered, and settled counts what moved both ways, not netted.
import Link from "next/link";
import { H, Money, Empty } from "@/ui/proto";
import type { MoneyStates } from "../../state-queries";
import { MONEY_STATES } from "../../queries";
import { STATE_META } from "./reasons";

const SAYS = { owed: "Delivered by you, waiting on a tick or being confirmed.", owing: "Not paid in yet, or delivered to you and yours to tick.", held: "Paid in and locked while the work is done.", settled: "Moved, both ways: paid to you and paid by you." } as const;

export function WhereItIs({ s, order }: { s: MoneyStates; order: string[] }) {
  const rank = (c: string) => { const i = order.indexOf(c); return i < 0 ? 99 : i; };
  const cur = [...new Set(MONEY_STATES.flatMap((k) => Object.keys(s.states[k].by)))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  const bands = cur.map((c) => ({ c, parts: MONEY_STATES.map((k) => ({ k, v: s.states[k].by[c] ?? 0n, n: s.states[k].nBy[c] ?? 0 })) })).filter((b) => b.parts.some((p) => p.v > 0n));
  return (
    <section aria-labelledby="where-h" className="grid gap-4">
      <H sub="One quantity in four states. Each band is as wide as its share of everything in play."><span id="where-h">Where it all is</span></H>
      {bands.length === 0 ? <Empty title="No money is in play yet">Nothing is owed to you, owed by you, held or settled. When a job of yours is taken, this is where its money sits and what it waits on.</Empty>
        : bands.map(({ c, parts }) => {
          const total = parts.reduce((t, p) => t + p.v, 0n);
          return (
            <div key={c} className="grid gap-3">
              {bands.length > 1 && <span className="text-[12.5px] font-semibold text-ink-2">{c}</span>}
              <div className="flex gap-[2px] h-[44px] rounded-[12px] overflow-hidden" role="img" aria-label={parts.filter((p) => p.v > 0n).map((p) => `${STATE_META[p.k].name} ${Math.round(Number((p.v * 1000n) / total) / 10)}%`).join(", ")}>
                {parts.filter((p) => p.v > 0n).map((p) => <span key={p.k} className="min-w-[4px]" style={{ flex: `${Number((p.v * 10000n) / total) / 10000} 1 0`, background: STATE_META[p.k].tone.solid }} />)}
              </div>
              <ul className="grid gap-3 grid-cols-2 lg:grid-cols-4">
                {parts.map((p) => (
                  <li key={p.k} className="min-w-0">
                    <Link href={`/money/${p.k}`} className="grid gap-1 pl-3 py-0.5 hover:underline" style={{ boxShadow: `inset 3px 0 0 ${STATE_META[p.k].tone.solid}` }}>
                      <span className="text-[13px] font-semibold">{STATE_META[p.k].name}{p.v > 0n ? ` · ${Math.round(Number((p.v * 100n) / total))}%` : ""}</span>
                      <Money minor={p.v} currency={c} size={20} weight={800} tone={p.v > 0n ? STATE_META[p.k].tone.deep : "var(--color-ink-3)"} />
                      <span className="text-[12px] text-ink-3 leading-[1.4]">{SAYS[p.k]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
    </section>
  );
}
