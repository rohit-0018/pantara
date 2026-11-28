"use client";
// A finished check, opened in place under its card (Kirill's review: "expanded reports provide detailed findings, market presence scores
// and proposed solutions"): the score by area, each area a filter on the findings; the markets as a list, each market's presence and what
// it needs; the findings, what needs a fix first; and what to do about them. Every figure is counted from the scan's own row. 2026-11-28
// (Kirill's call of 2026-11-24, 26:48-38:48): the tile map went ("what is this diagram meant to be?"), so did the "Report" word over the site
// and the row of samples at the foot; the fixes lead with Business Insights (FixBricks). Restyled the same day ("restyle this"): the panel
// a hairline, not a persimmon ring; the head's figures as one strip; score by area, findings and markets each one list cut by hairlines,
// a row's state a small square of its colour rather than a rule down its side, the picked row the brand's tint.
import { useState, type CSSProperties } from "react";
import type { Finding } from "../analyse";
import type { SeoBoard } from "../seo-queries";
import { AREAS, PRESENCE_WORD, areaOf, sortFindings, type AreaId, type Presence, type PresenceState, type ReportData } from "../report";
import { Button } from "@/ui/prim";
import { FieldMark } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { Ring, SampleTag, MarketChip } from "./bits";
import { FixBricks } from "./FixBricks";
import { prefillCheck } from "./prefill";
import { SEO_HUE } from "./hue";

const PASS = SEO_HUE.solid;
const FIX = "var(--color-disputed)";
const QUIET = { solid: "var(--color-mute)", room: "var(--color-mute-room)", deep: "var(--color-mute-deep)" };
export const PRESENCE_HUE: Record<PresenceState, string> = { there: PASS, missing: FIX, unjudged: "var(--color-mute)", unplaced: "var(--color-mute)", unchecked: "var(--color-mute)" };
const PICKED: CSSProperties = { background: "var(--tint-brand)" };
/** One list cut by hairlines, the house's way of listing (Saved, the record, Money). */
const LIST = "rounded-[18px] border border-line bg-surface overflow-hidden divide-y divide-line-2";
const tint = (hue: string, pct: number) => `color-mix(in srgb, ${hue} ${pct}%, var(--color-surface))`;

function presenceLine(p: Presence): string {
  switch (p.state) {
    case "there": return `There in ${p.langName}`;
    case "missing": return `Nothing in ${p.langName}`;
    case "unjudged": return "Site language not declared";
    case "unplaced": return "Pantara cannot place it";
    default: return "Not checked in this scan";
  }
}

