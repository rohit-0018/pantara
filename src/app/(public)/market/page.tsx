// The Market, read like a social feed (hamilton/uiexperiment): three columns. Left, the name, the five readings and the filters;
// middle, every job as a post, one after another without end as it scrolls; right, the search, the day's figures, what is open by
// field, Matched to you and what settled. The feed shows jobs, not projects: a project's steps come as the jobs they are (what the
// Market does with projects is decided later). Public: a stranger reads the same page.
import { fieldTree, industryTree } from "@/core/industry-reads";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OG_IMAGES } from "@/core/og";
import { DEFAULT_FMT, fmtDate } from "@/core/when";
import { fxRates } from "@/core/fx";
import { typicalPrices, settledByWeek } from "@/modules/prices/queries";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt } from "@/core/money";
import { market, viewerPlan } from "@/modules/jobs/queries";
import { marketDoor, marketCount, marketFieldCounts, overdueHeld, matchReasons, recutTaken, settledTape } from "@/modules/jobs/market-queries";
import { readMarket, type MarketSP } from "@/modules/jobs/market-params";
import { fieldCatalogue } from "@/modules/public/queries";
import { mySocieties } from "@/modules/societies/queries";
import { ButtonLink } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { WhyNot } from "@/ui/WhyNot";
import { MarketNav, type Reading } from "@/modules/jobs/ui/market/MarketNav";
import { MARKET_INNER } from "@/ui/nav-places";
import { MarketAside } from "@/modules/jobs/ui/market/MarketAside";
import { SettledTrend } from "@/modules/jobs/ui/market/SettledTrend";
import { OverdueStrip } from "@/modules/jobs/ui/market/OverdueStrip";
import { MarketFilters } from "@/modules/jobs/ui/market/MarketFilters";
import { MarketSearch } from "@/modules/jobs/ui/market/MarketSearch";
import { ShapeTabs } from "@/modules/jobs/ui/market/ShapeTabs";
import { ViewTabs } from "@/modules/jobs/ui/market/ViewTabs";
import { SaveSearch } from "@/modules/jobs/ui/market/SaveSearch";
import { FeedMore } from "@/modules/jobs/ui/market/FeedMore";
import { hueOf } from "@/modules/jobs/ui/market/MarketCard";
import { briefOf, lensWords } from "@/modules/jobs/ui/market/words";
import { readParams } from "@/core/params";
import { pageOf, postContext, Posts } from "./_feed";

export const metadata = { title: "Market", description: "Open jobs on Pantara: filter by field, price and deadline, and take one when it fits your record.", openGraph: { images: OG_IMAGES, title: "Market · Pantara", description: "Open jobs on Pantara: filter by field, price and deadline, and take one when it fits your record.", siteName: "Pantara", type: "website" } }; // P5-7: a shared link previews; the image is app/opengraph-image.tsx

// the side columns stay in view while the feed scrolls, on any screen: a column taller than the screen scrolls inside itself, with no
// bar drawn (like X's), so its foot (the sort, the filters) is always reachable; at its end the wheel carries on into the page. The 4px
// inset keeps hover and focus rings unclipped. Signed in, they stick at 60px, just under the member's sticky top bar (56px): the columns'
// own place at rest (the bar, the page's 8px, less the 4px inset), so they clear the bar without dropping when the page first draws.
// Signed out the bar scrolls away, so they keep 16px. 16px is kept at the foot. Written out whole: Tailwind only builds classes it can read
const STICK = {
  bar: { left: "lg:sticky lg:top-[60px] lg:max-h-[calc(100dvh-76px)] lg:overflow-y-auto noscroll lg:-m-1 lg:p-1", right: "xl:sticky xl:top-[60px] xl:max-h-[calc(100dvh-76px)] xl:overflow-y-auto noscroll xl:-m-1 xl:p-1" },
  none: { left: "lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto noscroll lg:-m-1 lg:p-1", right: "xl:sticky xl:top-4 xl:max-h-[calc(100dvh-2rem)] xl:overflow-y-auto noscroll xl:-m-1 xl:p-1" },
} as const;

