"use client";
// The rail's credits ring and its peek (design/09-ai.md): what is left this month, what used it, what things cost.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { PlanBadge } from "./PlanBadge";
import { usePeek, PeekPanel } from "./Peek";
import { BorderBeam } from "./Fx";

const fmt = (n: number) => n.toLocaleString("en-GB");
const creditWords = (n: number) => (n ? `${n} credit${n === 1 ? "" : "s"}` : "free");
const DID: Record<string, [string, string]> = { answer: ["question asked", "questions asked"], decompose: ["idea broken into jobs", "ideas broken into jobs"], visibility: ["SEO scan", "SEO scans"], draft: ["job draft written", "job drafts written"], search: ["search", "searches"], suggestion: ["suggestion", "suggestions"], ai_work: ["Pantara AI job done", "Pantara AI jobs done"] };
export const didWords = (kind: string, times: number) => { const w = DID[kind]; return w ? `${times} ${times === 1 ? w[0] : w[1]}` : `${times} × ${kind}`; };

/** One honest line from this month's real figures; no price or date is guessed. */
export function creditInsight(left: number, monthly: number, used: number, once = 0): string {
  if (monthly <= 0) return once > 0 ? `Free's ${fmt(once)} credits come once, to try; Operator and House add credits every month.` : "This plan has no monthly credits; buy some when you need them.";
  if (left <= 0) return "The pool is empty. Buy credits to keep asking, drafting and scanning.";
  if (left / monthly < 0.2) return `Only ${fmt(left)} left. A top-up keeps you moving.`;
  if (used <= 0) return "Untouched this month: the whole pool is yours.";
  return `${Math.round((Math.min(used, monthly) / monthly) * 100)}% of this month's pool is spent so far.`;
}

/** Filled dots of `n` for the share left; a pool with anything left never reads as empty. */
export function creditDots(left: number, monthly: number, n = 20): number {
  if (monthly <= 0 || left <= 0) return 0;
  return Math.max(1, Math.min(n, Math.round((left / monthly) * n)));
}

/** One line on the top plan's monthly credits, from the plan rows; null when there is no plan to name. */
export function perkLine(perk: { name: string; monthly: number } | null, monthly: number, plan: string, top: boolean): string | null {
  if (!perk || perk.monthly <= 0) return null;
  if (top) return `${perk.name} gives you ${fmt(perk.monthly)} credits every month.`;
  return `${perk.name} gives ${fmt(perk.monthly)} credits every month${monthly > 0 ? `; ${plan} gives ${fmt(monthly)}` : ""}.`;
}

