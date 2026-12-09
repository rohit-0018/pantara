// Money's figures: a figure card with its state's edge, and a figure in every currency it has, the lead currency large. The jobs behind a
// figure are rows in a ringed card since 2026-12-08 (ViewBook.tsx), no longer tiles.
import { Money } from "@/ui/proto";
import "./money-depth.css";

/** A figure card: a state-coloured edge on top, flat (no tilt, no sheen). */
export function FigCard({ bar, children, className }: { bar: string; children: React.ReactNode; className?: string }) {
  return <div className={`m-fig h-full min-w-0 ${className ?? ""}`} style={{ "--bar": bar } as React.CSSProperties}>{children}</div>;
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
