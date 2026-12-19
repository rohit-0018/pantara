"use client";
// "Why these jobs?" as a short, colour-coded card (owner, 2026-11-14: the long text card was too long and all one colour): counts up front,
// one section at a time, each line clamped until pressed, job numbers that open the job, and an assumption you can change from the composer.
import { useId, useState } from "react";
import { Icon } from "@/ui/icons";
import { Reveal } from "@/ui/motion";
import { OpenJob } from "../CanvasJobs";
import { STUDIO_SAY } from "../AskAbout";

export type WhyData = {
  summary: string; trade?: string; old?: string; links: boolean; /** the composer is beside it: an assumption can be changed from there */ ask: boolean; /** off the Studio: Change it opens the plan's conversation with the words in its box (Checklist 27) */ changeHref?: string;
  jobs: Record<number, { title: string; solid: string }>;
  answers: { n: number; q: string; a: string; effect: string; rows: number[] }[];
  assumptions: { about: string; assumed: string; change: string; rows: number[] }[];
  leftOut: { what: string; because: string }[];
  budget?: { budget: string; total: string; over: boolean; sofar: boolean; share: number };
  start?: { now: number[]; waits: { seq: number; after: number[] }[] };
};

type Tab = "answers" | "assumed" | "out" | "budget" | "start";
/** What Change it puts in the Studio box: the member finishes the sentence. */
export const changeWords = (about: string) => `About ${about ? about.toLowerCase() : "that"}: `;
const CHANGE = "shrink-0 h-7 tap-44 px-2.5 rounded-full text-[11.5px] font-semibold border hover:bg-sunk focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const TONE: Record<Tab, { label: string; dot: string; room: string; ink: string }> = {
  answers: { label: "Your answers", dot: "var(--color-brand)", room: "var(--color-brand-soft)", ink: "var(--color-brand-ink)" },
  assumed: { label: "Assumed", dot: "var(--color-gold)", room: "var(--color-held-room)", ink: "var(--color-gold-ink)" },
  out: { label: "Left out", dot: "var(--color-ink-3)", room: "var(--color-sunk)", ink: "var(--color-ink-2)" },
  budget: { label: "Budget", dot: "var(--color-verified)", room: "var(--color-verified-room)", ink: "var(--color-verified-deep)" },
  start: { label: "What can start", dot: "var(--color-d-in)", room: "var(--color-d-in-room)", ink: "var(--color-d-in-deep)" },
};

/** A job number as a small badge in its field's colour, opening the job where jobs open in place. */
function Badge({ seq, d }: { seq: number; d: WhyData }) {
  const j = d.jobs[seq];
  const look = "inline-grid place-items-center min-w-6 h-6 px-1.5 rounded-full text-[11px] font-bold tabular-nums text-paper";
  const style = { background: j?.solid ?? "var(--color-ink-3)" };
  return d.links ? <OpenJob seq={seq} className="rounded-full hover:scale-110 transition-transform motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"><span style={style} className={look} title={j?.title}>{seq}</span></OpenJob>
    : <span style={style} className={look} title={j?.title}>{seq}</span>;
}
const Badges = ({ rows, d }: { rows: number[]; d: WhyData }) => rows.length ? <span className="flex flex-wrap gap-1">{rows.map((n) => <Badge key={n} seq={n} d={d} />)}</span> : null;

/** A line clamped to two until pressed. */
function Clamp({ text, className = "" }: { text: string; className?: string }) {
  const [all, setAll] = useState(false);
  return <button type="button" onClick={() => setAll((x) => !x)} aria-expanded={all} className={`text-left ${all ? "" : "line-clamp-2"} ${className}`}>{text}</button>;
}

