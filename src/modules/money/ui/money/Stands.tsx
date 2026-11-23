// Where it all stands (legacy money/page.tsx door): the net, settled plus owed minus owing, per currency; owed to you and held beside it;
// then the four states, each a door to the jobs behind its figure, and the three other views. Held money is in none of the net.
import Link from "next/link";
import { Label } from "@/ui/proto";
import type { MoneyBoard } from "../../money-queries";
import type { MoneyStates } from "../../state-queries";
import { MONEY_STATES } from "../../queries";
import { STATE_META } from "./reasons";
import { Figs } from "./Tiles";
import { MONEY_HUE, plural } from "./tones";

export const settledBy = (d: MoneyBoard) => Object.fromEntries(d.positions.map((p) => [p.currency, p.settled]));
export const stateBy = (d: MoneyBoard, s: MoneyStates, k: (typeof MONEY_STATES)[number]) => (k === "settled" ? settledBy(d) : s.states[k].by);
export const MORE_VIEWS = [{ id: "assets", name: "Paid in what" }, { id: "cascade", name: "The cascade" }, { id: "pending", name: "Still to come" }] as const;

export function Stands({ d, s }: { d: MoneyBoard; s: MoneyStates }) {
  const order = d.currencies;
  const net = Object.fromEntries(d.positions.map((p) => [p.currency, p.net]));
  return (
    <div className="grid gap-4">
      {/* flat tints with their colour's rule, no wash (Kirill's review 2026-11-22: no decorative gradients) */}
      <div className="rounded-[24px] text-ink p-4 md:p-6 grid gap-4 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] items-end" style={{ background: `color-mix(in srgb, ${MONEY_HUE.solid} 8%, var(--color-surface))`, boxShadow: `inset 4px 0 0 ${MONEY_HUE.solid}` }}>
        <div className="grid gap-1 min-w-0">
          <Label tone={MONEY_HUE.deep}>Where it all stands</Label>
          <span className="font-display"><Figs by={net} order={order} size={52} exact={false} /></span>
          <span className="text-[12.5px] text-ink-2">net · settled plus owed, minus owing</span>
        </div>
        <div className="grid gap-1 min-w-0"><Figs by={s.states.owed.by} order={order} size={22} tone={STATE_META.owed.tone.deep} /><span className="text-[12.5px] text-ink-2">owed to you</span></div>
        <div className="grid gap-1 min-w-0"><Figs by={s.states.held.by} order={order} size={22} tone={STATE_META.held.tone.deep} /><span className="text-[12.5px] text-ink-2">held, not in the net</span></div>
      </div>
      <ul aria-label="The four states of your money" className="grid gap-2 grid-cols-2 xl:grid-cols-4">
        {MONEY_STATES.map((k) => {
          const m = STATE_META[k]; const n = s.states[k].n;
          return (
            // the house card hover: the item's box never moves, the card inside lifts and rings in its state's colour (globals .mk-cardwrap)
            <li key={k} className="mk-cardwrap grid min-w-0">
              <Link href={`/money/${k}`} className="mk-card rounded-[18px] text-ink p-3 sm:p-4 grid gap-1 content-start min-w-0 border-t-4" style={{ background: `color-mix(in srgb, ${m.tone.solid} 8%, var(--color-surface))`, borderTopColor: m.tone.solid, "--row-hue": m.tone.solid } as React.CSSProperties}>
                <span className="text-[13.5px] font-bold" style={{ color: m.tone.deep }}>{m.name}{n ? <span className="font-medium text-ink-3"> · {plural(n, "job")}</span> : null}</span>
                <Figs by={stateBy(d, s, k)} order={order} size={26} tone={m.tone.deep} />
                <span className="text-[12px] text-ink-2 leading-[1.35]">{m.why}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {s.outside.length > 0 && <p className="text-[13px] text-ink-2"><Link href="/money/pending" className="font-semibold underline underline-offset-2">{plural(s.outside.length, "job")}</Link> {s.outside.length === 1 ? "is" : "are"} paid outside Pantara, as agreed. Pantara never sees that money, so none of the four states counts {s.outside.length === 1 ? "it" : "them"}.</p>}
      <nav aria-label="More views of your money" className="flex gap-2 flex-wrap">
        {MORE_VIEWS.map((v) => (
          <Link key={v.id} href={`/money/${v.id}`} className="inline-flex items-center min-h-9 px-4 rounded-[10px] text-[13px] font-semibold text-ink bg-surface hover:bg-sunk">{v.name}</Link>
        ))}
      </nav>
    </div>
  );
}
