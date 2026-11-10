// The jobs behind a money figure as the prototype's tiles (legacy money/[view]/page.tsx): field mark and title, the amount, one line of
// why the money is where it is, the job's state and code. Figures per currency are drawn by `Figs`, the lead currency large.
import Link from "next/link";
import { FieldMark, Money, StateMark } from "@/ui/proto";
import { AutoList } from "@/ui/fx/AutoList";
import { Tilt } from "@/ui/fx/Tilt";
import "./money-depth.css";
import type { FieldHue } from "../../money-queries";

const NO_FIELD: FieldHue["hue"] = { solid: "var(--color-line)", room: "var(--color-sunk)", deep: "var(--color-ink-2)" };
export type TileRow = { key: string; code: string; title: string; jobState: string; amount: bigint; currency: string; why: string; jobId: string };

export function MoneyTile({ t, field }: { t: TileRow; field?: FieldHue }) {
  return (
    <Tilt max={5} className="h-full min-w-0"><Link href={`/jobs/${t.code}`} className="hoverable relative overflow-hidden rounded-[20px] bg-surface p-4 grid gap-2.5 content-start min-w-0 h-full">
      <span aria-hidden className="absolute inset-0 fx-sheen" />
      <span className="flex justify-between gap-3 items-center min-w-0">
        <span className="inline-flex gap-2.5 items-center min-w-0">
          {field ? <FieldMark id={field.id} hue={field.hue} size={26} /> : <span aria-hidden className="w-[26px] h-[26px] rounded-[7px] shrink-0" style={{ background: NO_FIELD.room }} />}
          <span className="text-[14px] font-semibold truncate">{t.title}</span>
        </span>
        <Money minor={t.amount} currency={t.currency} size={16} weight={800} />
      </span>
      <span className="text-[13px] text-ink-2 leading-[1.4]">{t.why}</span>
      <span className="flex justify-between gap-3 items-center">
        <StateMark state={t.jobState} size="sm" />
        <span className="font-mono text-[11.5px] text-ink-3">{t.code}</span>
      </span>
    </Link></Tilt>
  );
}

/** A raised figure card: a state-coloured edge on top, a soft glow, leaning toward the pointer. */
export function FigCard({ bar, children, className }: { bar: string; children: React.ReactNode; className?: string }) {
  return (
    <Tilt max={4} className="h-full min-w-0">
      <div className={`m-fig ${className ?? ""}`} style={{ "--bar": bar } as React.CSSProperties}>
        <span aria-hidden className="absolute inset-0 fx-sheen" />
        {children}
      </div>
    </Tilt>
  );
}

export function TileGrid({ tiles, fields, wide }: { tiles: TileRow[]; fields: Record<string, FieldHue>; wide?: boolean }) {
  return (
    <AutoList as="ul" className={`grid gap-2.5 grid-cols-1 sm:grid-cols-2 ${wide ? "xl:grid-cols-3" : "lg:grid-cols-3"}`}>
      {tiles.map((t) => <li key={t.key} className="grid min-w-0"><MoneyTile t={t} field={fields[t.jobId]} /></li>)}
    </AutoList>
  );
}

/** A figure in every currency it has, the first (the lead) large and the rest under it; never one currency added to another. */
export function Figs({ by, order, size = 24, tone, zero = "GBP", exact }: { by: Record<string, bigint>; order?: string[]; size?: number; tone?: string; zero?: string; exact?: boolean }) {
  const rank = (c: string) => { const i = order?.indexOf(c) ?? -1; return i < 0 ? 99 : i; };
  const e = Object.entries(by).filter(([, v]) => v !== 0n).sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));
  if (e.length === 0) return <Money minor={0n} currency={zero} size={size} weight={800} tone="var(--color-ink-3)" />;
  return (
    <span className="flex gap-x-2.5 gap-y-0.5 flex-wrap items-baseline min-w-0">
      {e.map(([c, v], i) => <Money key={c} minor={v} currency={c} size={i === 0 ? size : Math.max(13, Math.round(size * 0.55))} weight={800} tone={tone} exact={exact} />)}
    </span>
  );
}
