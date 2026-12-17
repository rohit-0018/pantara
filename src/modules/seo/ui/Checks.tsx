"use client";
// The checks as a grid of compact cards (Kirill's review: "results should appear as compact cards showing completion time, target
// website and score"). A check in flight is the wide live card; a finished one opens its report in place, straight under its row (the
// grid packs densely, so the cards after it close the row and the report takes the next one); a failed one says why in plain words.
// The newest finished report is open on arrival, and a check that lands while the page is open opens its own.
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import type { SeoBoard } from "../seo-queries";
import { inFlight, couldntRead, type CardView, type ReportData } from "../report";
import { Button } from "@/ui/prim";
import { EmptyState } from "@/ui/EmptyState";
import { Ring, StateChip, MarketChip } from "./bits";
import { LiveScan } from "./LiveScan";
import { Report } from "./Report";
import { prefillCheck } from "./prefill";
import { SEO_HUE } from "./hue";
import { TiltCard } from "@/ui/TiltCard";

type Gate = { ok: true } | { ok: false; why: string };

export function Checks({ cards, reports, hues, gate, canCheck, included, sample = false }: {
  cards: CardView[]; reports: Record<string, ReportData>; hues: SeoBoard["hues"];
  /** for posting fixes (company.act, said once on the page) */ gate: Gate;
  /** the plan has SEO & GEO and the viewer may act: "Check again" fills the guided check */ canCheck: boolean; included: boolean;
  /** the cards are the sample check a plan without SEO & GEO sees (seo/sample.ts), said so in the heading */ sample?: boolean;
}) {
  const latest = cards.find((c) => c.state === "done" && reports[c.id])?.id ?? null;
  const [open, setOpen] = useState<string | null>(latest);
  const [seen, setSeen] = useState(latest);
  if (latest !== seen) { setSeen(latest); setOpen(latest); } // a check that just landed opens its report (state from props, React's own pattern)
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  // a check that lands while it is watched finishes in front of its reader: its live card stays a moment longer and runs its steps and bar
  // to the end (user 2026-11-24: "it never progresses a-b-c-d, it goes from 0 to 100"), then the finished card and its report take over
  const liveIds = cards.filter((c) => inFlight(c.state)).map((c) => c.id).join(",");
  const [prevLive, setPrevLive] = useState(liveIds);
  const [finishing, setFinishing] = useState<string[]>([]);
  if (liveIds !== prevLive) {
    const now = liveIds.split(",");
    const landed = prevLive.split(",").filter((id) => id && !now.includes(id) && cards.some((c) => c.id === id && c.state === "done"));
    setPrevLive(liveIds);
    if (landed.length) setFinishing((f) => [...f, ...landed]);
  }
  useEffect(() => { if (!finishing.length) return; const t = setTimeout(() => setFinishing([]), 1700); return () => clearTimeout(t); }, [finishing]);

  if (!cards.length) return (
    <section aria-label="Checks" className="arrive" style={{ "--delay": "90ms" } as CSSProperties}>
      <EmptyState wide title="No checks yet" what={included
        ? "Answer the four steps above and the check reads what search engines and AI assistants see, market by market. Fixes come back as bricks you can add to a project."
        : "A check reads what search engines and AI assistants see, market by market, and turns each fix into a brick. It comes with House."} />
    </section>
  );

  const live = cards.filter((c) => inFlight(c.state) || finishing.includes(c.id));
  const rest = cards.filter((c) => !live.includes(c));
  const close = (id: string) => { setOpen(null); buttons.current.get(id)?.focus(); };

  return (
    <section id="checks" aria-labelledby="checks-h" className="arrive grid gap-4 scroll-mt-24" style={{ "--delay": "90ms" } as CSSProperties}>
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        {sample
          ? <h2 id="checks-h" className="font-display font-[800] text-[24px] tracking-[-0.03em] flex items-center gap-2.5">A sample check <span className="inline-flex items-center h-5 rounded-full border border-dashed border-ink-3 px-2 font-sans text-[10.5px] font-semibold tracking-[0.02em] text-ink-2">Sample</span></h2>
          : <h2 id="checks-h" className="font-display font-[800] text-[24px] tracking-[-0.03em] flex items-baseline gap-2">Checks <span className="tabular-nums text-[13px] font-semibold text-ink-3">{cards.length}</span></h2>}
        {sample
          ? <p className="text-[12.5px] text-ink-3">A café&apos;s site checked for two markets, so you can see what yours would show.</p>
          : rest.some((c) => c.state === "done") && <p className="text-[12.5px] text-ink-3">Press a card for its report.</p>}
      </div>
      <div className="grid grid-flow-row-dense grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {live.map((c) => <LiveScan key={c.id} c={c} />)}
        {rest.map((c, i) => (
          <Fragment key={c.id}>
            {c.state === "failed"
              ? <FailedCard c={c} i={i} canCheck={canCheck} />
              : <ScanCard c={c} i={i} open={open === c.id} has={!!reports[c.id]} onPress={() => setOpen(open === c.id ? null : c.id)} at={(el) => { if (el) buttons.current.set(c.id, el); else buttons.current.delete(c.id); }} />}
            {open === c.id && reports[c.id] && <Report key={c.id} r={reports[c.id]!} hues={hues} gate={gate} canCheck={canCheck} onClose={() => close(c.id)} />}
          </Fragment>
        ))}
      </div>
    </section>
  );
}