export default async function Market({ searchParams }: { searchParams: Promise<MarketSP & { funded?: string }> }) {
  const actor = await viewer();
  const stick = actor ? STICK.bar : STICK.none; // the Shell draws the sticky bar for any signed-in viewer
  const member = !!actor?.companyId;
  const more = !!(await viewerPlan(actor?.companyId))?.features.more_filters;
  const tz = actor?.settings ?? DEFAULT_FMT;
  const asked = await readParams(searchParams);
  const m = readMarket(asked, { more, member, timezone: tz.timezone, currency: actor?.settings.currency });
  if (m.several.length === 1 && m.several[0] === "CP") redirect("/capital"); // raises are listed only in the Capital tab, never on the market
  // Funded (Take-Rate §6): the whole job paid in and held, a reading beside the others; it never changes the order
  const fundedOn = asked.funded === "1";
  const { societyId, priceCur, sort } = m;
  const sp: MarketSP & { funded?: string } = { ...m.sp, funded: fundedOn ? "1" : undefined };
  const lensOn = m.lensOn ?? (fundedOn ? ("funded" as const) : null);
  const filters = { ...m.filters, funded: fundedOn };
  const filtered = m.filtered || fundedOn;
  const showMatched = member && !filtered && !sp.cursor;
  const { field: _f, fields: _fs, ...unfielded } = filters;
  const [fields, rooms, page, total, door, overdue, matched, fieldCounts, taken, matchedAll, industries, fieldBrackets] = await Promise.all([
    fieldCatalogue(),
    actor?.companyId ? mySocieties(actor.companyId) : [],
    market({ ...filters, sort, cursor: sp.cursor, limit: pageOf(sp.view), preferCurrency: actor?.settings.currency ?? "GBP" }, actor),
    marketCount(filters, actor),
    marketDoor(actor),
    actor?.companyId ? overdueHeld(actor.companyId) : [],
    // Matched to you: open jobs in a field this company has worked in, the soonest due first; not drawn when the feed already is that lens
    showMatched ? market({ fits: true, sort: "deadline", limit: 8 }, actor).then((p) => p.rows) : [],
    marketFieldCounts(unfielded, actor),
    lensOn === "recut" ? recutTaken(filters, actor) : [],
    showMatched ? marketCount({ fits: true }, actor) : 0, // its "All N" counts what the lens opens, demonstration rows and all (core/settled countsFor)
    industryTree(), fieldTree(), // the one list of each (client checklist, items 74.6 and 77)
  ]);
  const brackets = Object.fromEntries(fieldBrackets.filter((b) => b.id).map((b) => [b.id, b.name]));
  const [ctx, all, tape, why, rates, trend] = await Promise.all([postContext(page.rows, actor), typicalPrices(), lensOn ? [] : settledTape(actor), actor?.companyId ? matchReasons(matched, actor.companyId) : new Map<string, string[]>(), fxRates(),
    // what settled on Pantara each week of the last twelve (client call 2026-11-07): drawn on the unfiltered market only
    lensOn || filtered ? null : settledByWeek(12, actor?.settings.currency ?? "GBP", actor)]);
  const qs = (extra: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, ...extra })) if (v) u.set(k, v); const s = u.toString(); return s ? `/market?${s}` : "/market"; };
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const canPost = allowed(actor, "job.post", null).ok;
  const lensless = { fits: undefined, recut: undefined, funded: undefined, quiet: undefined, soon: undefined, hot: undefined, cursor: undefined };
  const readings: Reading[] = [
    { id: "fits", name: "Matched to you", n: door.fits, sub: door.fits === null ? undefined : "in fields you have worked in", href: member ? qs({ ...lensless, fits: "1" }) : actor ? undefined : "/join?to=/market", tone: "#a78bfa", on: lensOn === "fits" },
    { id: "open", name: "Open now", n: door.open, sub: "nobody has taken them", href: "/market", tone: "#34d399", on: !filtered && (sp.sort ?? "newest") === "newest" },
    { id: "hot", name: "Hot right now", n: door.hot, sub: "opened or saved by two or more companies in the last two days", href: qs({ ...lensless, hot: "1" }), tone: "#fb923c", on: lensOn === "hot" },
    { id: "recut", name: "Re-cut", n: door.recut, sub: "posted again after nobody took them", href: qs({ ...lensless, recut: "1" }), tone: "#f472b6", on: lensOn === "recut" },
    { id: "funded", name: "Funded", n: door.funded, sub: "the whole job paid in and held", href: qs({ ...lensless, funded: "1" }), tone: "#2dd4bf", on: lensOn === "funded" },
    { id: "quiet", name: "Nobody has looked", n: door.unlooked, sub: "opened by nobody but the poster", href: qs({ ...lensless, quiet: "1" }), tone: "#60a5fa", on: lensOn === "quiet" },
    { id: "soon", name: "Closing soon", n: door.closing, sub: "due within 7 days", href: qs({ ...lensless, soon: "1" }), tone: "#fbbf24", on: lensOn === "soon" },
  ];
  const lens = readings.find((r) => r.id === lensOn);
  const words = lensOn ? lensWords(lensOn, total, taken[0] ? fmt(taken[0].off, taken[0].currency) : null) : null;
  const shown = page.rows.length;
  const sub = [
    door.withheld > 0 ? `${door.withheld} more open ${door.withheld === 1 ? "sits" : "sit"} inside rooms you are not in or ${door.withheld === 1 ? "was" : "were"} offered to one company; not shown or counted here` : null,
    page.rows.some((j) => j.demo) ? "Demonstration rows are marked and not counted" : null,
  ].filter(Boolean).join(" · ");
  const saveable = member && !!(sp.q || sp.field || sp.min || sp.max || sp.cur || sp.due || sp.pay || (sp.state && sp.state !== "open"));
  const feedQuery = new URLSearchParams(Object.entries({ ...sp, cursor: undefined }).filter((e): e is [string, string] => !!e[1])).toString();

  // the grid (?view=grid) gives the cards the width: one side column carries the readings, the filters and the day's figures together
  const grid = sp.view === "grid";
  const glance = (
    <div className="grid gap-4 min-w-0">
      <MarketAside door={door} currency={actor?.settings.currency ?? "GBP"} rates={rates} activeField={sp.field}
        fieldHref={(id) => (sp.field === id ? qs({ field: undefined, cursor: undefined }) : qs({ field: id, cursor: undefined }))}
        matched={matched.map((j) => ({ id: j.id, code: j.code, title: j.title, price: j.price, currency: j.currency, card_bg: j.card_bg, hue: hueOf(j, ctx.solids) }))} matchedAll={matchedAll} matchedHref={qs({ ...lensless, fits: "1" })} why={why}
        tape={tape} typical={all} />
      {trend && <SettledTrend weeks={trend.weeks} currency={trend.currency} />}
    </div>
  );
  const shapeTabs = <ShapeTabs shape={sp.shape} href={(shape) => qs({ shape, cursor: undefined })} />;
  return (
    <div className="pt-2 min-w-0">
      <div className={`grid grid-cols-[minmax(0,1fr)] gap-x-7 gap-y-6 lg:grid-cols-[272px_minmax(0,1fr)] justify-center items-start ${grid ? "" : "xl:grid-cols-[272px_minmax(0,620px)_336px]"}`}>
        <aside className={`arrive relative z-20 min-w-0 ${stick.left}`} aria-label="Readings and filters" style={{ viewTransitionName: "market-side", viewTransitionClass: "market-part" } as React.CSSProperties}>
          {/* what lives inside the Market (ui/nav-places MARKET_INNER): Post a job first in its column, to whoever may post; Saved, Companies
              and Shortlist as buttons under the Studio's (user 2026-11-27); Saved and Shortlist need a company, Companies is open to anyone */}
          <MarketNav readings={readings} signedIn={!!actor} search={<MarketSearch q={sp.q} />}
            inside={MARKET_INNER.filter((x) => x.href !== "/jobs/new" && (member || x.href === "/directory"))} post={canPost ? "/jobs/new" : null}
            cta={(!member || canPost) && <div className="grid gap-2"><p className="px-1 text-[13px] font-semibold text-ink-2">Get deeper insights</p><ButtonLink href={actor ? "/studio" : "/join?to=/studio"} tone="brand" size="lg" className="w-full">The Studio</ButtonLink>{/* a line, not a second persimmon block beside the lens that is on (Kirill 2026-11-22: less AI colouring) */}</div>}>
            <MarketFilters stack searchClass="!hidden" dueSaid={sp.due && /^\d{4}-\d{2}-\d{2}$/.test(sp.due) ? fmtDate(new Date(`${sp.due}T12:00:00Z`), tz) : undefined} sp={lensOn === "soon" && !sp.sort ? { ...sp, sort: "deadline" } : sp} priceCur={priceCur ?? actor?.settings.currency ?? "GBP"} fields={fields} rooms={rooms} societyId={societyId} member={member} more={more} total={total} qs={qs} fieldCounts={fieldCounts} industries={industries} brackets={brackets}
              right={saveable ? <SaveSearch sp={sp} currency={priceCur} gate={canAct} /> : undefined} />
            {grid && <div className="pt-3">{glance}</div>}
          </MarketNav>
        </aside>

        <section className="grid gap-5 min-w-0" aria-label="Every job">
          <OverdueStrip jobs={overdue} />
          {!actor && door.withheld > 0 && <p className="arrive px-1 text-[13px] text-ink-2"><Link href="/join?to=/market" className="underline font-semibold text-ink">Join</Link> to read the members&apos; ones.</p>}
          {actor && !canAct.ok && <WhyNot why={canAct.why} className="px-2" />}
          {/* the day's figures live in the right column from xl; narrower, they open from here, so no width loses them (review of #36) */}
          {!grid && <details className="xl:hidden rounded-[18px] bg-surface px-4 py-3 min-w-0 [&[open]>summary]:mb-3">
            <summary className="cursor-pointer text-[13.5px] font-semibold text-ink-2">The market at a glance · {door.open} open</summary>
            {glance}
          </details>}
          {/* a reading says what it is and its one figure (the old LensHead's line), and the Market says what it does not show (review of #36) */}
          {lens && words && <div className="arrive grid gap-1 rounded-[18px] bg-surface px-4 py-3 min-w-0" role="note" aria-label={lens.name}>
            <p className="flex items-baseline gap-2 flex-wrap"><span className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] text-ink">{words.figure}</span><span className="text-[13.5px] font-semibold text-ink-2">{words.label}</span></p>
            <p className="text-[13px] text-ink-2 leading-[1.5]">{words.fact}</p>
          </div>}
          {sub && <p className="px-1 text-[12.5px] text-ink-3 leading-[1.5]">{sub}.</p>}
          <div className="flex items-center justify-between gap-3 flex-wrap" style={{ viewTransitionName: "market-tabs", viewTransitionClass: "market-part" } as React.CSSProperties}>{shapeTabs}<span className="inline-flex items-center gap-2"><ViewTabs view={sp.view} feedHref={qs({ view: undefined, cursor: undefined })} gridHref={qs({ view: "grid", cursor: undefined })} /></span></div>
          {shown === 0 ? (
            <EmptyState title={sp.saved === "1" ? "Nothing saved yet" : lens ? `Nothing ${lens.name.toLowerCase()} right now` : filtered ? "Nothing matches" : "No open jobs"}
              what={sp.saved === "1" ? "Press the bookmark on any job to keep it here. Saved jobs that are no longer open show under State." : lens ? "Nothing open fits this reading right now. It fills as jobs are posted and move." : filtered ? "Nothing open fits every filter you set. Take one off, or clear them all." : "Jobs appear here the moment somebody posts one."}
              next={filtered ? { label: lens ? "See every open job" : "Clear the filters", href: "/market", scroll: false } : actor?.companyId ? { label: "Post the first", href: "/jobs/new" } : actor ? undefined : { label: "Join to post the first", href: "/join?to=/market" }} />
          ) : (
            <>
              {/* keyed by the filters: a new filter starts the feed afresh instead of appending to the old list */}
              <div data-market-wall className={grid ? "grid gap-4 md:grid-cols-2 xl:grid-cols-3 items-stretch min-w-0" : "feed grid gap-7 min-w-0"}>
                <Posts rows={page.rows} ctx={ctx} view={sp.view} />
                <FeedMore key={feedQuery} query={feedQuery} cursor={page.nextCursor} shown={shown} olderHref={page.nextCursor ? qs({ cursor: page.nextCursor }) : null} />
              </div>
            </>
          )}
        </section>

        {!grid && <aside className={`hidden xl:block min-w-0 ${stick.right}`} aria-label="The market at a glance" style={{ viewTransitionName: "market-glance", viewTransitionClass: "market-part" } as React.CSSProperties}>{glance}</aside>}
      </div>
    </div>
  );
}