export function Report({ r, hues, gate, canCheck, onClose }: {
  r: ReportData; hues: SeoBoard["hues"]; gate: { ok: true } | { ok: false; why: string }; canCheck: boolean; onClose: () => void;
}) {
  const [area, setArea] = useState<AreaId | null>(null);
  const [market, setMarket] = useState<string | null>(r.presence.find((p) => p.score !== null)?.name ?? r.presence[0]?.name ?? null);
  const picked = r.presence.find((p) => p.name === market) ?? null;
  const shown = area ? r.findings.filter((f) => areaOf(f) === area) : r.findings;
  const { fix, pass, notes } = sortFindings(shown);
  const areaLabel = AREAS.find((a) => a.id === area)?.label;

  return (
    <section id={`report-${r.id}`} aria-labelledby={`report-h-${r.id}`} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}
      className="col-span-full seo-open rounded-[22px] bg-surface border border-line p-5 md:p-7 grid gap-6 min-w-0 scroll-mt-24">
      <div className="flex items-start gap-4 md:gap-5 flex-wrap">
        <Ring value={r.score} size={88} stroke={9} />
        <div className="grid gap-1.5 min-w-0 flex-1 basis-[240px]">
          <h3 id={`report-h-${r.id}`} className="font-display font-[800] text-[26px] md:text-[34px] tracking-[-0.035em] leading-[1] break-all">{r.host}</h3>
        </div>
        <div className="flex items-center gap-2">
          {canCheck && <Button type="button" tone="line" size="sm" onClick={() => prefillCheck({ site: r.site, markets: r.markets })}>Check again</Button>}
          <Button type="button" tone="quiet" size="sm" onClick={onClose}><Icon name="x" size={14} />Close</Button>
        </div>
      </div>

      {/* the check in four figures, as every head in the house reads */}
      <ul className="grid grid-cols-2 md:grid-cols-4 gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
        {([[r.score ?? "?", "score of 100", undefined], [r.failing, r.failing === 1 ? "check to fix" : "checks to fix", r.failing ? FIX : undefined], [r.checks - r.failing, r.checks - r.failing === 1 ? "check passes" : "checks pass", PASS], [r.presence.length, r.presence.length === 1 ? "market read" : "markets read", undefined]] as const).map(([v, l, c]) => (
          <li key={l} className="bg-surface grid gap-1 px-4 md:px-5 py-4 min-w-0"><b className="font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums" style={c ? { color: c } : undefined}>{v}</b><span className="text-[13px] text-ink-2">{l}</span></li>
        ))}
      </ul>

      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-start">
        <div className="grid gap-7 content-start min-w-0">
          {/* score by area: each row filters the findings below */}
          <div className="grid gap-3 content-start min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <h4 className="text-[15px] font-semibold text-ink">Score by area</h4>
              {area && <button type="button" onClick={() => setArea(null)} className="text-[12.5px] font-semibold text-ink-2 hover:text-ink underline underline-offset-2 cursor-pointer">Show all</button>}
            </div>
            <ul className={LIST}>
              {r.areas.map((a) => {
                const on = area === a.id;
                return (
                  <li key={a.id}>
                    <button type="button" aria-pressed={on} onClick={() => setArea(on ? null : a.id)}
                      className="w-full grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[140px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 text-left cursor-pointer transition-colors duration-200 hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none"
                      style={on ? PICKED : undefined}>
                      <span className="text-[13px] font-semibold text-ink">{a.label}</span>
                      <span aria-hidden className="order-last col-span-2 sm:order-none sm:col-span-1 flex gap-[3px] h-1.5">
                        {a.checks.map((f) => <span key={f.key} title={f.says} className="flex-1 rounded-full" style={{ background: f.ok ? PASS : FIX }} />)}
                      </span>
                      <span className="text-[12.5px] text-ink-2 tabular-nums"><b className="text-ink">{a.passed}</b> of {a.total} pass</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="text-[12px] text-ink-3 flex flex-wrap items-center gap-x-3 gap-y-1"><Key hue={PASS}>Passes</Key><Key hue={FIX}>Needs a fix</Key><span>Press an area to list its checks.</span></p>
          </div>
          <div className="grid gap-3 content-start min-w-0">
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <h4 className="text-[15px] font-semibold text-ink">Findings{areaLabel ? ` · ${areaLabel}` : ""}</h4>
              <span className="text-[12.5px] text-ink-3 tabular-nums">{fix.length} to fix · {pass.length} pass</span>
            </div>
            {fix.length > 0 ? <ul className={LIST}>{fix.map((f) => <FindingRow key={f.key} f={f} hues={hues} />)}</ul>
              : <p className="text-[13px] text-ink-2 rounded-[14px] bg-sunk p-4">Nothing to fix here.</p>}
            {pass.length > 0 && (
              <details className="group">
                <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:text-ink">
                  <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="transition-transform duration-200 group-open:rotate-90"><path d="M9 6l6 6-6 6" /></svg>
                  {pass.length} check{pass.length === 1 ? "" : "s"} pass{pass.length === 1 ? "es" : ""}
                </summary>
                <ul className={`${LIST} mt-2`}>{pass.map((f) => <FindingRow key={f.key} f={f} hues={hues} />)}</ul>
              </details>
            )}
            {notes.length > 0 && <ul className="grid gap-1">{notes.map((f) => <li key={f.key} className="text-[12.5px] text-ink-3">{f.says}</li>)}</ul>}
          </div>
        </div>
        <div className="grid gap-7 content-start min-w-0">
          {/* market presence: one list, each market its presence and score; the one picked says what it needs under it */}
          <div className="grid gap-3 content-start min-w-0">
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <h4 className="text-[15px] font-semibold text-ink">Market presence</h4>
              <span className="text-[12px] text-ink-3">Half the site checks, half the market&apos;s language</span>
            </div>
            {r.presence.length === 0 ? (
              <div className="rounded-[14px] bg-sunk p-4 grid gap-2 text-[13px] text-ink-2">
                <p>No markets in this check, so only the site was read.</p>
                {canCheck && <button type="button" onClick={() => prefillCheck({ site: r.site, markets: [] })} className="justify-self-start font-semibold text-ink underline underline-offset-2 cursor-pointer">Check again with markets</button>}
              </div>
            ) : (
              <>
                <ul className={LIST}>
                  {r.presence.map((p) => {
                    const on = market === p.name; const hue = PRESENCE_HUE[p.state];
                    return (
                      <li key={p.name}>
                        <button type="button" aria-pressed={on} onClick={() => setMarket(p.name)}
                          className="w-full grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left cursor-pointer transition-colors duration-200 hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none"
                          style={on ? PICKED : undefined}>
                          <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: hue }} />
                          <span className="grid min-w-0">
                            <span className="text-[13.5px] font-semibold text-ink truncate">{p.name}{p.lang && <span className="ml-1.5 text-[12px] text-ink-3">{p.lang}</span>}</span>
                            <span className="text-[12px] text-ink-2 truncate">{presenceLine(p)}</span>
                          </span>
                          {p.score !== null
                            ? <span className="font-display font-[800] text-[22px] tracking-[-0.03em] tabular-nums text-ink">{p.score}<span className="sr-only"> of 100</span></span>
                            : <span className="text-[11.5px] font-semibold text-ink-3">{PRESENCE_WORD[p.state]}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {picked && <MarketNote p={picked} r={r} />}
              </>
            )}
          </div>
          <FixBricks scanId={r.id} host={r.host} proposed={r.proposed} hues={hues} gate={gate} lit={picked?.fixes ?? []} />
        </div>
      </div>
      {r.ai && <AiReady a={r.ai} />}

    </section>
  );
}

function Key({ hue, children }: { hue: string; children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1.5"><span aria-hidden className="w-2.5 h-2.5 rounded-[3px]" style={{ background: hue }} />{children}</span>;
}

function MarketNote({ p, r }: { p: Presence; r: ReportData }) {
  const bricks = r.proposed.filter((x) => p.fixes.includes(x.seq));
  const says = p.says ?? (p.state === "unchecked" ? "This check ran before markets were read. Check again to score it." : null);
  return (
    <div aria-live="polite" className="rounded-[16px] bg-sunk p-4 grid gap-2">
      <p className="text-[13.5px] font-semibold text-ink flex items-center gap-2 flex-wrap">{p.name}{p.lang && <MarketChip name={p.langName ?? p.lang} />}{p.score !== null && <span className="tabular-nums">{p.score} of 100</span>}</p>
      {says && <p className="text-[13px] text-ink-2">{says}</p>}
      {p.score !== null && <p className="text-[12px] text-ink-2 tabular-nums">Site checks {r.own.passed} of {r.own.total} · language {p.state === "there" ? "yes" : "no"}</p>}
      {bricks.length > 0 && <p className="text-[12.5px] text-ink-2"><b className="text-ink">{bricks.length} brick{bricks.length === 1 ? "" : "s"}</b> below serve {p.name}, ringed.</p>}
    </div>
  );
}

function FindingRow({ f, hues }: { f: Finding; hues: SeoBoard["hues"] }) {
  const fh = f.field ? hues[f.field] : undefined;
  const mark = f.field ? <FieldMark id={f.field} name={fh?.name} hue={fh?.hue ?? QUIET} size={20} /> : null;
  const key = <span aria-hidden className="size-2.5 shrink-0 rounded-[3px] mt-[5px]" style={{ background: f.ok ? PASS : FIX }} />;
  if (!f.fix) return (
    <li className="flex items-start gap-3 px-4 py-3 text-[13.5px] text-ink">{key}<span className="flex-1 min-w-0">{f.says}</span>{mark}</li>
  );
  return (
    <li>
      <details className="group">
        <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer flex items-start gap-3 px-4 py-3 text-[13.5px] text-ink transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none">
          {key}<span className="flex-1 min-w-0">{f.says}</span>{mark}
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="mt-0.5 shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
        </summary>
        <p className="pl-[38px] pr-4 pb-3 text-[12.5px] leading-[1.5] text-ink-2"><span className="font-semibold text-ink">Fix:</span> {f.fix}{fh ? ` · ${fh.name}` : ""}</p>
      </details>
    </li>
  );
}

const ROLE: Record<string, string> = { search: "Search", ai_search: "AI search", ai_user: "AI on a user's request", training: "AI training" };
const MARK = { pass: { word: "Can read", ink: "text-verified-deep" }, fail: { word: "Blocked", ink: "text-disputed-deep" }, not_tested: { word: "Not tested", ink: "text-ink-3" } } as const;
/** Which search and AI crawlers may read the site, the page's JSON-LD types, llms.txt and the sitemap (GEO spec §19.2-19.5). Training
 *  crawlers are listed apart from search crawlers: blocking training is a choice, blocking search hides the site. Not part of the score. */
function AiReady({ a }: { a: NonNullable<ReportData["ai"]> }) {
  const tri = (v: boolean | null, yes: string, no: string) => (v === null ? <span className="text-ink-3">Not tested</span> : v ? <span className="text-verified-deep">{yes}</span> : <span className="text-ink-2">{no}</span>);
  return (
    <section aria-label="AI readiness" className="grid gap-3 border-t border-line pt-5">
      <h4 className="text-[15px] font-semibold">AI crawlers and structured data</h4>
      <p className="text-[12.5px] text-ink-3">{a.robots === "read" ? "From the site's robots.txt." : a.robots === "none" ? "The site has no robots.txt, so every crawler may read it." : "robots.txt could not be fetched, so crawler access is not tested."} Search and AI-search crawlers decide whether the site can be found and cited; training crawlers only whether it is used to train models.</p>
      <ul className="grid gap-1.5 sm:grid-cols-2 text-[13px]">
        {a.crawlers.map((c) => <li key={c.agent} className="flex justify-between gap-2 rounded-[10px] bg-sunk px-3 py-1.5"><span><b className="font-semibold">{c.agent}</b> <span className="text-ink-3">· {c.provider} · {ROLE[c.role] ?? c.role}</span></span><span className={`font-semibold ${MARK[c.status].ink}`}>{MARK[c.status].word}</span></li>)}
      </ul>
      <dl className="grid gap-1 text-[13px]">
        <div className="flex gap-2"><dt className="text-ink-2">Structured data (JSON-LD)</dt><dd>{a.jsonLd.types.length ? a.jsonLd.types.join(", ") : <span className="text-ink-2">None on the home page</span>}{a.jsonLd.broken ? <span className="text-disputed-deep"> · {a.jsonLd.broken} block{a.jsonLd.broken === 1 ? "" : "s"} could not be read</span> : null}</dd></div>
        <div className="flex gap-2"><dt className="text-ink-2">Sitemap</dt><dd>{tri(a.sitemap, "Found", "None found")}</dd></div>
        <div className="flex gap-2"><dt className="text-ink-2">llms.txt</dt><dd>{tri(a.llmsTxt, "Present", "None")} <span className="text-ink-3">· experimental; no search engine requires it</span></dd></div>
      </dl>
    </section>
  );
}