const delay = (i: number) => ({ "--delay": `${i < 12 ? 120 + i * 30 : 120 + 12 * 30}ms` }) as CSSProperties; // the first dozen in steps, the rest together

function ScanCard({ c, i, open, has, onPress, at }: { c: CardView; i: number; open: boolean; has: boolean; onPress: () => void; at: (el: HTMLButtonElement | null) => void }) {
  return (
    // the Market's motion (2026-11-23): arriving in turn, rising as it comes up the screen and leaning toward the pointer
    <div className="arrive min-w-0" style={delay(i) as CSSProperties}>
    <div className="scroll-rise h-full">
    <TiltCard max={3}>
    <div className="mk-cardwrap h-full" style={{ "--row-hue": open ? "var(--color-brand)" : SEO_HUE.solid } as CSSProperties}>
      <button ref={at} type="button" disabled={!has} aria-expanded={has ? open : undefined} aria-controls={has && open ? `report-${c.id}` : undefined} onClick={onPress}
        className="mk-card w-full h-full text-left rounded-[20px] bg-surface p-4 grid gap-3.5 content-between enabled:cursor-pointer"
        style={open ? { boxShadow: "inset 0 0 0 2px var(--color-brand)" } : undefined}>
        <span className="flex items-center justify-between gap-2">
          <StateChip state={c.state} />
          <span className="text-[12px] text-ink-3 tabular-nums truncate">{c.when}</span>
        </span>
        <span className="flex items-center gap-3 min-w-0">
          <Ring value={c.score} size={60} stroke={6} />
          <span className="grid gap-0.5 min-w-0">
            <span className="font-display font-[800] text-[18px] tracking-[-0.02em] leading-[1.1] break-all text-ink">{c.host}</span>
            {c.took && <span className="text-[12px] text-ink-3">took {c.took}</span>}
          </span>
        </span>
        <span className="flex flex-wrap gap-1.5">{c.markets.length ? c.markets.map((m) => <MarketChip key={m} name={m} />) : <span className="text-[12px] text-ink-3">Site only</span>}</span>
        <span className="flex items-center justify-between gap-2 pt-3 border-t border-line">
          <span className="flex items-center gap-3 text-[12.5px] min-w-0">
            <span className="inline-flex items-center gap-1.5 text-ink-2"><span aria-hidden className="w-[3px] h-[10px] rounded-[2px]" style={{ background: "var(--color-brand)" }} /><b className="text-ink tabular-nums">{c.fixes}</b> fix{c.fixes === 1 ? "" : "es"}</span>
            <span className="text-ink-3 tabular-nums truncate">{c.failing} of {c.checks} to fix</span>
          </span>
          {has && <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ink-2 shrink-0">{open ? "Close" : "Open"}
            <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}><path d="M6 9l6 6 6-6" /></svg>
          </span>}
        </span>
      </button>
    </div>
    </TiltCard>
    </div>
    </div>
  );
}

function FailedCard({ c, i, canCheck }: { c: CardView; i: number; canCheck: boolean }) {
  // a site that blocked the check or did not answer is "couldn't read", said calmly: nothing about the site is claimed (Checklist Part 5 item 55.5)
  if (couldntRead(c.error)) return (
    <article aria-label={`Check of ${c.host}, couldn't read`} className="arrive rounded-[20px] bg-surface p-4 grid gap-3 content-between min-w-0"
      style={{ boxShadow: "inset 0 0 0 1px var(--color-line)", ...delay(i) }}>
      <div className="flex items-center justify-between gap-2">
        <StateChip state="unread" />
        <span className="text-[12px] text-ink-3 tabular-nums truncate">{c.when}</span>
      </div>
      <h3 className="font-display font-[800] text-[18px] tracking-[-0.02em] leading-[1.1] break-all">{c.host}</h3>
      <p className="rounded-[14px] p-3 text-[13px] leading-[1.45] text-ink bg-sunk"><b>Pantara couldn&apos;t read this site.</b> {c.error} This is not a finding about your site, and nothing is acted on from it.</p>
      {canCheck && <Button type="button" tone="line" size="sm" className="justify-self-start" onClick={() => prefillCheck({ site: c.site, markets: c.markets })}>Check again</Button>}
    </article>
  );
  return (
    <article aria-label={`Check of ${c.host}, failed`} className="arrive rounded-[20px] bg-surface p-4 grid gap-3 content-between min-w-0"
      style={{ boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--color-disputed) 45%, transparent)", ...delay(i) }}>
      <div className="flex items-center justify-between gap-2">
        <StateChip state="failed" />
        <span className="text-[12px] text-ink-3 tabular-nums truncate">{c.when}</span>
      </div>
      <h3 className="font-display font-[800] text-[18px] tracking-[-0.02em] leading-[1.1] break-all">{c.host}</h3>
      {/* a sentence and a code, never the raw error (26 Q-3); nothing drawn in place of a score */}
      <p className="rounded-[14px] p-3 text-[13px] leading-[1.45] text-ink" style={{ background: "color-mix(in srgb, var(--color-disputed) 12%, var(--color-surface))" }}><b>The scan failed.</b> {c.error ?? "It did not finish."}</p>
      {canCheck && <Button type="button" tone="line" size="sm" className="justify-self-start" onClick={() => prefillCheck({ site: c.site, markets: c.markets })}>Check again</Button>}
    </article>
  );
}
