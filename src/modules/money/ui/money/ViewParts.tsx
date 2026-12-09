// The pieces around one view of Money (2026-12-08): the seven views as the house's segmented strip, the side column's cards (the four
// states at a glance, a figure by currency) and the empty card. Each in the overview's type: ringed cards, a small display heading with
// its count, a soft square before a name.
import Link from "next/link";
import { fmt } from "@/core/money";
import { Money } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import { Icon } from "@/ui/icons";
import { ActiveSlide } from "@/ui/fx/ActiveSlide";
import { MONEY_STATES, type MoneyState } from "../../queries";
import { STATE_META } from "./reasons";
import { plural, COUNT } from "./tones";
import "./money-depth.css";

/** The seven views, as Money's own tabs draw theirs: the open one a white pill on the sunk strip, sliding to the next pick. On a phone the
 *  strip wraps, so the open one is always in sight. */
export function ViewTabs({ at, views }: { at: string; views: { id: string; name: string; n: number }[] }) {
  return (
    <nav aria-label="Money views" className="flex gap-1 rounded-full bg-sunk p-1 w-fit max-w-full overflow-x-auto max-sm:flex-wrap max-sm:rounded-[22px]">
      {views.map((v) => {
        const on = v.id === at;
        return (
          <Link key={v.id} href={`/money/${v.id}`} scroll={false} aria-current={on ? "page" : undefined}
            className={`relative isolate shrink-0 inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-[13.5px] font-semibold whitespace-nowrap transition-[color,box-shadow] ${on ? "text-ink shadow-[0_6px_16px_-10px_rgba(29,19,32,0.45)]" : "text-ink-2 hover:text-ink"}`}>
            {on && <ActiveSlide id="money-view" color="var(--color-surface)" />}
            {v.name}{v.n ? <span className={`tabular-nums rounded-full px-1.5 text-[11px] ${on ? "bg-brand-soft text-brand-ink" : "bg-surface/70 text-ink-3"}`}>{v.n}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}

const lead = (by: Record<string, bigint>, order: string[]) => {
  const rank = (c: string) => { const i = order.indexOf(c); return i < 0 ? 99 : i; };
  return Object.entries(by).filter(([, v]) => v !== 0n).sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));
};

/** A figure in every currency it has, the lead one first and larger; none says nothing. */
function Amounts({ by, order }: { by: Record<string, bigint>; order: string[] }) {
  const e = lead(by, order);
  if (!e.length) return <span className="text-[13px] text-ink-3">None</span>;
  return (
    <span className="grid justify-items-end gap-0.5 min-w-0">
      <Money minor={e[0]![1]} currency={e[0]![0]} size={16} weight={800} />
      {e.length > 1 && <span className="text-[12px] text-ink-2 whitespace-nowrap">and {e.slice(1).map(([c, v]) => fmt(v, c)).join(", ")}</span>}
    </span>
  );
}

/** The four states, each a door to its view, the open one marked. */
export function StatesCard({ at, figs, order }: { at: string; figs: Record<MoneyState, { by: Record<string, bigint>; n: number }>; order: string[] }) {
  return (
    <section aria-labelledby="states-h" className="m-side-card">
      <h2 id="states-h" className="m-side-h">At a glance</h2>
      <ul className="grid -mx-2">
        {MONEY_STATES.map((k, i) => {
          const on = k === at;
          return (
            <li key={k} className="arrive" style={{ "--delay": `${120 + i * 40}ms` } as React.CSSProperties}>
              <Link href={`/money/${k}`} scroll={false} aria-current={on ? "page" : undefined}
                className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] px-2 py-2 min-w-0 transition-colors motion-reduce:transition-none ${on ? "bg-sunk" : "hover:bg-sunk"}`}>
                <span aria-hidden className={`grid place-items-center size-8 rounded-[10px] transition-colors ${on ? "bg-brand-soft text-brand-ink" : "bg-sunk text-ink-2"}`}><Icon name={STATE_META[k].icon} size={15} /></span>
                <span className="grid min-w-0"><span className="text-[14px] font-semibold text-ink truncate">{STATE_META[k].name}</span><span className="text-[12.5px] text-ink-2">{plural(figs[k].n, "job")}</span></span>
                <Amounts by={figs[k].by} order={order} />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** One view's figure split by currency: shown only when there is more than one, as currencies are never added together. */
export function ByCurrency({ by, n, order }: { by: Record<string, bigint>; /** jobs per currency */ n: Record<string, number>; order: string[] }) {
  const e = lead(by, order);
  if (e.length < 2) return null;
  return (
    <section aria-labelledby="cur-side-h" className="m-side-card">
      <h2 id="cur-side-h" className="m-side-h">By currency <span className={COUNT}>{e.length}</span></h2>
      <ul className="grid -mx-2">
        {e.map(([c, v]) => (
          <li key={c} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-2 py-2 min-w-0">
            <span aria-hidden className="grid place-items-center size-8 rounded-[10px] bg-sunk text-ink-2 text-[10.5px] font-bold">{c}</span>
            <span className="text-[12.5px] text-ink-2">{plural(n[c] ?? 0, "job")}</span>
            <Money minor={v} currency={c} size={16} weight={800} className="text-ink" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Nothing in a view: its title, and the way to more when there is one. */
export function EmptyCard({ title, next }: { title: string; next?: { label: string; href: string } }) {
  return (
    <div className="rounded-[18px] bg-surface px-5 py-4 flex items-center justify-between gap-3 flex-wrap shadow-[inset_0_0_0_1px_var(--color-line)]">
      <span className="text-[14px] text-ink-2">{title}</span>
      {next && <ButtonLink href={next.href} tone="line" size="sm">{next.label}</ButtonLink>}
    </div>
  );
}
