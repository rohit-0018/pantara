"use client";
// A run's figures (2026-12-08 restyle): the four that matter most as tiles, the rest folded under them; who the engines name as a ranked
// board with the tone about you under it (#ai-share, the owner asked for it on its own); each engine on its own. Every figure is a press
// that keeps the answers behind it (GEO spec §44). What a figure counts sits behind its "i".
import { Icon, type IconName } from "@/ui/icons";
import { Reveal } from "@/ui/motion";
import { Bar, CARD, CHIP, COUNT, H2, Info, PRESS_ROW, ROWS, ROW_LI, TONE_CHIP, initials, pct } from "./ai-ui";
import { TONE, type Filter, type Metric, type Sentiment } from "./ai-types";

const HERO: [string, IconName][] = [["visibility", "eye"], ["recommendation", "check"], ["top1", "crown"], ["own_citation", "doc"]];
const shown = (m: Metric) => (m.type === "measured" || m.type === "derived" ? pct(m.value) : m.type === "failed" ? "Failed" : "Not tested");
const counted = (m: Metric) => (m.den ? `${m.num} of ${m.den}` : "No answers");

/** What a figure counts, and how far it could be off with few answers. */
function About({ m }: { m: Metric }) {
  return (
    <Info about={m.label} align="right">
      <span>{m.rule}.</span>
      {m.low !== null && m.den < 30 && <span>Could be {pct(m.low)} to {pct(m.high)} with this few answers.</span>}
      {m.type === "derived" && <span>Read by the classifier.</span>}
    </Info>
  );
}

function Tile({ m, icon, on, open, i }: { m: Metric; icon: IconName; on: boolean; open: (m: Metric) => void; i: number }) {
  return (
    <li className="arrive relative min-w-0" style={{ "--delay": `${i * 50}ms` } as React.CSSProperties}>
      <button type="button" onClick={() => open(m)} disabled={!m.num} aria-pressed={on} data-on={on || undefined}
        className="ai-card w-full h-full grid gap-3 content-start rounded-[18px] bg-surface p-4 text-left cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        <span aria-hidden className={`grid place-items-center size-9 rounded-[11px] transition-colors ${on ? "bg-brand-soft text-brand-ink" : "bg-sunk text-ink"}`}><Icon name={icon} size={16} /></span>
        <span className="grid gap-1.5">
          <b className="font-display font-[800] text-[30px] leading-none tracking-[-0.03em] tabular-nums text-ink">{shown(m)}</b>
          <span className="text-[13px] font-semibold text-ink-2 pr-6">{m.label}</span>
        </span>
        <span className="flex flex-wrap gap-1.5">
          <span className={`${CHIP} ${TONE_CHIP.plain} tabular-nums`}>{counted(m)}</span>
          {m.failed > 0 && <span className={`${CHIP} ${TONE_CHIP.bad} tabular-nums`}>{m.failed} failed</span>}
          {m.untested > 0 && <span className={`${CHIP} ${TONE_CHIP.warn} tabular-nums`}>{m.untested} asking</span>}
        </span>
      </button>
      <span className="absolute right-3 top-3"><About m={m} /></span>
    </li>
  );
}