export function WhyJobs({ d }: { d: WhyData }) {
  const tabs = ([["answers", d.answers.length], ["assumed", d.assumptions.length], ["out", d.leftOut.length], ["budget", d.budget ? 1 : 0], ["start", d.start ? 1 : 0]] as [Tab, number][]).filter(([, n]) => n > 0);
  const [tab, setTab] = useState<Tab | null>(tabs[0]?.[0] ?? null);
  const [more, setMore] = useState(false);
  const id = useId();
  const counts = tabs.filter(([t]) => t === "answers" || t === "assumed" || t === "out");
  const key = (e: React.KeyboardEvent, i: number) => {
    const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
    if (n === null) return;
    e.preventDefault(); const t = tabs[(n + tabs.length) % tabs.length]![0]; setTab(t); document.getElementById(`${id}-${t}`)?.focus();
  };
  const shown = d.assumptions.slice(0, 2); // two in view, the rest under Why these jobs? (user 2026-11-26: the card says too much)
  return (
    <div className="grid gap-2">
    {shown.length > 0 && (
      <div className="rounded-[14px] px-3.5 py-2.5 grid gap-1.5" style={{ background: TONE.assumed.room }}> {/* every assumption, one line each (call 2026-11-24 S4b) */}
        <b className="text-[12px] font-semibold" style={{ color: TONE.assumed.ink }}>Assumed</b>
        <ul className="grid gap-1 text-[12.5px] text-ink">
          {shown.map((a, i) => <li key={i} className="truncate border-l-[3px] pl-2" style={{ borderColor: TONE.assumed.dot }} title={`${a.about ? `${a.about}: ` : ""}${a.assumed}`}>{a.about && <b className="font-semibold">{a.about}: </b>}{a.assumed}</li>)}
        </ul>
        {d.assumptions.length > shown.length && <span className="text-[11.5px] font-semibold text-ink-3">{d.assumptions.length - shown.length} more</span>}
      </div>
    )}
    <details className="why-jobs @container group rounded-[16px] border border-line bg-surface overflow-hidden hover:border-ink/25 open:shadow-[0_12px_32px_-20px_rgba(29,19,32,0.35)] transition-[border-color,box-shadow] motion-reduce:transition-none">
      <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer flex items-center gap-2.5 px-3.5 h-12 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ink">
        <span aria-hidden className="size-7 grid place-items-center rounded-full bg-brand-soft text-brand-ink"><Icon name="bolt" size={14} /></span>
        <b className="text-[14px] font-semibold text-ink whitespace-nowrap">Why these jobs?</b>
        <span className="ml-auto flex items-center gap-1.5">
          {counts.map(([t, n]) => <span key={t} className="hidden @md:inline-flex items-center gap-1 h-6 px-2 rounded-full text-[11px] font-semibold tabular-nums whitespace-nowrap" style={{ background: TONE[t].room, color: TONE[t].ink }}>{n} {t === "answers" ? "answers" : t === "assumed" ? "assumed" : "left out"}</span>)}
          <Icon name="chevron" size={14} className="text-ink-3 group-open:rotate-180 transition-transform motion-reduce:transition-none" />
        </span>
      </summary>
      <div className="arrive grid gap-3 px-3.5 pb-3.5 text-[12.5px] leading-snug text-ink-2" style={{ "--rise": "4px" } as React.CSSProperties}>
        {(d.summary || d.trade) && (
          <p className="text-[13px] text-ink">
            <span className={more ? "" : "line-clamp-2"}>{d.summary || `This plan follows the written-up trade ${d.trade}.`}</span>
            {d.summary.length > 140 && <button type="button" onClick={() => setMore((x) => !x)} className="mt-0.5 text-[11.5px] font-semibold text-ink-3 underline underline-offset-2 hover:text-ink">{more ? "Less" : "More"}</button>}
          </p>
        )}
        {d.old && <p className="rounded-[12px] px-3 py-2" style={{ background: TONE.assumed.room }}><b className="font-semibold text-ink">Assumed: </b>{d.old}</p>}
        {tabs.length > 0 && (
          <div role="tablist" aria-label="Why these jobs" className="flex gap-1 overflow-x-auto -mx-0.5 px-0.5 pb-0.5">
            {tabs.map(([t, n], i) => (
              <button key={t} id={`${id}-${t}`} role="tab" type="button" aria-selected={tab === t} aria-controls={`${id}-panel`} tabIndex={tab === t ? 0 : -1} onClick={() => setTab(t)} onKeyDown={(e) => key(e, i)}
                className="shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-semibold border transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                style={tab === t ? { background: TONE[t].room, color: TONE[t].ink, borderColor: TONE[t].dot } : { borderColor: "var(--color-line)", color: "var(--color-ink-2)" }}>
                {TONE[t].label}{(t === "answers" || t === "assumed" || t === "out") && <span className="tabular-nums opacity-70">{n}</span>}
              </button>
            ))}
          </div>
        )}
        <div id={`${id}-panel`} role="tabpanel" aria-labelledby={tab ? `${id}-${tab}` : undefined} key={tab} className="arrive" style={{ "--rise": "3px" } as React.CSSProperties}>
          {tab === "answers" && (
            <ul className="grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(220px,1fr))]">
              {d.answers.map((a) => (
                <li key={a.n} className="grid gap-1.5 content-start rounded-[14px] border border-line bg-paper p-3 hover:border-brand/50 transition-colors motion-reduce:transition-none">
                  <span className="text-[11px] text-ink-3 line-clamp-1" title={a.q}>{a.q}</span>
                  <span className="justify-self-start max-w-full truncate rounded-full px-2.5 h-6 inline-flex items-center text-[12px] font-semibold" style={{ background: TONE.answers.room, color: TONE.answers.ink }} title={a.a}>{a.a}</span>
                  <Clamp text={a.effect} className="text-ink" />
                  <Badges rows={a.rows} d={d} />
                </li>
              ))}
            </ul>
          )}
          {tab === "assumed" && (
            <ul className="grid gap-2">
              {d.assumptions.map((a, i) => (
                <li key={i} className="grid gap-1 rounded-[14px] border-l-[3px] bg-paper py-2 pl-3 pr-2" style={{ borderColor: TONE.assumed.dot }}>
                  <div className="flex items-start gap-2">
                    <span className="min-w-0 flex-1 grid gap-0.5">{a.about && <b className="font-semibold text-ink">{a.about}</b>}<Clamp text={a.assumed} /></span>
                    {d.ask ? <button type="button" onClick={() => window.dispatchEvent(new CustomEvent(STUDIO_SAY, { detail: changeWords(a.about) }))} title={a.change || "Tell the Studio what to change"}
                      className={CHANGE} style={{ borderColor: TONE.assumed.dot, color: TONE.assumed.ink }}>Change it</button>
                      : d.changeHref && <a href={`${d.changeHref}&ask=${encodeURIComponent(changeWords(a.about))}`} title={a.change || "Tell the Studio what to change"} className={`${CHANGE} inline-flex items-center`} style={{ borderColor: TONE.assumed.dot, color: TONE.assumed.ink }}>Change it</a>}
                  </div>
                  <Badges rows={a.rows} d={d} />
                </li>
              ))}
            </ul>
          )}
          {tab === "out" && (
            <ul className="grid gap-1.5">
              {d.leftOut.map((l, i) => (
                <li key={i} className="flex items-start gap-2 rounded-[12px] bg-sunk px-3 py-2">
                  <span aria-hidden className="mt-0.5 text-ink-3"><Icon name="x" size={12} /></span>
                  <span className="min-w-0"><b className="font-semibold text-ink">{l.what}</b>{l.because && <Clamp text={l.because} className="block text-[11.5px] text-ink-3" />}</span>
                </li>
              ))}
            </ul>
          )}
          {tab === "budget" && d.budget && (
            <div className="grid gap-2 rounded-[14px] bg-paper border border-line p-3">
              <div className="flex items-baseline justify-between gap-2"><span className="text-ink-3">Jobs{d.budget.sofar ? " so far" : ""}</span><b className="text-[15px] tabular-nums text-ink">{d.budget.total}</b></div>
              <Reveal aria-hidden className="h-2.5 rounded-full bg-sunk overflow-hidden"><div className="grow-x h-full rounded-full" style={{ width: `${Math.min(100, Math.round(d.budget.share * 100))}%`, background: d.budget.over ? "var(--color-disputed)" : "var(--color-verified)" }} /></Reveal>
              <p className="text-[12px]" style={{ color: d.budget.over ? "var(--color-disputed-deep)" : "var(--color-verified-deep)" }}>{d.budget.over ? `More than your budget of ${d.budget.budget}` : `Within your budget of ${d.budget.budget}`}</p>
            </div>
          )}
          {tab === "start" && d.start && (
            <div className="grid gap-2">
              <div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-ink">Can start now</span>{d.start.now.length ? <Badges rows={d.start.now} d={d} /> : <span className="text-ink-3">nothing yet: every job waits on another</span>}</div>
              {d.start.waits.length > 0 && <ul className="grid gap-1">{d.start.waits.map((w) => <li key={w.seq} className="flex flex-wrap items-center gap-1.5"><Badge seq={w.seq} d={d} /><span className="text-ink-3">waits on</span><Badges rows={w.after} d={d} /></li>)}</ul>}
            </div>
          )}
        </div>
      </div>
    </details>
    </div>
  );
}
