"use client";
// How money moves, drawn as the road it travels (the owner 2026-12-07: "do how it works the same way" as the invoice book): four stops
// joined by a line a coin runs along, paid in, held, released, paid out, and a switch for how the buyer pays (card, bank transfer, USDC)
// that rewrites the stops where the rail changes them. The same facts the dark room of three cards said (legacy money page foot).
import { useState } from "react";
import { Icon, type IconName } from "@/ui/icons";
import { H2 } from "./tones";
import "./money-depth.css";

const RAILS = [
  { id: "card", name: "Card", icon: "card" as IconName, paid: "The buyer pays by card.", held: "With the payment provider, not in a Pantara account.", out: "From your balance to your bank." },
  { id: "bank", name: "Bank transfer", icon: "building" as IconName, paid: "The buyer sends a transfer with the job's reference.", held: "With Pantara. An operator confirms the transfer by its reference.", out: "From your balance to your bank." },
  { id: "usdc", name: "USDC", icon: "money" as IconName, paid: "The buyer sends USDC with the job's memo.", held: "At Pantara's treasury address. An operator confirms it by its hash.", out: "From your balance to your wallet." },
] as const;
type Rail = (typeof RAILS)[number]["id"];
const SEG = "shrink-0 inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-[background-color,color,box-shadow] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink";

export function Journey() {
  const [rail, setRail] = useState<Rail>("card");
  const r = RAILS.find((x) => x.id === rail)!;
  const stops: { icon: IconName; title: string; line: string }[] = [
    { icon: r.icon, title: "Paid in", line: r.paid },
    { icon: "lock", title: "Held", line: r.held },
    { icon: "check", title: "Released", line: "Both sides tick the job done." },
    { icon: "out", title: "Paid out", line: r.out },
  ];
  return (
    <section aria-labelledby="how-h" className="grid gap-3.5 min-w-0">
      <div className="flex items-center justify-between gap-x-4 gap-y-3 flex-wrap">
        <h2 id="how-h" className={H2}>How money moves</h2>
        <div role="group" aria-label="How the buyer pays" className="flex gap-1 rounded-full bg-sunk p-1 max-w-full overflow-x-auto max-sm:flex-wrap max-sm:rounded-[22px]">
          {RAILS.map((x) => (
            <button key={x.id} type="button" aria-pressed={rail === x.id} onClick={() => setRail(x.id)} className={`${SEG} ${rail === x.id ? "bg-surface text-ink shadow-[0_6px_16px_-10px_rgba(29,19,32,0.45)]" : "text-ink-2 hover:text-ink"}`}>{x.name}</button>
          ))}
        </div>
      </div>
      <div className="rounded-[20px] bg-surface px-5 md:px-7 py-6 md:py-7 grid gap-6 shadow-[inset_0_0_0_1px_var(--color-line)] min-w-0">
        <ol className="grid gap-5 md:gap-4 md:grid-cols-4">
          {stops.map((s, i) => (
            <li key={s.title} className="j-stop grid grid-cols-[auto_minmax(0,1fr)] md:grid-cols-1 gap-x-4 gap-y-3 content-start min-w-0">
              <div className="flex items-center min-w-0">
                <span aria-hidden className={`grid place-items-center size-11 shrink-0 rounded-[14px] ${i === stops.length - 1 ? "bg-verified-room text-verified-deep" : "bg-brand-soft text-brand-ink"}`}><Icon name={s.icon} size={19} /></span>
                {/* the road to the next stop, a coin running along it; the last stop has none */}
                {i < stops.length - 1 && <span aria-hidden className="j-road max-md:hidden" style={{ "--i": i } as React.CSSProperties}><i /></span>}
              </div>
              <div className="grid gap-1 min-w-0">
                <b className="text-[15px] font-semibold text-ink"><span className="text-ink-3 tabular-nums mr-1.5">{i + 1}</span>{s.title}</b>
                {/* the line is re-keyed by the rail so a changed one eases in */}
                <span key={`${rail}-${s.title}`} className="j-say text-[13.5px] leading-[1.45] text-ink-2">{s.line}</span>
              </div>
            </li>
          ))}
        </ol>
        <p className="text-[12.5px] text-ink-3 border-t border-line pt-4">A dispute is decided by an operator. Pantara is not a party to the work.</p>
      </div>
    </section>
  );
}
