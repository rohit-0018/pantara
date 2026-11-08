// The Market's left column (hamilton/uiexperiment, read like a social app's nav): the search, the six readings as one
// list of big rows (each filters the feed in place; the picked one is persimmon), the one bright button, then the filters. A reading's
// meaning is its tooltip and is read aloud. On a phone the readings slide sideways instead of stacking above the feed.
import Link from "next/link";
import { cx, type Hue } from "@/ui/proto";
import { LensIcon, type LensName } from "./LensIcon";

/** The Market's own hue (the prototype's PR blue), for the mark beside its name; the saved page wears it too. */
export const MARKET_HUE: Hue = { solid: "var(--color-d-pr)", room: "var(--color-d-pr-room)", deep: "var(--color-d-pr-deep)" };

export type Reading = { id: LensName; name: string; n: number | null; sub?: string; href?: string; tone: string; on?: boolean };

export function MarketNav({ readings, signedIn, search, cta, children }: { readings: Reading[]; signedIn: boolean; /** the wide search box, first in the column */ search?: React.ReactNode; /** "Describe what you need", when the viewer may post */ cta?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 min-w-0">
      {/* the page's one h1, for a screen reader: the column opens straight on the search */}
      <h1 className="sr-only">The Market</h1>
      {search}

      <ul className="relative flex lg:grid gap-1.5 lg:gap-1 overflow-x-auto lg:overflow-visible -mx-1 px-1 pb-1 lg:pb-0 [scrollbar-width:none]" aria-label="Quick readings of the market">
        {readings.map((r) => {
          const count = r.n === null ? (signedIn ? "needs a company" : "join to see") : r.n;
          const row = (
            <span title={r.sub} className={cx("mk-reading flex items-center gap-3 h-11 lg:h-12 pl-3.5 pr-4 rounded-full text-[14px] lg:text-[15px] font-semibold whitespace-nowrap transition-colors",
              r.on ? "bg-brand text-[#1b1420]" : "bg-sunk lg:bg-transparent text-ink hover:bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)]")}>
              <span style={{ color: r.on ? "#1b1420" : `color-mix(in srgb, ${r.tone} 55%, var(--color-ink))` }}><LensIcon name={r.id} size={20} /></span>
              <span className="flex-1">{r.name}</span>
              <span className={cx("font-mono text-[13px]", r.n === null && "font-sans text-[11.5px] font-semibold opacity-80", !r.on && "text-ink-3")}>{count}</span>
              {r.sub && <span className="sr-only">({r.sub})</span>}
            </span>
          );
          return <li key={r.id} className="shrink-0 lg:shrink">{r.href ? <Link href={r.href} scroll={false} aria-current={r.on ? "true" : undefined} className="block">{row}</Link> : row}</li>;
        })}
      </ul>

      {cta}
      {children}
    </div>
  );
}
