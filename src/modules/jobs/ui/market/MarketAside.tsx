// The Market's right column (hamilton/uiexperiment, read like a social app's side rail): the day's two figures as tiles (total open, total valued),
// what is open by field (each colour named, each a door into its field), the jobs matched to this company, and what settled most
// recently. Every figure comes from marketDoor(); the feed itself is in the middle column.
import Link from "next/link";
import { Fig, compact, inkOn } from "@/ui/proto";
import type { Rates } from "@/core/fx-pure";
import type { marketDoor, settledTape } from "@/modules/jobs/market-queries";
import { fieldMoneyIn } from "@/modules/jobs/field-money";
import type { Typical } from "@/modules/prices/queries";
import { fmt } from "@/core/money";
import { FieldBar } from "./FieldBar";
import { vsTypical } from "./SettledTape";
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
      {/* the day's two figures as two tiles: how many jobs are open, and what they are worth together */}
      <section className={CARD} aria-label="The market today">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-[18px] bg-sunk p-4 grid gap-1 content-start" title={door.withheld > 0 ? `You can read ${door.open} of ${door.open + door.withheld} open` : undefined}>
            <span className="text-[12px] font-semibold text-ink-3">Total open</span>
            <Fig size={30} value={door.open} label={door.withheld > 0 ? `of ${door.open + door.withheld}` : undefined} />
          </div>
          <div className="rounded-[18px] bg-sunk p-4 grid gap-1 content-start">
            <span className="text-[12px] font-semibold text-ink-3">Total valued</span>
            {money ? <Fig size={30} prefix={money.symbol} value={money.figure} unit={money.unit} label={others.length ? `plus ${others.map((o) => { const c = compact(o.total, o.currency); return `${c.symbol}${c.figure}${c.unit}`; }).join(", ")}` : undefined} money={{ minor: main!.total, currency: main!.currency }} />
              : <Fig size={30} value="0" />}
          </div>
        </div>
      </section>

      {door.byField.length > 0 && (
        <section className={CARD} aria-label="What is open, by field">
          <FieldBar side currency={door.committed.length ? currency : null} converted={converted}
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

      {/* the three that settled most recently, as small cards: the picture (or the field's colours) the job wore, its field, its title,
          what it settled at and how that sat against the typical price */}
      {tape.length > 0 && (
        <section className={CARD} aria-label="Settled most recently">
          <div className="flex items-center gap-2"><span aria-hidden className="w-2 h-2 rounded-full bg-verified" /><h2 className={HEAD}>Settled lately</h2></div>
          <ul className="grid gap-2.5">
            {tape.slice(0, 3).map((r) => {
              const d = vsTypical(r, typical); const c = compact(r.price, r.currency, false, true);
              return (
                <li key={r.code}>
                  <Link href={`/jobs/${r.code}`} className="mk-cardwrap block rounded-[18px] overflow-hidden">
                    <span className="mk-card relative grid content-between h-[104px] rounded-[18px] overflow-hidden p-3 text-white" style={{ ...cardGround(r.card_bg, { solid: r.hue_solid, deep: r.hue_deep }), "--row-hue": r.hue_solid } as React.CSSProperties}>
                      <span aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(5,3,12,.3) 0%, rgba(5,3,12,0) 34%)" }} />
                      <span aria-hidden className="face-foot face-foot-mini absolute inset-x-0 bottom-0" />
                      <span className="relative flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-[9px] h-6 pl-1 pr-2 text-[11px] font-semibold backdrop-blur-md" style={{ background: `color-mix(in srgb, ${r.hue_solid} 50%, #0a0614)`, boxShadow: `inset 0 0 0 1px ${r.hue_solid}` }}>
                          <span className="font-mono text-[9.5px] font-bold px-[5px] py-[2px] rounded-[5px] leading-none" style={{ background: r.hue_solid, color: inkOn(r.hue_solid) }}>{r.field_id}</span>
                          <span className="truncate max-w-[14ch]">{r.field_name}</span>
                        </span>
                        {r.demo && <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] rounded-full px-1.5 leading-[16px]" style={{ background: "rgba(10,6,20,.45)" }}>demo</span>}
                      </span>
                      <span className="face-plate face-plate-mini relative grid gap-0.5" style={{ color: "var(--face-ink)" }}>
                        <span className="font-display font-[800] text-[14.5px] leading-[1.15] tracking-[-0.02em] line-clamp-1">{r.title}</span>
                        <span className="flex items-baseline gap-2">
                          <span className="font-display font-[800] text-[16px] leading-none">{c.symbol}{c.figure}{c.unit}</span>
                          {d !== null && <span className="font-mono text-[10.5px] font-semibold" style={{ color: d >= 0 ? "var(--face-up)" : "color-mix(in srgb, var(--face-ink) 70%, transparent)" }}>{d >= 0 ? "▲" : "▼"}{Math.abs(d)}%<span className="sr-only"> against the typical price</span></span>}
                        </span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
