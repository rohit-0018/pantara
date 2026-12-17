"use client";
// How full the model's memory is for the next turn, in every Studio chat (user 2026-11-29; client call 2026-11-24, 01:01:31: "can the user
// see it?"): a small ring by the composer, its share in words on hover and for screen readers, amber past 70% and red past 90%, with the
// way out said once it is nearly full. An estimate from context.ts (about four characters a token), the same sum the server sends.
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ContextMeter, ContextPart } from "../context";
import { Reveal } from "@/ui/motion";

/** The credits in the same meter (Checklist 33: "one credit meter replaces asking for credits on every message"): what is left this month and
 *  what a message costs, said once here instead of beside every message. `turn` 0: free, or the company's own key pays. */
export type MeterCredits = { left: number; turn: number };
/** Pure: the credits line under the meter's figures. */
export function creditsLine(c: MeterCredits): string {
  const left = `${c.left.toLocaleString("en-GB")} credit${c.left === 1 ? "" : "s"} left this month`;
  return c.turn ? `${left} · a message costs ${c.turn} credit${c.turn === 1 ? "" : "s"}, nothing when it cannot answer` : `${left} · messages here are free`;
}

const k = (n: number) => (n >= 999_500 ? `${+(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));

export type RingState = { open: boolean; held: boolean };
export type RingEvent = "enter" | "leave" | "focus" | "blur" | "tap" | "escape" | "away";
/** Pure: the parts open on hover and on focus; a tap holds them open (touch) or lets them go; Escape, blur or a press elsewhere closes them. */
export function ringNext(s: RingState, e: RingEvent): RingState {
  if (e === "enter" || e === "focus") return { open: true, held: s.held };
  if (e === "leave") return s.held ? s : { open: false, held: false };
  if (e === "tap") return s.open && s.held ? { open: false, held: false } : { open: true, held: true };
  return { open: false, held: false };
}

const PART: Record<ContextPart["key"], { name: string; hue: string }> = {
  instructions: { name: "Pantara AI's instructions", hue: "var(--color-d-it)" },
  messages: { name: "Recent messages", hue: "var(--color-brand)" },
  earlier: { name: "Earlier messages, summarised", hue: "var(--color-d-pr)" },
  pieces: { name: "Pieces made", hue: "var(--color-d-cm)" },
  scope: { name: "Project & plan", hue: "var(--color-d-fe)" },
  files: { name: "Your files", hue: "var(--color-d-ds)" },
};
const moodOf = (s: number) => (s >= 0.85 ? { word: "Nearly full", room: "bg-delivered-room", hue: "var(--color-disputed)" } : s >= 0.6 ? { word: "Filling up", room: "bg-sunk", hue: "#b7791f" } : { word: "Plenty of room", room: "bg-sunk", hue: "var(--color-brand)" });

/** What fills the next turn, drawn like the rail's credits card: one ring, one figure, one bar of parts (client chat 2026-12-02). As it opens
 *  the ring sweeps round, the parts grow in turn and their rows fade in after them (ui/motion Reveal). */
export function ContextParts({ meter, modelLabel, credits }: { meter: ContextMeter; modelLabel?: string; credits?: MeterCredits | null }) {
  const pct = Math.round(meter.share * 100), mood = moodOf(meter.share);
  const parts = (meter.parts ?? []).filter((x) => x.tokens > 0).sort((a, b) => b.tokens - a.tokens);
  const size = 52, stroke = 6, r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <Reveal className="grid gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <b className="text-[12.5px] font-semibold text-ink">Pantara AI context</b>
        {meter.model && <span title={meter.model} className="truncate rounded-full border border-line bg-paper px-2 py-0.5 text-[10.5px] font-semibold text-ink-2">{modelLabel ?? meter.model}</span>}
      </div>
      <div className={`rounded-[14px] p-3 grid grid-cols-[auto_minmax(0,1fr)] gap-3 items-center ${mood.room}`}>
        <span className="relative grid place-items-center shrink-0" style={{ width: size, height: size }}>
          <svg aria-hidden width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90">
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
            <circle className="ring-draw" cx={size / 2} cy={size / 2} r={r} fill="none" stroke={mood.hue} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * Math.max(0.02, Math.min(1, meter.share))} ${c}`} />
          </svg>
          <span className="font-display font-[800] text-[13px] tracking-[-0.02em] text-ink tabular-nums">{pct}%</span>
        </span>
        <span className="grid gap-1 min-w-0">
          <span className="flex flex-wrap items-baseline gap-x-1.5"><b className="whitespace-nowrap font-display font-[800] text-[22px] leading-none tracking-[-0.03em] text-ink tabular-nums">{k(meter.used)}</b><span className="whitespace-nowrap text-[11.5px] font-semibold text-ink-2">of {k(meter.window)} tokens</span></span>
          <span className="text-[12px] font-semibold text-ink">{mood.word}</span>
        </span>
      </div>
      {parts.length > 0 && (
        <div className="grid gap-2">
          <div aria-hidden className="flex h-2 overflow-hidden rounded-full bg-line gap-[2px]">
            {parts.map((x, i) => <span key={x.key} style={{ flexGrow: x.tokens, background: PART[x.key].hue, "--i": i } as React.CSSProperties} className="grow-x min-w-[4px]" />)}
          </div>
          <ul className="grid gap-1 text-[12px]">
            {parts.map((x, i) => (
              <li key={x.key} className="fade-in flex items-center gap-2 min-w-0" style={{ "--i": i } as React.CSSProperties}>
                <span aria-hidden className="h-2 w-[5px] shrink-0 rounded-[2px]" style={{ background: PART[x.key].hue }} />
                <span className="truncate text-ink-2">{PART[x.key].name}</span>
                <span className="ml-auto whitespace-nowrap tabular-nums font-semibold text-ink">{k(x.tokens)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {credits && <p className={`rounded-[10px] px-2.5 py-1.5 text-[12px] font-semibold ${credits.left < Math.max(1, credits.turn) * 5 ? "bg-delivered-room text-disputed-deep" : "bg-sunk text-ink-2"}`}>{creditsLine(credits)}</p>}
      {meter.share >= 0.85
        ? <p className="rounded-[10px] bg-delivered-room px-2.5 py-1.5 text-[12px] font-semibold text-disputed-deep">Start a new conversation to keep answers sharp.</p>
        : meter.earlier > 0 && <p className="text-[11.5px] text-ink-3">{meter.earlier} older message{meter.earlier === 1 ? "" : "s"} kept as a summary.</p>}
    </Reveal>
  );
}

export function ContextRing({ meter, modelLabel, words, credits }: { meter: ContextMeter; modelLabel?: string; /** the share said in words beside the ring on wide screens */ words?: boolean; credits?: MeterCredits | null }) {
  const p = Math.max(0.02, Math.min(1, meter.share));
  const pct = Math.round(meter.share * 100);
  const tone = meter.share >= 0.9 ? "text-disputed-deep" : meter.share >= 0.7 ? "text-[#b7791f]" : "text-ink-3";
  const said = `About ${pct}% of Pantara AI's context used (${k(meter.used)} of ${k(meter.window)} tokens)${meter.earlier ? `; ${meter.earlier} older message${meter.earlier === 1 ? " is" : "s are"} kept as a short digest` : ""}.${meter.share >= 0.85 ? " Nearly full: start a new conversation to keep answers sharp." : ""}`;
  const label = credits ? `${said} ${creditsLine(credits)}.` : said;
  const r = 7, c = 2 * Math.PI * r;
  const [s, setS] = useState<RingState>({ open: false, held: false });
  const [at, setAt] = useState<{ right: number; bottom: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null), pop = useRef<HTMLDivElement>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const tip = useId();
  const on = (e: RingEvent) => { clearTimeout(timer.current); setS((x) => ringNext(x, e)); };
  const leave = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setS((x) => ringNext(x, "leave")), 200); }; // time to reach the parts
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!s.open) return;
    // drawn in a portal above the ring, so the composer's box never clips it
    const place = () => { const b = btn.current?.getBoundingClientRect(), f = btn.current?.closest("form")?.getBoundingClientRect(); if (b) setAt({ right: Math.max(8, window.innerWidth - (f?.right ?? b.right)), bottom: window.innerHeight - Math.min(b.top, f?.top ?? b.top) + 8 }); }; // above the composer, its right edges lined up (owner 2026-12-05)
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") on("escape"); };
    const away = (e: PointerEvent) => { const t = e.target as Node; if (!btn.current?.contains(t) && !pop.current?.contains(t)) on("away"); };
    place();
    window.addEventListener("keydown", esc); window.addEventListener("pointerdown", away); window.addEventListener("resize", place); window.addEventListener("scroll", place, true);
    return () => { window.removeEventListener("keydown", esc); window.removeEventListener("pointerdown", away); window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [s.open]);
  return (
    <>
      <button ref={btn} type="button" aria-label={label} aria-describedby={s.open ? tip : undefined}
        onMouseEnter={() => on("enter")} onMouseLeave={leave} onFocus={() => on("focus")} onBlur={() => on("blur")} onClick={() => on("tap")}
        className={`sc-ring tap-44 pointer-coarse:px-3 justify-center inline-flex items-center gap-1 rounded-full px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${tone}`}>
        <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" className="-rotate-90">
          <circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.25" />
          <circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ transition: "stroke-dashoffset 400ms ease" }} />
        </svg>
        {/* the share always in words: a bare ring read as a spinner (UX walk 2026-12-08) */}
        <span aria-hidden className="text-[11.5px] font-semibold tabular-nums">{Math.max(1, pct)}%</span>
        {words && <span aria-hidden className="hidden @2xl:inline text-[12px] font-medium text-ink-2">of memory used</span>}
      </button>
      {s.open && at && createPortal(
        <div ref={pop} id={tip} role="tooltip" onMouseEnter={() => on("enter")} onMouseLeave={leave} style={{ right: at.right, bottom: at.bottom }}
          className="fixed z-[70] w-[min(264px,calc(100vw-16px))] rounded-[16px] border border-line bg-surface p-3 text-left shadow-[0_24px_60px_-20px_rgba(29,19,32,0.45)] origin-bottom-right animate-[pop-in_.16s_var(--ease-out)] motion-reduce:animate-none">
          <ContextParts meter={meter} modelLabel={modelLabel} credits={credits} />
        </div>,
        document.body)}
    </>
  );
}
