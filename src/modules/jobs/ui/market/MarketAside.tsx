// The Market's right column (hamilton/uiexperiment, read like a social app's side rail): the day's two figures,
// what is open by field (each colour named, each a door into its field), the jobs matched to this company, and what settled most
// recently. Every figure comes from marketDoor(); the feed itself is in the middle column.
import Link from "next/link";
import { Fig, compact } from "@/ui/proto";
import type { Rates } from "@/core/fx-pure";
import type { marketDoor, settledTape } from "@/modules/jobs/market-queries";
import { fieldMoneyIn } from "@/modules/jobs/field-money";
import type { Typical } from "@/modules/prices/queries";
import { fmt } from "@/core/money";
import { FieldBar } from "./FieldBar";
import { SettledTape } from "./SettledTape";
import { cardGround } from "../card-bg";

type Door = Awaited<ReturnType<typeof marketDoor>>;
type Matched = { id: string; code: string; title: string; price: bigint; currency: string; card_bg: number | null; hue: { solid: string; deep: string } };
const CARD = "rounded-[24px] bg-surface p-5 grid gap-3.5 min-w-0";
const HEAD = "font-display font-[800] text-[18px] tracking-[-0.03em]";

export function MarketAside({ door, currency, rates, activeField, fieldHref, matched, matchedAll, matchedHref, why, tape, typical }: {
  door: Door; /** the viewer's currency and the day's rates: the field spread's money in one currency */ currency: string; rates: Rates;
  activeField?: string; fieldHref: (id: string) => string;
  matched: Matched[]; matchedAll: number; matchedHref: string; why: Map<string, string[]>;
  tape: Awaited<ReturnType<typeof settledTape>>; typical: Map<string, Typical>;
}) {
  const [main, ...others] = door.committed;
  const money = main ? compact(main.total, main.currency, false, true) : null;
  const converted = door.committed.some((c) => c.currency !== currency);
  return (
    <div className="grid gap-4 min-w-0">
      <section className={CARD} aria-label="The market today">
        <div className="flex gap-8 flex-wrap items-start">
          <Fig size={32} value={door.open} label={door.withheld > 0 ? `you can read, of ${door.open + door.withheld} open` : "open right now"} sub={door.demo > 0 ? `${door.demo} demonstration ${door.demo === 1 ? "row" : "rows"} shown, not counted` : undefined} />
          {money ? <Fig size={32} prefix={money.symbol} value={money.figure} unit={money.unit} label="committed and unclaimed" money={{ minor: main!.total, currency: main!.currency }} sub={others.length ? `plus ${others.map((o) => { const c = compact(o.total, o.currency); return `${c.symbol}${c.figure}${c.unit}`; }).join(", ")}` : undefined} />
            : <Fig size={32} value="0" label="committed and unclaimed" />}
        </div>
      </section>

      {door.byField.length > 0 && (
        <section className={CARD} aria-label="What is open, by field">
          <h2 className={HEAD}>By field</h2>
          <FieldBar currency={door.committed.length ? currency : null} converted={converted}
            fields={door.byField.map((f) => ({ id: f.id, name: f.name, n: f.n, hue: f.hue.solid, on: f.id === activeField, href: fieldHref(f.id), money: fieldMoneyIn(f.money, currency, rates).total.toString() }))} />
        </section>
      )}

      {matched.length > 0 && (
        <section className={CARD} aria-label="Matched to you">
          <div className="flex items-baseline justify-between gap-3"><h2 className={HEAD}>Matched to you</h2><Link href={matchedHref} scroll={false} className="text-[13px] font-semibold underline">All {matchedAll}</Link></div>
          <ul className="grid gap-1">
            {matched.slice(0, 4).map((j) => (
              <li key={j.id}>
                <Link href={`/jobs/${j.code}`} className="flex items-center gap-3 rounded-[14px] p-1.5 -mx-1.5 hover:bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)]">
                  <span aria-hidden className="size-12 shrink-0 rounded-[12px]" style={cardGround(j.card_bg, j.hue)} />
                  <span className="grid min-w-0 gap-0.5">
                    <span className="text-[13.5px] font-semibold leading-[1.25] line-clamp-2">{j.title}</span>
                    <span className="text-[12px] text-ink-3 truncate">{fmt(j.price, j.currency)}{(why.get(j.id) ?? []).length > 0 && ` · ${why.get(j.id)!.join(" · ")}`}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tape.length > 0 && (
        <section className="grid gap-2.5 min-w-0" aria-label="Settled most recently">
          <h2 className={`${HEAD} px-1`}>Settled lately</h2>
          <SettledTape rows={tape} typical={typical} />
        </section>
      )}
    </div>
  );
}
