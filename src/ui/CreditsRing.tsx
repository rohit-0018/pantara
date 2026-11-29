"use client";
// The rail's credits ring and its peek (design/09-ai.md): what is left this month, what used it, what things cost.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { PlanBadge } from "./PlanBadge";
import { usePeek, PeekPanel } from "./Peek";

const fmt = (n: number) => n.toLocaleString("en-GB");
const creditWords = (n: number) => (n ? `${n} credit${n === 1 ? "" : "s"}` : "free");
const DID: Record<string, [string, string]> = { answer: ["question asked", "questions asked"], decompose: ["idea broken into jobs", "ideas broken into jobs"], visibility: ["SEO scan", "SEO scans"], draft: ["job draft written", "job drafts written"], search: ["search", "searches"], suggestion: ["suggestion", "suggestions"], ai_work: ["Pantara AI job done", "Pantara AI jobs done"] };
export const didWords = (kind: string, times: number) => { const w = DID[kind]; return w ? `${times} ${times === 1 ? w[0] : w[1]}` : `${times} × ${kind}`; };

/** One honest line from this month's real figures; no price or date is guessed. It says the month's grant once, so nothing else on the
 *  card repeats it (user 2026-11-25: "clean up the words"). */
export function creditInsight(left: number, monthly: number, used: number, once = 0): string {
  if (monthly <= 0) return once > 0 ? `Your ${fmt(once)} trial credits come once. Operator and House add credits every month.` : "This plan adds no credits each month. Buy some when you need them.";
  if (left <= 0) return "None left this month. Buy credits to keep asking, drafting and scanning.";
  if (left / monthly < 0.2) return `Only ${fmt(left)} left. A top-up keeps you going.`;
  if (used <= 0) return `None of this month's ${fmt(monthly)} used yet.`;
  return `${fmt(Math.min(used, monthly))} of this month's ${fmt(monthly)} used.`;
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

/** House's mark as its badge draws it (globals .house-badge): the crown on House's soft violet (Kirill 2026-11-27: one scheme for House,
 *  one for Operator). It replaced a drawn house that read as a smoking pipe (user 2026-11-25). */
function HouseMark() {
  return <span aria-hidden className="house-badge grid place-items-center size-9 shrink-0 rounded-[10px]"><Icon name="crown" size={17} /></span>;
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

/** A ring of the share left in the credits' one colour, persimmon (Kirill 2026-11-26: one colourway for credits), the disputed red when low.
 *  Flat: no gradient (2026-11-23). */
function Ring({ share, low, size, stroke, driven = false }: { share: number; low: boolean; size: number; stroke: number; /** the caller animates the share itself: no transition on top of it */ driven?: boolean }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="absolute inset-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={low ? "var(--color-disputed)" : "var(--color-brand)"} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * share} ${c}`} className={driven ? "" : "transition-[stroke-dasharray] duration-700 ease-out motion-reduce:transition-none"} />
    </svg>
  );
}

/** The ring's words: "of N this month" only while what is left fits in the month; bought or granted credits on top read as their own
 *  (live Studio test 2026-11-30: "9,996 credits left of 5,000 this month"; client call 2026-11-24, 48:30: "This is not maths"). */
export function ringLabel(left: number, monthly: number, low: boolean): string {
  const of = monthly <= 0 ? "" : left <= monthly ? ` of ${fmt(monthly)} this month` : `: ${fmt(monthly)} each month and ${fmt(left - monthly)} more you have`;
  return `${fmt(left)} credits left${of}${low ? ", low" : ""}`;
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
      <button type="button" onClick={toggle} aria-expanded={open} aria-controls="credits-peek" aria-label={ringLabel(p.left, p.monthly, low)}
        className={`flex flex-col items-center gap-0.5 w-14 py-1.5 rounded-[14px] text-ink-3 hover:text-ink hover:bg-sunk transition-[transform,background-color] motion-reduce:transition-none ${open ? "bg-sunk text-ink scale-105" : ""}`}>
        <span className="relative grid place-items-center w-10 h-10">
          <Ring share={share} low={low} size={40} stroke={3.5} />
          <span className="text-[11px] font-bold text-ink tabular-nums">{short(shown)}</span>
          {spent !== null && <span aria-hidden className="credit-spent absolute -top-2 -right-3 rounded-full bg-brand-soft px-1.5 tabular-nums text-[10px] font-bold text-brand-ink">−{short(spent)}</span>}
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
        <span aria-hidden className="grid place-items-center w-9 h-9 rounded-full bg-sunk border border-line text-ink text-[14px] font-bold uppercase">{who.slice(0, 1)}</span>
        <span className="min-w-0 flex-1 text-[12.5px] leading-[1.35]"><b className="block text-ink font-semibold truncate">{who}</b>{name && <span className="block text-ink-3 truncate">{email}</span>}</span>
        {code ? <PlanBadge code={code} name={plan} /> : <span className="shrink-0 rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-ink-2">{plan}</span>}
      </Link>
      <div className={`mx-3 rounded-[16px] p-4 grid grid-cols-[auto_minmax(0,1fr)] gap-4 items-center ${low ? "bg-delivered-room" : "bg-sunk"}`}>
        <span className="relative grid place-items-center w-[92px] h-[92px]">
          <Ring share={share * t} low={low} size={92} stroke={9} driven />
          <span className="font-display font-[800] text-[20px] tracking-[-0.03em] text-ink tabular-nums">{Math.round(share * 100 * t)}%</span>
        </span>
        <span className="grid gap-1 min-w-0">
          <span className="flex items-baseline gap-1.5"><b className="font-display font-[800] text-[38px] leading-none tracking-[-0.035em] text-ink tabular-nums">{fmt(Math.round(left * t))}</b><span className="text-[12px] font-semibold text-ink-2">left</span></span>
          <span className="text-[12px] text-ink leading-snug">{creditInsight(left, monthly, used, once)}</span>
        </span>
      </div>
      {!top && perkLine(perk, monthly, plan, top) && (
        <Link href="/premium#plan-house" className="house-room mx-3 mt-3 rounded-[14px] px-3 py-2.5 flex items-center gap-3 text-[12.5px] text-ink leading-snug"><HouseMark /><span>{perkLine(perk, monthly, plan, top)}</span></Link>
      )}
      <div className="px-4 pt-4 grid gap-2">
        <h3 className="flex items-baseline justify-between gap-2 text-[12px] font-semibold text-ink-3"><span>Used this month</span>{used > 0 && <span className="text-ink-2 tabular-nums">{fmt(used)} credits</span>}</h3>
        {kinds.length === 0 ? <p className="text-[12.5px] text-ink-3">Nothing yet.</p> : (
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
        {/* the top plan's button is drawn in that plan's scheme with its mark; Upgrade is the brand's, with no crown (the crown is House's) */}
        {top ? <Link href="/premium" aria-label={`Your plan: ${plan}. See what it includes`} className={`btn-depth h-10 rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 ${code === "house" ? "house-badge hover:bg-[var(--house-accent-hi)]" : code === "operator" ? "op-badge hover:bg-[var(--op-accent-hi)]" : "border border-line bg-surface text-ink hover:bg-sunk"}`}>{code === "house" && <Icon name="crown" size={15} />}{plan} plan</Link>
          : <Link href="/premium" className="btn-depth h-10 rounded-full bg-brand text-[#1b1420] text-[13px] font-bold inline-flex items-center justify-center gap-1.5 hover:bg-brand-hi"><svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5" /><path d="m5 12 7-7 7 7" /></svg>Upgrade</Link>}
      </div>
      <Link href="/help" className="flex items-center gap-2 border-t border-line px-4 py-2.5 text-[12.5px] text-ink-2 hover:bg-sunk hover:text-ink"><Icon name="help" size={14} />How credits work</Link>
    </div>
  );
}
