// The Capital tab (Pantara-Capital-Tab.pdf; client calls 2026-11-07, 21:29 and 25:26, and 2026-11-26, 8:17: "it's similar to the market but
// with capital bricks"): laid out as the Market's grid, its readings, search and order in the left column and the raises as the Market's own
// cards, restricted to capital bricks (field CP) and read only by a company that passed the investor check. Everybody else sees the same
// column and the steps in, with Verify for Capital first; the count of open raises is the only thing it says about them. Raising starts in
// the Studio, where a capital brick is posted by an accepted raiser.
import { SaveSearch } from "@/modules/jobs/ui/market/SaveSearch";
import Link from "next/link";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt } from "@/core/money";
import { readParams } from "@/core/params";
import { market } from "@/modules/jobs/queries";
import { openRaises, readsCapital, investorPro, capitalMonth, marketCount, raiseTallies, pipelineOf } from "@/modules/jobs/market-queries";
import { STAGE_WORDS } from "@/modules/jobs/acts/pipeline";
import { RaiseCard } from "@/modules/jobs/ui/market/RaiseCard";
import { ButtonLink } from "@/ui/prim";
import { RAISE_FEE, HOUSE_FREE_RAISES } from "@/modules/jobs/raise-fee";
import { RiskWarning } from "@/modules/jobs/ui/job/RaiseRatings";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { capitalMatches } from "@/modules/synergy/queries";
import { LinkCard } from "@/modules/synergy/ui/LinkCard";
import { EmptyState } from "@/ui/EmptyState";
import { pageOf, postContext } from "@/app/(public)/market/_feed";
import { CapitalNav, CapitalSearch, CapitalFacts, CapitalLocked, CapitalHead, CapitalMonthCard, SORTS, type CapitalReading, type CapitalSort } from "./capital-ui";

export const metadata = { title: "Capital markets" };

type SP = { cursor?: string; q?: string; sort?: string; hot?: string; soon?: string; quiet?: string };
const LENSES = ["hot", "soon", "quiet"] as const;

// as the Market's grid: the column stays in view while the cards scroll (market/page.tsx STICK.bar)
const STICK = "lg:sticky lg:top-[60px] lg:max-h-[calc(100dvh-76px)] lg:overflow-y-auto noscroll lg:-m-1 lg:p-1";

