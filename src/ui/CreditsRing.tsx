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

/** House's mark: the small house of 2026-11-04 back in House's violet (client 2026-11-30: "that same house but in purple"), fumes rising
 *  from its chimney and the door glowing; transform and opacity only. */
function HouseMark() {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden className="shrink-0 overflow-visible">
      {[0, 1, 2].map((i) => <circle key={i} cx={30.5} cy={7} r={i === 0 ? 3.2 : 2.6} fill="var(--house-accent)" className="house-fume" style={{ animationDelay: `${i * 0.85}s`, "--sway": `${i % 2 ? 3 : -3}px` } as React.CSSProperties} />)}
      <path d="M28 13.3V8h5v9.6Z" fill="var(--house-ink)" />{/* the chimney, its foot cut to the roof's slope */}
      <path d="M6 22 22 8l16 14" fill="none" stroke="var(--house-ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 20v16h24V20" fill="var(--house-room)" stroke="var(--house-ink)" strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="19" y="26" width="6" height="10" rx="1.5" fill="var(--house-accent)" className="house-glow" />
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
      <PeekPanel id="credits-peek" label="Your credits" open={open} bottom={bottom} panelRef={panel} hover={hover} width={372}>
        {/* a link followed closes the peek, so it does not stay over the page it opened */}
        <div onClick={(e) => { if ((e.target as HTMLElement).closest("a")) show(false); }}><Card {...p} share={share} low={low} /></div>
      </PeekPanel>
    </div>
  );
}

function Card({ left, monthly, once = 0, plan, used, top, perk = null, code, name, email, share, low }: Props & { share: number; low: boolean }) {
  const t = useFill(); const who = name ?? email;
  // the month's breakdown is gone (client 2026-11-30: "don't show the credits"): the ring, what is left and the two buttons, each a step larger
  return (
    <div className="grid">
      <Link href="/settings" className="relative flex items-center gap-3 px-4 pt-4 pb-3 hover:bg-sunk">
        <span aria-hidden className="grid place-items-center w-9 h-9 rounded-full bg-sunk border border-line text-ink text-[14px] font-bold uppercase">{who.slice(0, 1)}</span>
        <span className="min-w-0 flex-1 text-[12.5px] leading-[1.35]"><b className="block text-ink font-semibold truncate">{who}</b>{name && <span className="block text-ink-3 truncate">{email}</span>}</span>
        {code ? <PlanBadge code={code} name={plan} /> : <span className="shrink-0 rounded-full border border-line bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-ink-2">{plan}</span>}
      </Link>
      <div className={`mx-3 rounded-[18px] p-5 grid grid-cols-[auto_minmax(0,1fr)] gap-5 items-center ${low ? "bg-delivered-room" : "bg-sunk"}`}>
        <span className="relative grid place-items-center w-[116px] h-[116px]">
          <Ring share={share * t} low={low} size={116} stroke={11} driven />
          <span className="font-display font-[800] text-[24px] tracking-[-0.03em] text-ink tabular-nums">{Math.round(share * 100 * t)}%</span>
        </span>
        <span className="grid gap-1.5 min-w-0">
          <span className="flex items-baseline gap-1.5"><b className="font-display font-[800] text-[40px] leading-none tracking-[-0.035em] text-ink tabular-nums">{fmt(Math.round(left * t))}</b><span className="text-[13px] font-semibold text-ink-2">left</span></span>
          <span className="text-[13px] text-ink leading-snug">{creditInsight(left, monthly, used, once)}</span>
        </span>
      </div>
      {perkLine(perk, monthly, plan, top) && (
        <Link href="/premium#plan-house" className="house-room mx-3 mt-3 rounded-[14px] px-3 py-2.5 flex items-center gap-3 text-[12.5px] text-ink leading-snug"><HouseMark /><span>{perkLine(perk, monthly, plan, top)}</span></Link>
      )}
      <div className="p-4 pt-5 grid grid-cols-2 gap-2.5">
        <Link href="/premium#credits" className="btn-depth btn-dark h-12 rounded-full bg-ink text-paper text-[14px] font-semibold grid place-items-center">Buy credits</Link>
        {/* the top plan's button is drawn in that plan's scheme with its mark; Upgrade is the brand's, with no crown (the crown is House's) */}
        {top ? <Link href="/premium" aria-label={`Your plan: ${plan}. See what it includes`} className={`btn-depth h-12 rounded-full text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 ${code === "house" ? "house-badge hover:bg-[var(--house-accent-hi)]" : code === "operator" ? "op-badge hover:bg-[var(--op-accent-hi)]" : "border border-line bg-surface text-ink hover:bg-sunk"}`}>{code === "house" && <Icon name="crown" size={15} />}{plan} plan</Link>
          : <Link href="/premium" className="btn-depth h-12 rounded-full bg-brand text-[#1b1420] text-[14px] font-bold inline-flex items-center justify-center gap-1.5 hover:bg-brand-hi"><svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5" /><path d="m5 12 7-7 7 7" /></svg>Upgrade</Link>}
      </div>
      <Link href="/help" className="flex items-center gap-2 border-t border-line px-4 py-2.5 text-[12.5px] text-ink-2 hover:bg-sunk hover:text-ink"><Icon name="help" size={14} />How credits work</Link>
    </div>
  );
}
