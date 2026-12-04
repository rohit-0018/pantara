// Settings · Overview (revamp 2026-10-22): one tile a tab, in that tab's colour, the whole tile a door to it, with the two or three values
// that matter and a persimmon mark where something waits. Every choice in words is still one click away, in the list under the tiles
// (client call 2026-10-19, item 18). Plain anchors: a hash change is what moves the tab.
import { Icon } from "@/ui/icons";

export type OverviewTile = { tab: string; title: string; hue: string; facts: { what: string; value: React.ReactNode }[]; note?: string; flag?: boolean; big?: React.ReactNode; faces?: { initials: string; key: string }[] };

/** A field palette per tab, so a tile reads the same colour wherever the tab is drawn. */
// the landing's colours and the plans' (the user, 2026-12-03: "same colors in landing page use it here"): the persimmon, the confirm
// green, Operator's gold, House's lavender and the quiet ink, taken in turn so no two tiles side by side share one
export const TILE_HUE: Record<string, string> = {
  account: "house", security: "brand", verification: "verified", display: "op", notifications: "house", privacy: "ink", company: "brand", people: "verified", record: "op",
};
const PLAN_HUES: Record<string, { bg: string; ink: string; solid: string }> = {
  brand: { bg: "var(--color-brand-soft)", ink: "var(--color-brand-ink)", solid: "var(--color-brand)" },
  op: { bg: "var(--op-room)", ink: "var(--op-ink)", solid: "var(--op-accent)" },
  house: { bg: "var(--house-room)", ink: "var(--house-ink)", solid: "var(--house-accent)" },
  ink: { bg: "var(--color-sunk)", ink: "var(--color-ink)", solid: "var(--color-ink)" },
};
export const hueVars = (h: string) => PLAN_HUES[h] ?? (["held", "verified", "open"].includes(h)
  ? { bg: `var(--color-${h}-room)`, ink: `var(--color-${h}-deep)`, solid: `var(--color-${h})` }
  : { bg: `var(--color-d-${h}-room)`, ink: `var(--color-d-${h}-deep)`, solid: `var(--color-d-${h})` });

export function OverviewRoom({ tiles, children }: { tiles: OverviewTile[]; children?: React.ReactNode }) {
  return (
    <section id="overview" aria-labelledby="overview-h" className="grid gap-5 scroll-mt-20">
      <h2 id="overview-h" className="text-[22px] md:text-[26px] font-[750] leading-[1.1] tracking-[-0.025em]">Overview</h2>
      <ul className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(250px,1fr))]">
        {tiles.map((t) => {
          const c = hueVars(t.hue);
          return (
            <li key={t.tab} className="grid">
              <a href={`#${t.tab}`} className="relative grid content-between gap-3.5 min-h-[188px] rounded-[24px] p-5 transition-shadow hover:shadow-[inset_0_0_0_1.5px_currentColor] focus-visible:outline-2 focus-visible:outline-ink" style={{ background: c.bg, color: c.ink }}>
                <span className="flex justify-between items-start gap-2"><span className="text-[16px] font-bold tracking-[-0.015em] leading-tight">{t.title}</span><Icon name="arrow" className="shrink-0" /></span>
                {t.big}
                {t.faces && <span aria-hidden className="flex gap-1.5">{t.faces.slice(0, 5).map((f, i) => <span key={f.key} className="grid place-items-center size-[34px] rounded-[10px] font-[800] text-[13px]" style={i === 0 ? { background: "var(--color-brand)", color: "var(--color-brand-deep)" } : { background: "var(--color-surface)", color: c.ink }}>{f.initials}</span>)}</span>}
                {t.facts.length > 0 && <dl className="grid gap-1.5 text-[13.5px] leading-snug">
                  {t.facts.map((f) => <div key={f.what} className="flex justify-between gap-3"><dt className="min-w-0">{f.what}</dt><dd className="font-semibold text-right min-w-0 [overflow-wrap:anywhere]">{f.value}</dd></div>)}
                </dl>}
                {t.note ? <span className="justify-self-start inline-flex items-center h-[26px] px-2.5 rounded-full text-[12px] font-bold" style={t.flag ? { background: "var(--color-brand)", color: "var(--color-brand-deep)" } : { background: "var(--color-surface)", color: c.ink }}>{t.note}</span> : <span />}
              </a>
            </li>
          );
        })}
      </ul>
      {children}
    </section>
  );
}