export default async function Capital({ searchParams }: { searchParams: Promise<SP> }) {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/capital");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Capital markets" />;
  const sp = await readParams(searchParams);
  const [reads, open] = await Promise.all([readsCapital(actor.personId, actor.companyId), openRaises()]);
  const canPost = allowed(actor, "job.post", null).ok;
  const facts = <CapitalFacts open={open} fee={fmt(RAISE_FEE.minor, RAISE_FEE.currency)} free={HOUSE_FREE_RAISES} />;

  // locked (2026-11-28): the page's own head and strip across its width, then the way in and the risk warning; a column of readings with
  // nothing to read had no work to do
  if (!reads) {
    return (
      <div className="grid gap-8 pt-2 min-w-0">
        <div className="arrive"><CapitalHead facts={<CapitalFacts open={open} fee={fmt(RAISE_FEE.minor, RAISE_FEE.currency)} free={HOUSE_FREE_RAISES} strip />} /></div>
        <div className="arrive grid gap-5 min-w-0" style={{ "--delay": "60ms" } as React.CSSProperties}><CapitalLocked /><RiskWarning /></div>
      </div>
    );
  }

  // matched raises (Checklist 93.6): what this company says it backs against who is raising; an accepted investor only, read in SQL
  const [pro, month, matched] = await Promise.all([investorPro(actor.companyId), capitalMonth(actor.companyId), capitalMatches(actor)]);
  const sort: CapitalSort = SORTS.some(([k]) => k === sp.sort) ? (sp.sort as CapitalSort) : "rated";
  const lens = LENSES.find((l) => sp[l] === "1") ?? null;
  const q = sp.q?.trim().slice(0, 120) || undefined;
  const filters = { capital: true, q, hot: lens === "hot", soon: lens === "soon", quiet: lens === "quiet" };
  const [page, all, hot, soon, quiet] = await Promise.all([
    market({ ...filters, sort, cursor: sp.cursor, limit: pageOf("grid"), preferCurrency: actor.settings.currency ?? "GBP" }, actor),
    marketCount({ capital: true, q }, actor), marketCount({ capital: true, q, hot: true }, actor), marketCount({ capital: true, q, soon: true }, actor), marketCount({ capital: true, q, quiet: true }, actor),
  ]);
  const ctx = await postContext(page.rows, actor);
  // what a raise's own card adds (2026-12-07): its three rating counts, and where it stands in this company's pipeline (Investor Pro)
  const [tallies, pipeline] = await Promise.all([raiseTallies(page.rows.map((r) => r.id)), pro ? pipelineOf(actor.companyId) : []]);
  const stageOf = new Map(pipeline.map((p) => [p.jobId, STAGE_WORDS[p.stage as keyof typeof STAGE_WORDS] ?? p.stage]));
  const href = (x: Partial<Record<keyof SP, string | undefined>>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ q, sort: sort === "rated" ? undefined : sort, [lens ?? "_"]: lens ? "1" : undefined, ...x })) if (v && k !== "_") u.set(k, v); const s = u.toString(); return s ? `/capital?${s}` : "/capital"; };
  const off = { hot: undefined, soon: undefined, quiet: undefined, cursor: undefined };
  const readings: CapitalReading[] = [
    { id: "open", name: "Open now", n: all, sub: "every open raise you may read", href: href(off), tone: "#34d399", on: !lens },
    { id: "hot", name: "Hot right now", n: hot, sub: "opened or saved by two or more companies in the last two days", href: href({ ...off, hot: "1" }), tone: "#fb923c", on: lens === "hot" },
    { id: "soon", name: "Closing soon", n: soon, sub: "closing within 7 days", href: href({ ...off, soon: "1" }), tone: "#fbbf24", on: lens === "soon" },
    { id: "quiet", name: "Nobody has looked", n: quiet, sub: "opened by nobody but the raiser", href: href({ ...off, quiet: "1" }), tone: "#60a5fa", on: lens === "quiet" },
  ];
  const on = readings.find((r) => r.on)!;
  const filtered = !!(q || lens);

  return (
    // 2026-12-07 (Kirill: "capital tab ... need to work on them"): each raise is its own card (RaiseCard), the same rows on every one so
    // raises compare at a glance; the month's figures moved into the column; one plain row over the cards: how many, the pipeline, the alert
    <div className="pt-2 min-w-0">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-7 gap-y-6 lg:grid-cols-[272px_minmax(0,1fr)] items-start">
        <aside className={`arrive relative z-20 min-w-0 ${STICK}`} aria-label="Readings and order">
          <CapitalNav readings={readings} sort={sort} sortHref={(s) => href({ sort: s === "rated" ? undefined : s, cursor: undefined })} search={<CapitalSearch q={q} />} raise={canPost}
            facts={<div className="grid gap-3 min-w-0">{facts}<CapitalMonthCard m={month} /></div>} />
        </aside>
        <section className="grid gap-5 min-w-0" aria-label="Open raises">
          <RiskWarning />
          <section id="matched" className="grid gap-3 scroll-mt-20" aria-labelledby="matched-h">
            <h2 id="matched-h" className="px-1 font-display font-[800] text-[18px] tracking-[-0.02em]">Matched to what you back{matched.length ? ` · ${matched.length}` : ""}</h2>
            {matched.length === 0
              ? <p className="px-1 text-[13.5px] text-ink-2">No raise matches what you back yet. Say which industries and stages you back, and your cheque size, in <Link className="underline" href="/settings">Settings</Link>; matches appear here, and only you see them.</p>
              : <div className="grid gap-3 md:grid-cols-2 items-start">{matched.map((l) => <LinkCard key={l.id} link={l} gate={allowed(actor, "company.act", null)} />)}</div>}
          </section>
          <div className="flex items-center justify-between gap-3 flex-wrap px-1">
            <h2 className="flex items-baseline gap-2 flex-wrap"><span className="font-display font-[800] text-[22px] leading-none tracking-[-0.03em] tabular-nums">{on.n}</span><span className="text-[13.5px] font-semibold text-ink-2">{on.name.toLowerCase()}{q ? ` matching "${q}"` : ""}</span></h2>
            <div className="flex items-center gap-2 flex-wrap">
              <ButtonLink href="/capital/pipeline" tone="line" size="sm">Your pipeline</ButtonLink>
              {/* raise alerts (Capital Tab: weekly digest on Investor, instant on Investor Pro): a saved search on the Capital field */}
              <SaveSearch sp={{ field: "CP", ...(q ? { q } : {}) }} gate={allowed(actor, "company.act", null)} label="Tell me about new raises" placeholder="Name it, e.g. Fintech seed rounds"
                note={pro ? "You are told at once when a new raise matches (Investor Pro)." : "You get a weekly digest of new raises that match (Investor; Investor Pro tells you at once)."} />
            </div>
          </div>
          {page.rows.length === 0
            ? <EmptyState title={filtered ? "Nothing matches" : "No open raises"} what={filtered ? "No open raise fits this reading or search." : "Nothing is open right now."}
              next={filtered ? { label: "See every open raise", href: "/capital", scroll: false } : canPost ? { label: "Raise money in the Studio", href: "/studio?new=1" } : undefined} />
            : (
              <div data-market-wall className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 items-stretch min-w-0">
                {page.rows.map((j) => <RaiseCard key={j.id} j={j} solids={ctx.solids} facts={ctx.facts} tally={tallies.get(j.id)} stage={stageOf.get(j.id) ?? null} tz={ctx.tz} now={ctx.now} canSave={!!ctx.saver && ctx.saver !== j.company_id} />)}
              </div>
            )}
          {page.nextCursor && <div className="text-center"><ButtonLink href={href({ cursor: page.nextCursor })} tone="line">Older raises</ButtonLink></div>}
        </section>
      </div>
    </div>
  );
}
