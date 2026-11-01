"use client";
// The rail's credits ring and its hover card (design/09-ai.md).
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "./icons";

const fmt = (n: number) => n.toLocaleString("en-GB");
const creditWords = (n: number) => (n ? `${n} credit${n === 1 ? "" : "s"}` : "free");
const DID: Record<string, [string, string]> = { answer: ["question asked", "questions asked"], decompose: ["idea broken into jobs", "ideas broken into jobs"], visibility: ["SEO scan", "SEO scans"], draft: ["job draft written", "job drafts written"], search: ["search", "searches"], suggestion: ["suggestion", "suggestions"] };
export const didWords = (kind: string, times: number) => { const w = DID[kind]; return w ? `${times} ${times === 1 ? w[0] : w[1]}` : `${times} × ${kind}`; };

/** One honest line from this month's real figures; no price or date is guessed. */
export function creditInsight(left: number, monthly: number, used: number): string {
  if (monthly <= 0) return "This plan has no monthly credits; buy some when you need them.";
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

const DOTS = 20;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 0→1 on an ease-out from mount; already 1 under reduced motion. */
function useFill() {
  const [t, setT] = useState(() => (reduced() ? 1 : 0));
  useEffect(() => {
    if (t === 1) return;
    let raf = 0; const t0 = performance.now();
    const tick = (now: number) => { const k = Math.min(1, (now - t0) / 650); setT(1 - (1 - k) ** 3); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return t;
}

export function CreditsRing({ left, monthly, plan, used, kinds, top, turn, cut, name, email }: { left: number; monthly: number; plan: string; used: number; kinds: { kind: string; n: number; times: number }[]; top: boolean; turn: number; cut: number; name: string | null; email: string }) {
  const share = monthly > 0 ? Math.max(0, Math.min(1, left / monthly)) : 0; const low = share < 0.2;
  const r = 15, c = 2 * Math.PI * r;
  const [open, setOpen] = useState(false); const [bottom, setBottom] = useState(0);
  const box = useRef<HTMLDivElement>(null); const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const card = useRef<HTMLDivElement>(null);
  const place = () => { if (box.current) setBottom(window.innerHeight - box.current.getBoundingClientRect().bottom); };
  const go = (to: boolean, ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { if (to) place(); setOpen(to); }, ms);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", place); window.addEventListener("scroll", place, true);
    return () => { window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [open]);
  const color = low ? "var(--color-delivered)" : "var(--color-verified)";
  return (
    <div ref={box} className="relative" onMouseEnter={() => go(true, 120)} onMouseLeave={() => go(false, 180)} onFocus={() => go(true, 0)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget) && !card.current?.contains(e.relatedTarget as Node)) go(false, 0); }} onKeyDown={(e) => { if (e.key === "Escape" && open) { clearTimeout(timer.current); setOpen(false); } }}>
      <Link href="/premium#credits" className={`flex flex-col items-center w-14 py-1.5 rounded-[14px] hover:bg-sunk text-ink-3 hover:text-ink transition-transform motion-reduce:transition-none ${open ? "scale-105" : ""}`} aria-label={`${fmt(left)} credits left of ${fmt(monthly)} this month${low ? ", low" : ""}`} aria-describedby={open ? "credits-card" : undefined} aria-controls={open ? "credits-card" : undefined}>
        <span className="relative grid place-items-center w-9 h-9">
          <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden className="absolute inset-0 -rotate-90"><circle cx="18" cy="18" r={r} fill="none" stroke="var(--color-line)" strokeWidth="3" /><circle cx="18" cy="18" r={r} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeDasharray={`${c * share} ${c}`} /></svg>
          <span className="text-[10.5px] font-bold text-ink tabular-nums">{left > 999 ? `${Math.floor(left / 1000)}k` : left}</span>
        </span>
        <span className="text-[10px]">{low ? "low" : "credits"}</span>
      </Link>
      {open && <Card ref={card} {...{ left, monthly, plan, used, kinds, top, turn, cut, name, email, bottom, low, share, color }} />}
    </div>
  );
}

const ROW = "flex items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-[13px] text-ink-2 hover:bg-sunk hover:text-ink focus-visible:bg-sunk focus-visible:text-ink";

function Card({ ref, left, monthly, plan, used, kinds, top, turn, cut, name, email, bottom, color }: { ref: React.Ref<HTMLDivElement>; left: number; monthly: number; plan: string; used: number; kinds: { kind: string; n: number; times: number }[]; top: boolean; turn: number; cut: number; name: string | null; email: string; bottom: number; low: boolean; share: number; color: string }) {
  const t = useFill(); const [hint, setHint] = useState(false);
  const on = creditDots(left, monthly, DOTS); const who = name ?? email;
  const nav = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-nav]")]; const at = all.indexOf(document.activeElement as HTMLElement);
    e.preventDefault(); all[(at + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length]?.focus();
  };
  const item = (href: string, icon: IconName, label: string) => <Link href={href} data-nav className={ROW}><Icon name={icon} size={16} className="text-ink-3" />{label}</Link>;
  return createPortal(
    <div ref={ref} id="credits-card" role="group" aria-label="Your account and credits" onKeyDown={nav} style={{ bottom: Math.max(8, bottom) }} className="fixed left-[76px] z-[60] w-[280px] rounded-[16px] bg-surface border border-line p-2 grid gap-1.5 shadow-lg origin-bottom-left animate-[pop-in_.18s_var(--ease-out)] motion-reduce:animate-none">
      <Link href="/settings" data-nav className="flex items-center gap-3 rounded-[12px] border border-brand bg-brand-soft p-2.5 hover:bg-brand-soft focus-visible:bg-brand-soft">
        <span aria-hidden className="grid place-items-center w-9 h-9 rounded-full bg-brand-deep text-oink text-[14px] font-bold uppercase">{who.slice(0, 1)}</span>
        <span className="min-w-0 flex-1 text-[12.5px] leading-[1.35]"><b className="block text-ink font-semibold truncate">{who}</b><span className="block text-ink-3 truncate">{plan}</span></span>
        <Icon name="chevron" size={16} className="text-ink-3" />
      </Link>
      <div className="rounded-[12px] bg-sunk p-2.5 grid gap-2">
        <div className="flex items-center justify-between gap-2 text-[12.5px]">
          <span className="relative flex items-center gap-1.5 font-semibold text-ink">Credits
            <button type="button" aria-label="What credits pay for" aria-expanded={hint} aria-controls="credits-hint" onClick={() => setHint((h) => !h)} onMouseEnter={() => setHint(true)} onMouseLeave={() => setHint(false)} onBlur={() => setHint(false)} className="text-ink-3 hover:text-ink rounded-full"><Icon name="help" size={14} /></button>
            {hint && <span id="credits-hint" role="tooltip" className="absolute left-0 top-full mt-1.5 z-10 w-[220px] rounded-[10px] bg-brand-deep text-oink p-2 text-[11.5px] font-normal leading-[1.4] shadow-lg">{`One pool pays for the Assistant, Studio and SEO scans. A Studio message costs ${creditWords(turn)}; breaking an idea into priced jobs costs ${creditWords(cut)}.`}</span>}
          </span>
          <Link href="/premium#credits" data-nav className="flex items-center gap-0.5 text-ink-2 hover:text-ink tabular-nums rounded"><b className="text-ink">{fmt(Math.round(left * t))}</b> left<Icon name="chevron" size={14} /></Link>
        </div>
        <div role="progressbar" aria-label="Credits left this month" aria-valuemin={0} aria-valuemax={monthly} aria-valuenow={left} className="flex gap-[3px]">
          {Array.from({ length: DOTS }, (_, i) => <span key={i} className="h-2 flex-1 rounded-full bg-line"><span className="block h-full w-full rounded-full" style={{ background: color, opacity: i < on ? 1 : 0, transform: i < on ? "none" : "scale(.3)", transition: reduced() ? "none" : `transform .25s var(--ease-out) ${i * 22}ms, opacity .25s var(--ease-out) ${i * 22}ms` }} /></span>)}
        </div>
        <p className="text-[12.5px] text-ink leading-[1.45]">{creditInsight(left, monthly, used)}{used > 0 && <span className="text-ink-2"> <b className="font-semibold text-ink tabular-nums">{fmt(used)}</b> used of {fmt(monthly)}.</span>}</p>
        {kinds.length > 0 && <ul aria-label="What used credits this month" className="grid gap-1 border-t border-line pt-2">{kinds.map((k) => <li key={k.kind} className="flex items-center justify-between gap-2 text-[12.5px]"><span className="text-ink truncate">{didWords(k.kind, k.times)}</span><span className="text-ink-2 tabular-nums shrink-0"><b className="font-semibold text-ink">{fmt(k.n)}</b> credit{k.n === 1 ? "" : "s"}</span></li>)}</ul>}
        <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
          <span className="flex items-center gap-2 text-[13px] font-semibold text-ink"><Icon name="crown" size={16} className="text-brand" />Go Premium</span>
          {top ? <span className="rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-semibold text-ink-2">{plan}</span> : <Link href="/premium" data-nav className="rounded-full bg-brand text-ink px-3.5 py-1 text-[12.5px] font-bold hover:bg-brand-hi focus-visible:bg-brand-hi">Upgrade</Link>}
        </div>
      </div>
      <nav aria-label="Account" className="grid">
        {item("/help", "help", "Help")}
      </nav>
    </div>,
    document.body,
  );
}
