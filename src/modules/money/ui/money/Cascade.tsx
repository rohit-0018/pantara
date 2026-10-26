// The cascade: how one settled hold split, part by part, from its release record (legacy/src/app/money/page.tsx §The cascade).
import Link from "next/link";
import { H, StackBar, Money, Empty } from "@/ui/proto";
import type { MoneyBoard } from "../../money-queries";
import { MONEY_HUE } from "./tones";
import { Faced } from "@/ui/FaceName";

const HUES = [MONEY_HUE.solid, "var(--color-ink-3)", "var(--color-open)"];

export function Cascade({ c }: { c: MoneyBoard["cascade"] }) {
  if (!c) return <Empty title="Nothing of yours has settled yet">When a job you hold or posted is confirmed by both sides and its hold releases, this is where you see what happened to every part of the price: who took what, and why.</Empty>;
  return (
    <section className="grid gap-4">
      <H sub={<><Link href={`/jobs/${c.code}`} className="underline font-mono whitespace-nowrap">{c.code}</Link> · {c.title} · <Money minor={c.amount} currency={c.currency} size={13.5} />{c.pending ? " · release pending" : ""}</>}>How your last payment split</H>
      <div className="rounded-[20px] bg-surface p-5 md:p-6 grid gap-5">
        <StackBar height={26} legend={false} total={Number(c.amount) / 100} parts={c.parts.map((p, i) => ({ label: p.label, value: Number(p.value) / 100, hue: HUES[i % HUES.length]! }))} />
        <div className="grid gap-3">
          {c.parts.map((p, i) => (
            <div key={p.key} className="grid gap-3 items-start" style={{ gridTemplateColumns: "10px minmax(0,1fr) auto" }}>
              <span aria-hidden className="w-[3px] h-[14px] rounded-[2px] mt-1" style={{ background: HUES[i % HUES.length] }} />
              <span className="grid gap-0.5 min-w-0">
                <span className="text-[13.5px]"><b>{p.label}</b>{p.who && <span className="text-ink-2"> · <Faced face={"face" in p ? p.face : null}>{p.who}</Faced></span>}</span>
                <span className="text-[12.5px] text-ink-3 leading-[1.4]">{p.why}</span>
              </span>
              <span className="grid justify-items-end">
                <Money minor={p.value} currency={c.currency} size={15} weight={800} />
                <span className="font-mono text-[11.5px] text-ink-3">{c.amount > 0n ? ((Number(p.value) / Number(c.amount)) * 100).toFixed(1) : "0"}%</span>
              </span>
            </div>
          ))}
        </div>
        <span className="text-[12.5px] text-ink-3">The most recent hold of yours that released. The shares are read from its release record, not worked out here.</span>
      </div>
    </section>
  );
}
