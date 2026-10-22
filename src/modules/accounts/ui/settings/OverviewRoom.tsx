// Settings · Overview (revamp 2026-10-22): one tile a tab, in that tab's colour, the whole tile a door to it, with the two or three values
// that matter and a persimmon mark where something waits. Every choice in words is still one click away, in the list under the tiles
// (client call 2026-10-19, item 18). Plain anchors: a hash change is what moves the tab.
import { Icon } from "@/ui/icons";
import { H } from "@/ui/proto";

export type OverviewTile = { tab: string; title: string; hue: string; facts: { what: string; value: React.ReactNode }[]; note?: string; flag?: boolean; big?: React.ReactNode; faces?: { initials: string; key: string }[] };

/** A field palette per tab, so a tile reads the same colour wherever the tab is drawn. */
export const TILE_HUE: Record<string, string> = {
  account: "pr", security: "held", verification: "verified", display: "open", notifications: "fe", privacy: "in", company: "tk", people: "le", record: "cp",
};
export const hueVars = (h: string) => ["held", "verified", "open"].includes(h)
  ? { bg: `var(--color-${h}-room)`, ink: `var(--color-${h}-deep)`, solid: `var(--color-${h})` }
  : { bg: `var(--color-d-${h}-room)`, ink: `var(--color-d-${h}-deep)`, solid: `var(--color-d-${h})` };

export function OverviewRoom({ tiles, children }: { tiles: OverviewTile[]; children?: React.ReactNode }) {
  return (
    <section id="overview" aria-labelledby="overview-h" className="grid gap-5 scroll-mt-20">
      <H sub="Your account at a glance. Open any card to change what it says."><span id="overview-h">Overview</span></H>
      <ul className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(250px,1fr))]">
        {tiles.map((t) => {
          const c = hueVars(t.hue);
          return (
            <li key={t.tab} className="grid">
              <a href={`#${t.tab}`} className="hoverable relative overflow-hidden grid content-between gap-3.5 min-h-[188px] rounded-[24px] p-5" style={{ background: c.bg, color: c.ink }}>
                <span className="flex justify-between items-start gap-2"><span className="text-[16px] font-bold tracking-[-0.015em] leading-tight">{t.title}</span><Icon name="arrow" className="shrink-0" /></span>
                {t.big}
                {t.faces && <span aria-hidden className="flex gap-1.5">{t.faces.slice(0, 5).map((f, i) => <span key={f.key} className="grid place-items-center size-[34px] rounded-[10px] font-display font-[800] text-[13px]" style={i === 0 ? { background: "var(--color-brand)", color: "var(--color-brand-deep)" } : { background: "var(--color-surface)", color: c.ink }}>{f.initials}</span>)}</span>}
                {t.facts.length > 0 && <dl className="grid gap-1.5 text-[13.5px] leading-snug">
                  {t.facts.map((f) => <div key={f.what} className="flex justify-between gap-3"><dt className="min-w-0">{f.what}</dt><dd className="font-semibold text-right min-w-0 [overflow-wrap:anywhere]">{f.value}</dd></div>)}
                </dl>}
                {t.note ? <span className="justify-self-start inline-flex items-center h-[26px] px-2.5 rounded-full text-[12px] font-bold" style={t.flag ? { background: "var(--color-brand)", color: "var(--color-brand-deep)" } : { background: "var(--color-surface)", color: c.ink }}>{t.note}</span> : <span />}
                <span aria-hidden className="absolute -right-[26px] -bottom-[26px] size-[92px] rounded-[28px] opacity-10" style={{ background: c.solid }} />
              </a>
            </li>
          );
        })}
      </ul>
      {children}
    </section>
  );
}
