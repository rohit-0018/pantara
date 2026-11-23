"use client";
// A finished check, opened in place under its card (Kirill's review: "expanded reports provide detailed findings, market presence scores
// and proposed solutions"): the score by area, each area a filter on the findings; the markets on a tile map and as a list, each
// market's presence and what it needs; the findings, what needs a fix first; and the fixes as bricks. Every figure is counted from the
// scan's own row; where the report reaches the project's notices and insights, which have no backend yet, it says Sample.
import { useState, type CSSProperties } from "react";
import type { Finding } from "../analyse";
import type { SeoBoard } from "../seo-queries";
import { AREAS, PRESENCE_WORD, areaOf, sortFindings, type AreaId, type Presence, type PresenceState, type ReportData } from "../report";
import { Button } from "@/ui/prim";
import { FieldMark } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { Ring, SampleTag, MarketChip } from "./bits";
import { FixBricks } from "./FixBricks";
import { MAP, MAP_COLS, MAP_ROWS } from "./market-map";
import { Reveal } from "@/ui/motion";
import { prefillCheck } from "./prefill";
import { SEO_HUE } from "./hue";

const PASS = SEO_HUE.solid;
const FIX = "var(--color-disputed)";
const QUIET = { solid: "var(--color-mute)", room: "var(--color-mute-room)", deep: "var(--color-mute-deep)" };
export const PRESENCE_HUE: Record<PresenceState, string> = { there: PASS, missing: FIX, unjudged: "var(--color-mute)", unplaced: "var(--color-mute)", unchecked: "var(--color-mute)" };
const PICKED: CSSProperties = { background: "color-mix(in srgb, var(--color-brand) 14%, var(--color-surface))", boxShadow: "inset 0 0 0 1.5px var(--color-brand)" };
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
      className="col-span-full seo-open rounded-[20px] bg-surface p-5 md:p-7 grid gap-7 min-w-0 scroll-mt-24" style={{ boxShadow: "inset 0 0 0 1.5px var(--color-brand)" }}>
      <div className="flex items-start gap-4 md:gap-5 flex-wrap">
        <Ring value={r.score} size={88} stroke={9} />
        <div className="grid gap-1.5 min-w-0 flex-1 basis-[240px]">
          <p className="text-[11.5px] uppercase tracking-[0.1em] font-bold text-ink-3">Report</p>
          <h3 id={`report-h-${r.id}`} className="font-display font-[800] text-[26px] md:text-[34px] tracking-[-0.035em] leading-[1] break-all">{r.host}</h3>
          <p className="text-[12.5px] text-ink-3">Finished {r.when}{r.took ? ` · took ${r.took}` : ""} · <span className="text-ink-2"><b className="text-ink">{r.failing}</b> of {r.checks} to fix</span></p>
        </div>
        <div className="flex items-center gap-2">
          {canCheck && <Button type="button" tone="line" size="sm" onClick={() => prefillCheck({ site: r.site, markets: r.markets })}>Check again</Button>}
          <Button type="button" tone="quiet" size="sm" onClick={onClose}><Icon name="x" size={14} />Close</Button>
        </div>
      </div>

      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] items-start">
        <div className="grid gap-7 content-start min-w-0">
          {/* score by area: each row filters the findings below */}
          <div className="grid gap-3 content-start min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <h4 className="text-[15px] font-semibold text-ink">Score by area</h4>
              {area && <button type="button" onClick={() => setArea(null)} className="text-[12.5px] font-semibold text-ink-2 hover:text-ink underline underline-offset-2 cursor-pointer">Show all</button>}
            </div>
            <ul className="grid gap-1.5">
              {r.areas.map((a) => {
                const on = area === a.id;
                return (
                  <li key={a.id}>
                    <button type="button" aria-pressed={on} onClick={() => setArea(on ? null : a.id)}
                      className="w-full grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[140px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-[14px] px-3.5 py-3 text-left cursor-pointer transition-[background-color,box-shadow] duration-200 hover:bg-[color-mix(in_srgb,var(--color-brand)_10%,var(--color-sunk))]"
                      style={on ? PICKED : { background: "var(--color-sunk)" }}>
                      <span className="text-[13px] font-semibold text-ink">{a.label}</span>
                      <span aria-hidden className="order-last col-span-2 sm:order-none sm:col-span-1 flex gap-[3px] h-2.5">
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
            {fix.length > 0 ? <ul className="grid gap-1.5">{fix.map((f) => <FindingRow key={f.key} f={f} hues={hues} />)}</ul>
              : <p className="text-[13px] text-ink-2 rounded-[14px] bg-sunk p-4">Nothing to fix here.</p>}
            {pass.length > 0 && (
              <details className="group">
                <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-2 hover:text-ink">
                  <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="transition-transform duration-200 group-open:rotate-90"><path d="M9 6l6 6-6 6" /></svg>
                  {pass.length} check{pass.length === 1 ? "" : "s"} pass{pass.length === 1 ? "es" : ""}
                </summary>
                <ul className="grid gap-1.5 mt-2">{pass.map((f) => <FindingRow key={f.key} f={f} hues={hues} />)}</ul>
              </details>
            )}
            {notes.length > 0 && <ul className="grid gap-1">{notes.map((f) => <li key={f.key} className="text-[12.5px] text-ink-3">{f.says}</li>)}</ul>}
          </div>
        </div>
        <div className="grid gap-7 content-start min-w-0">
          {/* market presence: the tile map for the eye, the list for the hand and the screen reader */}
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
                <MarketMap presence={r.presence} sel={market} onSel={setMarket} />
                <ul className="grid gap-1.5 sm:grid-cols-2">
                  {r.presence.map((p) => {
                    const on = market === p.name; const hue = PRESENCE_HUE[p.state];
                    return (
                      <li key={p.name}>
                        <button type="button" aria-pressed={on} onClick={() => setMarket(p.name)}
                          className="w-full grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-[14px] px-3 py-2.5 text-left cursor-pointer transition-[background-color,box-shadow] duration-200"
                          style={on ? PICKED : { background: tint(hue, 10) }}>
                          <span aria-hidden className="w-1 h-8 rounded-full" style={{ background: hue }} />
                          <span className="grid min-w-0">
                            <span className="text-[13.5px] font-semibold text-ink truncate">{p.name}{p.lang && <span className="ml-1.5 font-mono text-[10.5px] text-ink-3 uppercase">{p.lang}</span>}</span>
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

      <div className="flex flex-wrap items-center gap-2 pt-5 border-t border-line text-[12.5px]">
        <span className="text-ink-3 mr-1">Where it shows</span>
        <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-sunk text-ink-2"><Icon name="bell" size={14} />A notice when a check lands</span>
        <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-sunk text-ink-2">In the project&apos;s notices <SampleTag what="findings in the project's notices are not built yet" /></span>
        <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full bg-sunk text-ink-2">In the project&apos;s insights <SampleTag what="findings in the project's insights are not built yet" /></span>
      </div>
    </section>
  );
}

function Key({ hue, children }: { hue: string; children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1.5"><span aria-hidden className="w-2.5 h-2.5 rounded-[3px]" style={{ background: hue }} />{children}</span>;
}

/** The markets on a grid of equal tiles, placed roughly where they are: for the eye and the mouse. The list under it carries the same
 *  presses for the keyboard and the screen reader, so the map itself is hidden from them and out of the tab order. */
function MarketMap({ presence, sel, onSel }: { presence: Presence[]; sel: string | null; onSel: (name: string) => void }) {
  const byName = new Map(presence.map((p) => [p.name, p]));
  const off = presence.filter((p) => !MAP[p.name]);
  return (
    <figure aria-hidden className="m-0 hidden sm:grid gap-2 rounded-[14px] bg-sunk p-3">
      {/* the tiles pop in across the map once it is on screen (ui/motion Reveal), the Market's liveliness on a still figure */}
      <Reveal className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${MAP_COLS}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${MAP_ROWS}, minmax(0, 1fr))`, aspectRatio: `${MAP_COLS} / ${MAP_ROWS}` }}>
        {Object.entries(MAP).map(([name, { code, at: [c, row] }], k) => {
          const p = byName.get(name);
          const pos = { gridColumn: c + 1, gridRow: row + 1, "--i": k * 0.35 } as CSSProperties;
          if (!p) return <span key={name} title={name} className="pop rounded-[4px]" style={{ ...pos, background: "color-mix(in srgb, var(--color-line) 70%, transparent)" }} />;
          const hue = PRESENCE_HUE[p.state];
          return (
            <button key={name} type="button" tabIndex={-1} onClick={() => onSel(p.name)} title={`${p.name}: ${presenceLine(p)}${p.score !== null ? ` · ${p.score}` : ""}`}
              className="pop rounded-[4px] grid place-items-center font-mono text-[10px] font-bold cursor-pointer transition-transform duration-200 hover:scale-110"
              style={{ ...pos, background: tint(hue, 55), color: "var(--color-ink)", boxShadow: sel === p.name ? "0 0 0 2px var(--color-brand)" : `inset 0 0 0 1.5px ${hue}` }}>
              {code}
            </button>
          );
        })}
      </Reveal>
      <figcaption className="text-[11.5px] text-ink-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Key hue={PASS}>There</Key><Key hue={FIX}>Missing</Key><Key hue="var(--color-mute)">Not scored</Key>
        {off.length > 0 && <span>Off the map: {off.map((p) => p.name).join(", ")}</span>}
      </figcaption>
    </figure>
  );
}

function MarketNote({ p, r }: { p: Presence; r: ReportData }) {
  const hue = PRESENCE_HUE[p.state];
  const bricks = r.proposed.filter((x) => p.fixes.includes(x.seq));
  const says = p.says ?? (p.state === "unchecked" ? "This check ran before markets were read. Check again to score it." : null);
  return (
    <div aria-live="polite" className="rounded-[14px] p-4 grid gap-2" style={{ background: tint(hue, 12), boxShadow: `inset 3px 0 0 ${hue}` }}>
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
  const rule = { boxShadow: `inset 3px 0 0 ${f.ok ? PASS : FIX}` };
  if (!f.fix) return (
    <li className="rounded-[14px] bg-sunk flex items-start gap-2.5 px-3.5 py-2.5 text-[13px] text-ink" style={rule}><span className="flex-1 min-w-0">{f.says}</span>{mark}</li>
  );
  return (
    <li className="rounded-[14px] bg-sunk" style={rule}>
      <details className="group">
        <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer flex items-start gap-2.5 px-3.5 py-2.5 text-[13px] text-ink rounded-[14px] hover:bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)]">
          <span className="flex-1 min-w-0">{f.says}</span>{mark}
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="mt-0.5 shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
        </summary>
        <p className="px-3.5 pb-3 text-[12.5px] text-ink-2"><span className="font-semibold text-ink">Fix:</span> {f.fix}{fh ? ` · ${fh.name}` : ""}</p>
      </details>
    </li>
  );
}
