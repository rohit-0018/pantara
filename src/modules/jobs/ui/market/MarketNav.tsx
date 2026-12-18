// The Market's left column (hamilton/uiexperiment, read like a social app's nav): the search, the six readings as one
// list of big rows (each filters the feed in place; the picked one is persimmon), the one bright button, then the filters. A reading's
// meaning is its tooltip and is read aloud. On a phone the readings are two to a row, all in view (sliding sideways cut the second and hid five); a tablet's slide. What lives inside the
// Market (Kirill's call 2026-11-26: Saved, Companies and Shortlist go inside it, and "Post a job needs to be its own separate thing within
// Market"): Post a job first in the column, its own button; the three as proper buttons under the way into the Studio (user 2026-11-27:
// "put it below the studio as a proper button"), each with its icon.
import Link from "next/link";
import { cx, type Hue } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { LensIcon, type LensName } from "./LensIcon";

/** The Market's own hue (the prototype's PR blue), for the mark beside its name; the saved page wears it too. */
export const MARKET_HUE: Hue = { solid: "var(--color-d-pr)", room: "var(--color-d-pr-room)", deep: "var(--color-d-pr-deep)" };

export type Reading = { id: LensName; name: string; n: number | null; sub?: string; href?: string; tone: string; on?: boolean };
/** A page inside the Market, reached from its column. */
export type MarketInside = { label: string; href: string };

/** Each inside page's icon: the bookmark a job is saved with (JobPost), a building for the companies, a ticked list for the shortlist. */
const INSIDE_ICON: Record<string, React.ReactNode> = {
  "/market/saved": <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z" /></svg>,
  "/directory": <Icon name="building" size={20} />,
  "/directory/shortlist": <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M11 6h9M11 12h9M11 18h9M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5" /></svg>,
};

export function MarketNav({ readings, signedIn, search, cta, inside = [], post = null, children }: { readings: Reading[]; signedIn: boolean; /** the wide search box, first in the column */ search?: React.ReactNode; /** the way into the Studio, when the viewer may post */ cta?: React.ReactNode;
  /** the pages inside the Market the viewer may open (Saved, Companies, Shortlist) */ inside?: MarketInside[]; /** where Post a job goes, when the viewer may post */ post?: string | null; children?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 min-w-0">
      {/* the page's one h1, for a screen reader: the column opens straight on the search */}
      <h1 className="sr-only">The Market</h1>
      {/* its own thing, in the ink: the persimmon stays the reading that is on (Kirill 2026-11-22: less AI colouring) */}
      {post && <Link href={post} className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full bg-ink text-paper text-[14px] font-bold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Post a job</Link>}
      {search}

      <ul className="relative grid max-sm:grid-cols-2 sm:flex lg:grid gap-1.5 lg:gap-1 sm:overflow-x-auto lg:overflow-visible sm:-mx-1 sm:px-1 sm:pb-1 lg:pb-0 [scrollbar-width:none]" aria-label="Quick readings of the market">
        {readings.map((r) => {
          const count = r.n === null ? (signedIn ? "needs a company" : "join to see") : r.n;
          const row = (
            <span title={r.sub} className={cx("mk-reading flex items-center gap-2 sm:gap-3 h-11 lg:h-12 pl-3 pr-3.5 sm:pl-3.5 sm:pr-4 rounded-full text-[13.5px] leading-[1.15] sm:text-[14px] lg:text-[15px] font-semibold sm:whitespace-nowrap transition-colors",
              r.on ? "bg-brand text-[#1b1420]" : "bg-sunk lg:bg-transparent text-ink hover:bg-[color:var(--tint-brand)]")}>
              <span style={{ color: r.on ? "#1b1420" : r.tone }}><LensIcon name={r.id} size={20} /></span>
              <span className="flex-1 min-w-0">{r.name}</span>
              <span className={cx("tabular-nums text-[13px]", r.n === null && "text-[11.5px] font-semibold opacity-80", !r.on && "text-ink-3")}>{count}</span>
              {r.sub && <span className="sr-only">({r.sub})</span>}
            </span>
          );
          return <li key={r.id} className="min-w-0 sm:shrink-0 lg:shrink max-sm:first:col-span-2">{r.href ? <Link href={r.href} scroll={false} aria-current={r.on ? "true" : undefined} className="block">{row}</Link> : row}</li>;
        })}
      </ul>

      {cta}
      {inside.length > 0 && (
        <nav aria-label="Inside the Market" className="grid gap-2">
          <p className="px-1 text-[13px] font-semibold text-ink-2">Inside the Market</p>
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${inside.length}, minmax(0, 1fr))` }}>
            {inside.map((x) => (
              <Link key={x.href} href={x.href} className="btn-depth group grid justify-items-center content-center gap-1.5 h-[72px] px-1 rounded-[16px] bg-surface outline outline-1 -outline-offset-1 outline-line text-[12.5px] font-semibold text-ink transition-colors hover:bg-[color:var(--tint-brand)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
                <span aria-hidden className="grid text-ink-2 transition-colors group-hover:text-ink">{INSIDE_ICON[x.href] ?? <Icon name="arrow" size={20} />}</span>
                <span className="max-w-full truncate">{x.label}</span>
              </Link>
            ))}
          </div>
        </nav>
      )}
      {children}
    </div>
  );
}