/** A small house in House's purple: its outline draws itself in once, then its door breathes (stroke and opacity only; user 2026-11-24). */
function HouseMark() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden className="shrink-0">
      <rect x="2" y="2" width="40" height="40" rx="12" fill="color-mix(in srgb, var(--color-d-fe) 14%, transparent)" />
      <path d="M10 22 22 11l12 11" fill="none" stroke="var(--color-d-fe)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="house-draw" />
      <path d="M13 20v13h18V20" fill="none" stroke="var(--color-d-fe)" strokeWidth="2.4" strokeLinejoin="round" pathLength={1} className="house-draw" style={{ animationDelay: "180ms" }} />
      <rect x="19.5" y="25" width="5" height="8" rx="1.5" fill="var(--color-d-fe)" className="house-glow" />
    </svg>
  );
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 0→1 on an ease-out from mount; already 1 under reduced motion. */
function useFill() {
  const [t, setT] = useState(() => (reduced() ? 1 : 0));
  useEffect(() => {
    if (t === 1) return;
    let raf = 0; const t0 = performance.now();
    // one smooth pass (user 2026-11-24): an ease-out over 1.1s, and nothing else animating the same ring
    const tick = (now: number) => { const k = Math.min(1, (now - t0) / 1100); setT(1 - (1 - k) ** 4); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return t;
}

/** The number shown counts to `left` when it changes, and a spend shows its "−N" for a moment (client 2026-11-04). */
function useCountdown(left: number) {
  const [shown, setShown] = useState(left);
  const [spent, setSpent] = useState<number | null>(null);
  const at = useRef(left);
  useEffect(() => {
    const from = at.current, drop = from - left;
    if (!drop) return;
    let raf = 0; const t0 = performance.now(), calm = reduced();
    const tick = (now: number) => { const k = calm ? 1 : Math.min(1, (now - t0) / 700); at.current = Math.round(from - drop * (1 - (1 - k) ** 3)); setShown(at.current); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    const on = setTimeout(() => setSpent(drop > 0 ? drop : null)), off = drop > 0 ? setTimeout(() => setSpent(null), 1600) : undefined;
    return () => { cancelAnimationFrame(raf); clearTimeout(on); clearTimeout(off); };
  }, [left]);
  return { shown, spent };
}

type Props = { left: number; monthly: number; /** credits the plan gives once in a company's life (Free's 50) */ once?: number; plan: string; used: number; kinds: { kind: string; n: number; times: number }[]; top: boolean; turn: number; cut: number; work?: number; paid?: boolean; perk?: { name: string; monthly: number } | null; house?: boolean; code?: string; name: string | null; email: string };
const short = (n: number) => (n > 9999 ? `${Math.floor(n / 1000)}k` : n > 999 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n));

/** A ring of the share left, its stroke a gradient: green while there is plenty, amber when low. */
function Ring({ share, low, size, stroke, id, driven = false }: { share: number; low: boolean; size: number; stroke: number; id: string; /** the caller animates the share itself: no transition on top of it */ driven?: boolean }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const [a, b] = low ? ["var(--color-delivered)", "var(--color-disputed)"] : ["var(--color-verified)", "var(--color-brand)"];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="absolute inset-0 -rotate-90">
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * share} ${c}`} className={driven ? "" : "transition-[stroke-dasharray] duration-700 ease-out motion-reduce:transition-none"} />
    </svg>
  );
}

/** Share of this month's pool still unspent; bought credits above the pool never hide what the month has used. */
export function poolShare(left: number, monthly: number, used: number): number {
  return monthly > 0 ? Math.max(0, Math.min(1, Math.min(left, monthly - used) / monthly)) : 0;
}

export function CreditsRing(p: Props) {
  const share = poolShare(p.left, p.monthly, p.used); const low = p.monthly > 0 && p.left / p.monthly < 0.2;
  const { open, bottom, anchor, panel, toggle, hover, show } = usePeek();
  const { shown, spent } = useCountdown(p.left);
  return (
    <div ref={anchor} {...hover}>
      <button type="button" onClick={toggle} aria-expanded={open} aria-controls="credits-peek" aria-label={`${fmt(p.left)} credits left${p.monthly > 0 ? ` of ${fmt(p.monthly)} this month` : ""}${low ? ", low" : ""}`}
        className={`flex flex-col items-center gap-0.5 w-14 py-1.5 rounded-[14px] text-ink-3 hover:text-ink hover:bg-sunk transition-[transform,background-color] motion-reduce:transition-none ${open ? "bg-sunk text-ink scale-105" : ""}`}>
        <span className="relative grid place-items-center w-10 h-10">
          <Ring share={share} low={low} size={40} stroke={3.5} id="credits-rail-grad" />
          <span className="text-[11px] font-bold text-ink tabular-nums">{short(shown)}</span>
          {spent !== null && <span aria-hidden className="credit-spent absolute -top-2 -right-3 rounded-full bg-brand-soft px-1.5 font-mono text-[10px] font-bold text-brand-hi">−{short(spent)}</span>}
        </span>
        <span className={`text-[10px] font-semibold ${low ? "text-delivered-deep" : ""}`}>{low ? "Low" : "Credits"}</span>
      </button>
      <PeekPanel id="credits-peek" label="Your credits" open={open} bottom={bottom} panelRef={panel} hover={hover} width={340}>
        {/* a link followed closes the peek, so it does not stay over the page it opened */}
        <div onClick={(e) => { if ((e.target as HTMLElement).closest("a")) show(false); }}><Card {...p} share={share} low={low} /></div>
      </PeekPanel>
    </div>
  );
}

function Card({ left, monthly, once = 0, plan, used, kinds, top, perk = null, code, name, email, share, low }: Props & { share: number; low: boolean }) {
  const t = useFill(); const who = name ?? email;
  // each bar is its share of the plan's monthly pool (or of all credits held when the plan grants none), never of the biggest line
  const pool = Math.max(1, monthly > 0 ? monthly : used + left);
  return (
    <div className="grid">
      <Link href="/settings" className="relative flex items-center gap-3 px-4 pt-4 pb-3 hover:bg-sunk">
        {code === "house" && <BorderBeam />}
        <span aria-hidden className="grid place-items-center w-9 h-9 rounded-full bg-brand-deep text-oink text-[14px] font-bold uppercase">{who.slice(0, 1)}</span>
        <span className="min-w-0 flex-1 text-[12.5px] leading-[1.35]"><b className="block text-ink font-semibold truncate">{who}</b><span className="block text-ink-3 truncate">Your account</span></span>
        {code ? <PlanBadge code={code} name={plan} /> : <span className="shrink-0 rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-ink-2">{plan}</span>}
      </Link>
      <div className="mx-3 rounded-[16px] p-4 grid grid-cols-[auto_minmax(0,1fr)] gap-4 items-center" style={{ background: low ? "var(--color-delivered-room)" : "var(--color-verified-room)" }}>
        <span className="relative grid place-items-center w-[92px] h-[92px]">
          <Ring share={share * t} low={low} size={92} stroke={9} id="credits-peek-grad" driven />
          <span className="font-display font-[800] text-[20px] tracking-[-0.03em] text-ink tabular-nums">{Math.round(share * 100 * t)}%</span>
        </span>
        <span className="grid gap-1 min-w-0">
          <span className="font-display font-[800] text-[38px] leading-none tracking-[-0.035em] text-ink tabular-nums">{fmt(Math.round(left * t))}</span>
          <span className="text-[12px] text-ink-2">credits left{monthly > 0 && (left > monthly ? <> · <b className="font-semibold text-ink tabular-nums">{fmt(monthly)}</b> a month</> : <> of <b className="font-semibold text-ink tabular-nums">{fmt(monthly)}</b> this month</>)}</span>
          <span className="text-[12px] text-ink leading-snug">{creditInsight(left, monthly, used, once)}</span>
        </span>
      </div>
      {perkLine(perk, monthly, plan, top) && (
        <div className="mx-4 mt-3 flex items-center gap-3 text-[12.5px] text-ink-2 leading-snug"><HouseMark /><span>{perkLine(perk, monthly, plan, top)}</span></div>
      )}
      <div className="px-4 pt-4 grid gap-2">
        <h3 className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-ink-3">This month{used > 0 && <span className="normal-case tracking-normal font-semibold text-ink-2"> · {fmt(used)} used</span>}</h3>
        {kinds.length === 0 ? <p className="text-[12.5px] text-ink-3">Nothing used yet.</p> : (
          <ul aria-label="What used credits this month" className="grid gap-2 max-h-40 overflow-y-auto overscroll-contain [scrollbar-width:thin] pr-1">
            {kinds.map((k) => (
              <li key={k.kind} className="grid gap-1">
                <span className="flex items-center justify-between gap-2 text-[12.5px]"><span className="text-ink truncate">{didWords(k.kind, k.times)}</span><span className="text-ink-2 tabular-nums shrink-0"><b className="font-semibold text-ink">{fmt(k.n)}</b> credit{k.n === 1 ? "" : "s"}</span></span>
                <span className="h-1.5 rounded-full bg-sunk overflow-hidden"><span className="block h-full rounded-full bg-brand transition-[width] duration-700 ease-out motion-reduce:transition-none" style={{ width: `${k.n > 0 ? Math.max(2, Math.min(100, (k.n / pool) * 100)) * t : 0}%` }} /></span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="p-4 grid grid-cols-2 gap-2">
        <Link href="/premium#credits" className="btn-depth btn-dark h-10 rounded-full bg-ink text-paper text-[13px] font-semibold grid place-items-center">Buy credits</Link>
        {top ? <Link href="/premium" aria-label={`Your plan: ${plan}. See what it includes`} className="btn-depth h-10 rounded-full border border-line bg-surface text-[13px] font-semibold text-ink inline-flex items-center justify-center gap-1.5 hover:border-ink/30 hover:bg-sunk"><Icon name="crown" size={15} />{plan}</Link>
          : <Link href="/premium" className="btn-depth h-10 rounded-full bg-brand text-[#1b1420] text-[13px] font-bold inline-flex items-center justify-center gap-1.5 hover:bg-brand-hi"><Icon name="crown" size={15} />Upgrade</Link>}
      </div>
      <Link href="/help" className="flex items-center gap-2 border-t border-line px-4 py-2.5 text-[12.5px] text-ink-2 hover:bg-sunk hover:text-ink"><Icon name="help" size={14} />How credits work</Link>
    </div>
  );
}