export function Figures({ headline, picked, open }: { headline: Metric[]; picked: string | null; open: (m: Metric) => void }) {
  const hero = HERO.flatMap(([k, icon]) => { const m = headline.find((x) => x.key === k); return m ? [{ m, icon }] : []; });
  const rest = headline.filter((m) => !HERO.some(([k]) => k === m.key));
  return (
    <section aria-labelledby="ai-figs" className="grid gap-3.5 min-w-0">
      <h2 id="ai-figs" className={H2}>Your figures <span className={COUNT}>{headline.length}</span></h2>
      <ul className="grid gap-3 grid-cols-2 lg:grid-cols-4">{hero.map((x, i) => <Tile key={x.m.key} m={x.m} icon={x.icon} on={picked === x.m.key} open={open} i={i} />)}</ul>
      {rest.length > 0 && (
        <details className={`${ROWS} group`} open={rest.some((m) => m.key === picked) || undefined}>
          <summary className="flex items-center gap-3 px-4 md:px-5 py-3.5 cursor-pointer list-none [&::-webkit-details-marker]:hidden transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none">
            <span className="flex-1 text-[14.5px] font-semibold text-ink">More figures <span className={COUNT}>{rest.length}</span></span>
            <span aria-hidden className="grid place-items-center size-7 rounded-full bg-sunk text-ink-2 motion-safe:transition-transform group-open:rotate-180"><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 4.5 6 7.5l3-3" /></svg></span>
          </summary>
          <ul className="ai-open grid border-t border-line">
            {rest.map((m, i) => (
              <li key={m.key} className={`${ROW_LI} grid grid-cols-[minmax(0,1fr)_auto] items-center pr-4 md:pr-5 ${picked === m.key ? "ai-on" : ""}`}>
                <button type="button" onClick={() => open(m)} disabled={!m.num} aria-pressed={picked === m.key} className={`${PRESS_ROW} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 pl-4 md:pl-5 pr-3 py-3 disabled:cursor-default`}>
                  <span className="grid gap-1.5 min-w-0"><span className="text-[14px] font-semibold text-ink">{m.label}</span><Bar value={m.value} i={i} /></span>
                  <span className="grid justify-items-end"><b className="font-display font-[800] text-[17px] tracking-[-0.03em] tabular-nums text-ink">{shown(m)}</b><span className="text-[12px] text-ink-3 tabular-nums">{counted(m)}</span></span>
                </button>
                <About m={m} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

/** Each tone's colour on the bar (a solid marks the bar, never text) and its chip. */
const TONE_BAR: Record<string, { solid: string; chip: string }> = {
  positive: { solid: "var(--color-verified)", chip: TONE_CHIP.good }, mixed_positive: { solid: "color-mix(in srgb, var(--color-verified) 50%, var(--color-surface))", chip: TONE_CHIP.good },
  neutral: { solid: "var(--color-ink-3)", chip: TONE_CHIP.plain }, mixed_negative: { solid: "var(--color-gold)", chip: TONE_CHIP.warn },
  negative: { solid: "var(--color-disputed)", chip: TONE_CHIP.bad }, uncertain: { solid: "var(--color-line)", chip: TONE_CHIP.plain },
};

/** Who the engines name (#ai-share): where you stand, then every tracked brand ranked by how often it is named, then the tone about you. */
export function WhoNamed({ you, share, sentiment, name, f, open, focus }: { you: Metric; share: Metric[]; sentiment: Sentiment; /** the business's own name */ name: string; f: Filter; open: (m: Metric) => void; focus: (p: Partial<Filter>) => void }) {
  const rows = [{ m: you, name, you: true }, ...share.map((m) => ({ m, name: m.label, you: false }))].sort((a, b) => (b.m.value ?? -1) - (a.m.value ?? -1));
  const place = rows.findIndex((r) => r.you) + 1;
  const top = rows.find((r) => !r.you && r.m.value !== null);
  const tones = sentiment.type === "derived" && sentiment.tones ? Object.entries(sentiment.tones).sort((a, b) => b[1] - a[1]) : [];
  const toned = tones.reduce((t, [, n]) => t + n, 0);
  const cells = [
    { n: you.value === null ? "n/a" : `#${place}`, label: `Your place, of ${rows.length}` },
    { n: pct(you.value), label: "You are named in" },
    ...(top ? [{ n: pct(top.m.value), label: top.name }] : []),
  ];
  return (
    <section id="ai-share" aria-labelledby="ai-share-h" className="grid gap-3.5 scroll-mt-24 min-w-0">
      <h2 id="ai-share-h" className={`${H2} flex items-center gap-2`}>Who the engines name <span className={COUNT}>{rows.length}</span></h2>
      <div className={`${CARD} overflow-hidden grid`}>
        <ul className="grid gap-px bg-line border-b border-line" style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}>
          {cells.map((c, i) => (
            <li key={i} className="bg-surface grid gap-1.5 px-4 md:px-5 py-4 min-w-0">
              <b className={`font-display font-[800] text-[26px] leading-none tracking-[-0.03em] tabular-nums ${i < 2 ? "text-ink" : "text-ink-2"}`}>{c.n}</b>
              <span className="text-[12.5px] leading-tight text-ink-2 truncate">{i === 2 ? <>Top rival, <b className="font-semibold text-ink">{c.label}</b></> : c.label}</span>
            </li>
          ))}
        </ul>
        <ol className="grid" aria-label="Named in answers, by brand">
          {rows.map((r, i) => {
            const on = f.metric?.key === r.m.key;
            return (
              <li key={r.m.key} className={ROW_LI}>
                <button type="button" onClick={() => open(r.m)} disabled={!r.m.num} aria-pressed={on}
                  className={`${PRESS_ROW} grid grid-cols-[1.25rem_auto_minmax(0,1fr)_auto] items-center gap-3 px-4 md:px-5 py-3 disabled:cursor-default ${on ? "ai-on" : ""} ${r.you ? "bg-[color-mix(in_srgb,var(--color-brand)_4%,var(--color-surface))]" : ""}`}>
                  <span className="text-[13px] font-bold text-ink-3 tabular-nums">{r.m.value === null ? "" : i + 1}</span>
                  <span aria-hidden className={`grid place-items-center size-9 shrink-0 rounded-[11px] text-[11.5px] font-bold ${r.you ? "bg-brand-soft text-brand-ink" : "bg-sunk text-ink"}`}>{initials(r.name)}</span>
                  <span className="grid gap-1.5 min-w-0">
                    <span className="flex items-center gap-2 min-w-0"><span className="text-[14px] font-semibold text-ink truncate">{r.name}</span>{r.you && <span className={`${CHIP} ${TONE_CHIP.brand} !h-5 !px-2 !text-[11px]`}>You</span>}</span>
                    <Bar value={r.m.value} you={r.you} i={i} />
                  </span>
                  <span className="grid justify-items-end">
                    <b className="font-display font-[800] text-[17px] tracking-[-0.03em] tabular-nums text-ink">{shown(r.m)}</b>
                    <span className="text-[12px] text-ink-3 tabular-nums">{counted(r.m)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="grid gap-3 px-4 md:px-5 py-4 border-t border-line">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">Tone about you <Info about="tone about you">{sentiment.why}</Info></h3>
            {toned > 0 && <span className="text-[12.5px] text-ink-3 tabular-nums">{toned} {toned === 1 ? "answer" : "answers"}</span>}
          </div>
          {tones.length === 0 ? <span className={`${CHIP} ${TONE_CHIP.plain} justify-self-start`}>Not tested</span> : (<>
            <Reveal role="img" aria-label={tones.map(([t, n]) => `${TONE[t] ?? t} ${n}`).join(", ")} className="flex gap-[3px] h-2.5 w-full">
              {tones.map(([t, n], i) => <span key={t} title={`${TONE[t] ?? t} · ${n}`} className="grow-x h-full min-w-[6px] first:rounded-l-full last:rounded-r-full" style={{ flex: `${n} 1 0`, background: TONE_BAR[t]?.solid ?? "var(--color-line)", "--i": i } as React.CSSProperties} />)}
            </Reveal>
            <div role="group" aria-label="Keep the answers in one tone" className="flex flex-wrap gap-1.5">
              {tones.map(([t, n]) => (
                <button key={t} type="button" aria-pressed={f.tone === t} onClick={() => focus({ tone: f.tone === t ? "" : t })}
                  className={`${CHIP} !h-7 gap-1.5 cursor-pointer transition-shadow ${TONE_BAR[t]?.chip ?? TONE_CHIP.plain} ${f.tone === t ? "shadow-[inset_0_0_0_1.5px_currentColor]" : ""}`}>
                  {TONE[t] ?? t}<b className="font-[800] tabular-nums">{n}</b>
                </button>
              ))}
            </div>
          </>)}
        </div>
      </div>
    </section>
  );
}

/** Each engine on its own, never pooled (spec §29 section 4), the engine's column held while the figures scroll. */
export function ByEngine({ rows }: { rows: { surface: string; answered: number; failed: number; figures: Metric[] }[] }) {
  return (
    <section aria-labelledby="ai-engines" className="grid gap-3.5 min-w-0">
      <h2 id="ai-engines" className={`${H2} flex items-center gap-2`}>By engine <span className={COUNT}>{rows.length}</span><Info about="n/a in this table">n/a is not a zero: that engine gave no answer the figure could count.</Info></h2>
      <div className={`${CARD} overflow-x-auto`}>
        <table className="w-full text-[13px] tabular-nums">
          <thead><tr className="text-left text-ink-3 text-[12px]">
            <th className="sticky left-0 bg-surface py-3 pl-4 md:pl-5 pr-3 font-semibold">Engine</th>
            <th className="py-3 px-3 font-semibold whitespace-nowrap">Answers</th>
            {rows[0]!.figures.map((x) => <th key={x.key} className="py-3 px-3 font-semibold min-w-[7.5rem]">{x.label}</th>)}
          </tr></thead>
          <tbody>{rows.map((e) => (
            <tr key={e.surface} className="border-t border-line">
              <td className="sticky left-0 bg-surface py-3 pl-4 md:pl-5 pr-3 font-semibold text-ink break-all">{e.surface}</td>
              <td className="py-3 px-3 whitespace-nowrap">{e.answered}{e.failed ? <span className={`${CHIP} ${TONE_CHIP.bad} ml-1.5 !h-5 !px-2 !text-[11px]`}>{e.failed} failed</span> : null}</td>
              {e.figures.map((x) => <td key={x.key} className="py-3 px-3 whitespace-nowrap" title={x.den ? `${x.num} of ${x.den}` : x.type === "failed" ? "Every answer failed" : "Not tested"}><b className="font-semibold text-ink">{x.den ? pct(x.value) : "n/a"}</b><span className="text-ink-3 text-[11.5px]">{x.den ? ` ${x.num}/${x.den}` : ""}</span></td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  );
}
