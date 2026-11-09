// When it moves (legacy money/page.tsx §AF3): not who owes whom but what is locked, what moved, what is only a promise, and what lands
// before the work. Then the promises itemised, and what the open market pays on signing. Only what the rows can say.
import Link from "next/link";
import { fmt } from "@/core/money";
import { H, Label, Money, StateMark } from "@/ui/proto";
import type { MoneyBoard } from "../../money-queries";
import { byCurrency, type MoneyStates } from "../../state-queries";
import { Figs, FigCard } from "./Tiles";
import "./money-depth.css";
import { TONE, plural } from "./tones";

const ITEMS = 4;
const sums = (by: Record<string, bigint>) => Object.entries(by).filter(([, v]) => v !== 0n).map(([c, v]) => fmt(v, c)).join(" and ");

export function WhenItMoves({ d, s }: { d: MoneyBoard; s: MoneyStates }) {
  const order = d.currencies;
  const c = s.carried; const outstanding = byCurrency(c, (x) => x.amount);
  const lead = c.length ? Object.entries(byCurrency(c, () => 1n)).sort(([, a], [, b]) => Number(b - a))[0]![0] : null;
  const largest = lead ? c.find((x) => x.currency === lead)! : null;
  const rest = c.slice(ITEMS);
  const finishedOutside = s.outside.filter((o) => !o.iAmPoster && o.state === "confirmed").length;
  const up = sums(s.upfront);
  const figures = [
    { k: "Held for you", by: d.direction.heldForYouNow, note: "Locked against work you hold, delivered or not.", tone: TONE.paidIn.deep, bar: TONE.paidIn.solid },
    { k: "Released to you", by: d.direction.received, note: "Moved to you: the whole price, Pantara's fee is the buyer's. Settled above nets this against what you paid.", tone: TONE.received.deep, bar: TONE.received.solid },
    { k: "Outstanding", by: outstanding, note: "Promised to you, with nothing paid in behind it.", tone: TONE.heldForYou.deep, bar: TONE.heldForYou.solid },
    { k: "Up front", by: s.upfront, note: "Paid on signing, across the jobs you hold.", tone: "var(--color-brand-ink)", bar: "var(--color-brand)" },
  ];
  return (
    <section aria-labelledby="when-h" className="grid gap-4">
      <H sub={up ? `${up} of what you are due is paid on signing, before the work.` : "None of what you are due is paid before the work."}><span id="when-h">When it moves</span></H>
      <ul className="grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 rise-stagger">
        {figures.map((f) => (
          <li key={f.k} className="min-w-0"><FigCard bar={f.bar} className="p-5 grid gap-1.5 content-start h-full">
            <Label>{f.k}</Label>
            <Figs by={f.by} order={order} size={30} tone={f.tone} />
            <span className="text-[12px] text-ink-3 leading-[1.4]">{f.note}</span>
          </FigCard></li>
        ))}
      </ul>
      {c.length > 0 && (
        <div className="m-sec p-5 grid gap-3" style={{ "--bar": TONE.heldForYou.solid } as React.CSSProperties}>
          <Label tone={TONE.heldForYou.deep}>What you are carrying unpaid</Label>
          <p className="text-[13.5px] text-ink-2 leading-[1.5]">
            <b className="text-ink">{plural(c.length, "job")}</b> where nothing is paid in behind the promise, coming to <b className="text-ink">{sums(outstanding)}</b>: the Outstanding figure above, itemised.
            {largest && c.length > 1 && <> The largest is <b className="text-ink">{fmt(largest.amount, largest.currency)}</b>.</>}
            {finishedOutside > 0 && <> {plural(finishedOutside, "more job")} you finished {finishedOutside === 1 ? "is" : "are"} paid outside Pantara; Pantara does not see those payments.</>}
          </p>
          <ul className="grid">
            {c.slice(0, ITEMS).map((x) => (
              <li key={x.code} className="m-row grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 items-center py-2.5 border-b border-line-2 last:border-0">
                <Link href={`/jobs/${x.code}`} className="font-semibold text-[14px] hover:underline truncate">{x.title}</Link>
                <Money minor={x.amount} currency={x.currency} size={16} weight={800} />
                <span className="flex gap-2 items-center flex-wrap text-[12px] text-ink-2">
                  <span className="font-mono text-[11.5px] text-ink-3">{x.code}</span><StateMark state={x.state} size="sm" />
                  {x.kind === "unfunded" ? "Not paid in yet; nothing held behind it" : "Paid outside Pantara; nothing held behind it"}
                </span>
              </li>
            ))}
          </ul>
          {rest.length > 0 && <Link href="/money/pending" className="justify-self-start text-[13px] text-ink-2 underline underline-offset-2">and {rest.length} more, {sums(byCurrency(rest, (x) => x.amount))} between them</Link>}
        </div>
      )}
      {s.market.n > 0 && (
        <div className="m-sec p-5 grid gap-1.5" style={{ "--bar": "var(--color-brand)" } as React.CSSProperties}>
          <Label>And what the market is offering</Label>
          <p className="text-[13.5px] leading-[1.5]">
            <b>{plural(s.market.n, "open job")}</b> {s.market.n === 1 ? "pays" : "pay"} something on signing: <b>{sums(s.market.by)}</b> across the open market. <Link href="/market" className="font-semibold underline underline-offset-2">See them</Link>.
          </p>
        </div>
      )}
    </section>
  );
}
