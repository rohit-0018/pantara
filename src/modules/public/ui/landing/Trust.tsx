"use client";
// What you get (client 2026-12-01; the user, 2026-12-03: "prices from work that really settled is not important, there are many other
// important factors: choices and privacy, societies, market, personal, private DM"): six things that sell an account, as cards that stack as
// the page scrolls. Each pins under the one before it, and as the next slides over it the one beneath shrinks back and tips away, so the
// stack has depth. Each card draws its point in Pantara's own look, flat colours and rounded squares, and plays again whenever its card comes
// up (and only while it is the one on top): money dropping into a lock, the switches of who sees what turning, a society's members gathering round a members-only job, a job
// taken on the market, a person's own card, and a private thread. The section ends on the way to the plans. Every size is in the page's
// scale; with reduced motion the cards stand in a column and the drawings stand still. Keeps its id (#trust) for the bar's menu.
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { animate, m, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import Image from "next/image";
import { Icon } from "@/ui/icons";
import { Cta, EASE, Eyebrow, Fill } from "./Bits";
import "./landing-d.css";

const TICK = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="size-[55%]"><path d="M5 12.5l4.5 4.5L19 7" /></svg>;
const LOCK = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-[55%]"><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
// Each drawing plays when its card is up (half of it on screen) and plays again the next time it comes up (the user, 2026-12-01:
// "animations on each of the 4 cards").
const UP = { amount: 0.5 } as const;
const IN = { hide: { opacity: 0, y: 14 }, show: (d: number) => ({ opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE, delay: d } }) };
const POP = { hide: { opacity: 0, scale: 0.4 }, show: (d: number) => ({ opacity: 1, scale: 1, transition: { type: "spring" as const, stiffness: 320, damping: 15, delay: d } }) };

/** A figure that counts up from nothing while `on`, and back to nothing when it is not, so it counts again the next time. */
function useCount(on: boolean, to: number, delay = 0, duration = 1.5) {
  const v = useMotionValue(0);
  useEffect(() => {
    if (!on) { v.set(0); return; }
    const run = animate(v, to, { duration, delay, ease: EASE });
    return () => run.stop();
  }, [on, to, delay, duration, v]);
  return v;
}
const money = (n: number) => `£${Math.round(n).toLocaleString("en-GB")}`;
/** Whether a drawing's card is the one on top of the stack. Covered cards still count as on screen (they are stuck under the top one), so
 *  without this all six drawings played at once behind each other, loops and all, and scrolling the stack stuttered (the user, 2026-12-03:
 *  "this section is lagging"). Standing in a column, every card is on top. */
const Top = createContext(true);
/** whether a drawing's card is up: half of it on screen, and not covered */
function useUp<T extends Element>() { const ref = useRef<T>(null); const top = useContext(Top); return [ref, useInView(ref, UP) && top] as const; }

/** Held money: a flat lock (the one How it works draws), on a loop while its card is up: a coin drops through the open shackle into it,
 *  the shackle snaps shut and the lock settles, then it opens for the next; the sum held counts up beside it. */
const LOOP = { duration: 2.8, repeat: Infinity, ease: "easeInOut" as const };
function Vault() {
  const [ref, on] = useUp<HTMLSpanElement>();
  const held = useTransform(useCount(on, 6500, 0.4, 1.8), money);
  return (
    <span ref={ref} className="grid gap-[calc(var(--u)*30)] justify-items-center">
      <span aria-hidden className="relative block w-[calc(var(--u)*170)] h-[calc(var(--u)*200)]">
        <m.span className="lp-vault-shackle" initial={false} animate={on ? { y: ["-26%", "-26%", "0%", "0%", "-26%"] } : { y: "-26%" }} transition={on ? { ...LOOP, times: [0, 0.44, 0.52, 0.86, 1] } : { duration: 0.3 }} />
        <m.span className="lp-vault-coin" initial={false} animate={on ? { y: ["0%", "0%", "330%", "330%", "0%"], opacity: [0, 1, 1, 0, 0] } : { opacity: 0 }} transition={on ? { ...LOOP, ease: "easeIn", times: [0, 0.1, 0.4, 0.42, 1] } : { duration: 0.2 }}>£</m.span>
        <m.span className="lp-vault-body" initial={false} animate={on ? { scale: [1, 1, 1.06, 1, 1] } : { scale: 1 }} transition={on ? { ...LOOP, times: [0, 0.52, 0.58, 0.66, 1] } : { duration: 0.2 }}><span className="lp-vault-hole" /></m.span>
      </span>
      <span className="lp-body inline-flex items-center gap-[calc(var(--u)*8)] h-[calc(var(--u)*48)] px-[calc(var(--u)*20)] rounded-full bg-sunk font-semibold text-ink"><m.b className="font-display font-[800] tabular-nums">{held}</m.b> held until you both tick</span>
    </span>
  );
}

const SEE = ["Anyone", "Members", "Only me"] as const;
/** Choice and privacy: private browsing switches on, and each part of you is set to who may see it, one choice sliding after another. */
function Privacy() {
  const [ref, on] = useUp<HTMLSpanElement>();
  const rows: [string, number][] = [["Your Trust Score", 1], ["Your record", 2], ["Your card", 0]];
  return (
    <m.span ref={ref} className="grid gap-[calc(var(--u)*12)] w-full max-w-[calc(var(--u)*420)]" initial="hide" animate={on ? "show" : "hide"}>
      <m.span variants={IN} custom={0.15} className="ld-panel flex items-center justify-between gap-[calc(var(--u)*12)] px-[calc(var(--u)*18)] h-[calc(var(--u)*62)]">
        <span className="lp-sm flex items-center gap-[calc(var(--u)*10)] font-semibold text-ink"><span className="grid place-items-center size-[calc(var(--u)*34)] rounded-[calc(var(--u)*10)] bg-ink text-paper"><Icon name="eye-off" size={16} /></span>Browse privately</span>
        <span aria-hidden className="ld-switch" data-on={on || undefined} />
      </m.span>
      {rows.map(([label, pick], i) => (
        <m.span key={label} variants={IN} custom={0.4 + i * 0.22} className="ld-panel grid gap-[calc(var(--u)*10)] p-[calc(var(--u)*14)]">
          <span className="lp-sm font-semibold text-ink">{label}</span>
          <span aria-hidden className="ld-seg">
            {SEE.map((s, k) => <span key={s} data-on={(on ? k === pick : k === 0) || undefined} style={{ "--d": `${0.9 + i * 0.35}s` } as React.CSSProperties}>{s}</span>)}
          </span>
        </m.span>
      ))}
    </m.span>
  );
}

// the people in the pictures are placeholders (the user, 2026-12-03: "use placeholder real photos"): free Unsplash portraits in
// public/landing/people, to be swapped for real members'
const FACE = (n: number) => `/landing/people/p${n}.jpg`;
const MEMBERS = [1, 2, 4, 5, 6, 7, 8, 10];
/** Societies: the members of one gather into its room, then a job posted inside it, seen only by them, slides in. */
function Society() {
  const [ref, on] = useUp<HTMLSpanElement>();
  return (
    <m.span ref={ref} className="ld-panel grid gap-[calc(var(--u)*16)] p-[calc(var(--u)*20)] w-full max-w-[calc(var(--u)*420)]" initial="hide" animate={on ? "show" : "hide"}>
      <span className="flex items-center justify-between gap-[calc(var(--u)*10)]">
        <span className="grid"><span className="lp-sm font-semibold text-ink">Audit society</span><span className="lp-xs text-ink-3">Companies that audit contracts</span></span>
        <span className="grid place-items-center size-[calc(var(--u)*38)] rounded-[calc(var(--u)*12)] text-white" style={{ background: "var(--color-d-rs)" }}><Icon name="people" size={18} /></span>
      </span>
      <span className="grid grid-cols-4 gap-[calc(var(--u)*10)]">
        {MEMBERS.map((n, i) => <m.span key={n} variants={POP} custom={0.2 + i * 0.09} className="ld-member"><Image src={FACE(n)} alt="" fill sizes="96px" className="object-cover" /></m.span>)}
      </span>
      <m.span variants={IN} custom={1.2} className="flex items-center gap-[calc(var(--u)*10)] rounded-[calc(var(--u)*14)] bg-sunk px-[calc(var(--u)*14)] py-[calc(var(--u)*12)]">
        <span className="grid place-items-center size-[calc(var(--u)*30)] shrink-0 rounded-[calc(var(--u)*9)] bg-ink text-paper">{LOCK}</span>
        <span className="grid min-w-0"><span className="lp-sm font-semibold text-ink truncate">Review the bridge contract</span><span className="lp-xs text-ink-3">Seen by members only</span></span>
      </m.span>
    </m.span>
  );
}

const JOBS: [string, string, string, string][] = [["Front End", "Landing page with a waitlist", "£1,800", "var(--color-d-fe)"], ["Security and audit", "Audit the token contract", "£6,500", "var(--color-d-sc)"], ["Growth", "Launch thread and outreach", "£900", "var(--color-d-gr)"]];
/** The market: jobs priced up front come in, and the middle one is taken. */
function Market() {
  const [ref, on] = useUp<HTMLSpanElement>();
  return (
    <m.span ref={ref} className="grid gap-[calc(var(--u)*12)] w-full max-w-[calc(var(--u)*440)]" initial="hide" animate={on ? "show" : "hide"}>
      {JOBS.map(([field, title, price, hue], i) => (
        <m.span key={title} variants={IN} custom={0.15 + i * 0.18} className="ld-panel ld-job flex items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*16)] py-[calc(var(--u)*14)]" style={{ "--h": hue } as React.CSSProperties}>
          <span className="grid gap-[calc(var(--u)*2)] min-w-0 flex-1">
            <span className="lp-xs font-semibold text-ink-3">{field}</span>
            <span className="lp-sm font-semibold text-ink truncate">{title}</span>
          </span>
          <b className="lp-body font-display font-[800] tabular-nums text-ink">{price}</b>
          {i === 1 && (
            <span className="relative grid">
              <m.span variants={{ hide: { opacity: 1 }, show: { opacity: 0, transition: { delay: 1.4, duration: 0.2 } } }} className="[grid-area:1/1] lp-xs inline-flex items-center h-[calc(var(--u)*30)] px-[calc(var(--u)*12)] rounded-full bg-brand text-[#1b1420] font-bold">Take it</m.span>
              <m.span variants={POP} custom={1.5} className="[grid-area:1/1] lp-xs inline-flex items-center gap-[calc(var(--u)*4)] h-[calc(var(--u)*30)] px-[calc(var(--u)*10)] rounded-full bg-verified text-white font-bold"><span className="grid size-[calc(var(--u)*14)]">{TICK}</span>Taken</m.span>
            </span>
          )}
        </m.span>
      ))}
    </m.span>
  );
}

/** A person's own card: a band of Pantara's squares, their picture, their line, and what they have done, counting up. */
function Person() {
  const [ref, on] = useUp<HTMLSpanElement>();
  const jobs = useTransform(useCount(on, 24, 0.6, 1.4), (n) => String(Math.round(n)));
  return (
    <m.span ref={ref} className="ld-card grid w-full max-w-[calc(var(--u)*400)] overflow-hidden" initial="hide" animate={on ? "show" : "hide"}>
      <span aria-hidden className="ld-band">{[[8, 34], [24, 62], [40, 26], [58, 60], [74, 30], [90, 56]].map(([x, y], i) => <m.i key={i} variants={POP} custom={0.1 + i * 0.07} style={{ left: `${x}%`, top: `${y}%` }} />)}</span>
      <span className="grid gap-[calc(var(--u)*12)] px-[calc(var(--u)*20)] pb-[calc(var(--u)*20)]">
        <m.span variants={POP} custom={0.35} className="ld-avatar"><Image src={FACE(3)} alt="Kim Osei" fill sizes="96px" className="object-cover" /></m.span>
        <m.span variants={IN} custom={0.5} className="grid gap-[calc(var(--u)*2)]">
          <b className="lp-d4 font-display font-[800] text-ink">Kim Osei</b>
          <span className="lp-sm text-ink-2">Head of audits at Halide Audits</span>
        </m.span>
        <m.span variants={IN} custom={0.7} className="grid grid-cols-2 gap-[calc(var(--u)*8)]">
          <span className="rounded-[calc(var(--u)*12)] bg-sunk px-[calc(var(--u)*12)] py-[calc(var(--u)*10)] grid"><m.b className="lp-d4 font-display font-[800] tabular-nums text-ink">{jobs}</m.b><span className="lp-xs text-ink-3">Confirmed jobs</span></span>
          <span className="rounded-[calc(var(--u)*12)] bg-sunk px-[calc(var(--u)*12)] py-[calc(var(--u)*10)] grid"><b className="lp-sm font-semibold text-ink">Pantara Life</b><span className="lp-xs text-ink-3">Coming soon</span></span>
        </m.span>
      </span>
    </m.span>
  );
}

const TYPE = { hide: { opacity: 0 }, show: (d: number) => ({ opacity: [0, 1, 1, 0], transition: { duration: 0.95, times: [0, 0.15, 0.8, 1], delay: d } }) };
/** Someone typing: three dots, there a moment before their message takes the same place. */
function Typing({ d, end = false }: { d: number; end?: boolean }) {
  return <m.span aria-hidden variants={TYPE} custom={d} className={`lp-typing [grid-area:1/1] ${end ? "justify-self-end bg-ink" : "justify-self-start bg-sunk"}`}><i /><i /><i /></m.span>;
}

/** Private messages: two companies talk a job through, a file with the thread, and only the two of them read it. */
function Thread() {
  const [ref, on] = useUp<HTMLSpanElement>();
  return (
    <m.span ref={ref} className="lp-thread grid w-full max-w-[calc(var(--u)*440)]" initial="hide" animate={on ? "show" : "hide"}>
      <span className="flex items-center justify-between gap-[calc(var(--u)*10)] px-[calc(var(--u)*16)] h-[calc(var(--u)*52)] border-b border-line">
        <span className="grid"><span className="lp-sm font-semibold text-ink">Dev Co and Halide Audits</span><span className="lp-xs text-ink-3">About the token audit</span></span>
        <m.span variants={POP} custom={0.2} className="lp-xs inline-flex items-center gap-[calc(var(--u)*5)] h-[calc(var(--u)*26)] px-[calc(var(--u)*10)] rounded-full bg-ink text-paper font-semibold"><span className="grid size-[calc(var(--u)*14)]">{LOCK}</span>Private</m.span>
      </span>
      <span className="grid gap-[calc(var(--u)*12)] p-[calc(var(--u)*16)]">
        <span className="grid">
          <Typing d={0.3} />
          <m.span variants={IN} custom={1.15} className="[grid-area:1/1] lp-bubble-in lp-sm justify-self-start">Can you start on Monday?</m.span>
        </span>
        <span className="grid">
          <Typing d={1.5} end />
          <m.span variants={IN} custom={2.35} className="[grid-area:1/1] lp-bubble-out lp-sm grid gap-[calc(var(--u)*6)] justify-self-end">Yes. Here is the plan.
            <span className="lp-xs inline-flex items-center justify-self-start h-[calc(var(--u)*24)] px-[calc(var(--u)*8)] rounded-[calc(var(--u)*7)] bg-white/12 font-semibold">audit-plan.pdf</span>
          </m.span>
        </span>
        <m.span variants={IN} custom={2.8} className="lp-xs flex items-center gap-[calc(var(--u)*8)] text-ink-2"><span className="grid place-items-center size-[calc(var(--u)*22)] rounded-[calc(var(--u)*7)] bg-sunk text-ink">{LOCK}</span>Only the two of you read this. You choose who may write to you.</m.span>
      </span>
    </m.span>
  );
}

const CARDS = [
  { tag: "Held money", title: "The money waits until it is done.", line: "Paid into a hold when the job is taken, released only when both sides tick it done.", draw: <Vault />, tint: "var(--color-brand)" },
  { tag: "Choice and privacy", title: "You decide who sees what.", line: "Browse privately, and set your score, your record and your card for anyone, members or only you.", draw: <Privacy />, tint: "var(--color-ink)" },
  { tag: "Societies", title: "A room for your line of work.", line: "Join the companies in your field. Jobs posted inside a society are seen by its members only.", draw: <Society />, tint: "var(--color-d-rs)" },
  { tag: "The market", title: "Post a job, or take one.", line: "Every job priced up front and taken by a company with a record. No bidding, no chasing.", draw: <Market />, tint: "var(--color-d-fe)" },
  { tag: "Profiles", title: "A card for the person, not only the company.", line: "Your headline, your track record and the work you finished, on a card people can open.", draw: <Person />, tint: "var(--color-d-pr)" },
  { tag: "Private messages", title: "Talk it through, privately.", line: "Write to any company, keep the files with the thread, and decide who may write to you.", draw: <Thread />, tint: "var(--color-d-in)" },
];

// a card is stacked only where it fits the window; on a phone it is taller than the screen, so they stand in a column (the user,
// 2026-12-01: "not fully responsive in mobile")
const WIDE = "(min-width: 768px)";
const watchWide = (then: () => void) => { const q = matchMedia(WIDE); q.addEventListener("change", then); return () => q.removeEventListener("change", then); };
const useWide = () => useSyncExternalStore(watchWide, () => matchMedia(WIDE).matches, () => true);

// the card beneath shrinks back as the next comes over it, flat: tipping each big card back in 3D re-rasterised all six every frame
function StackCard({ i, n, progress, still, children }: { i: number; n: number; progress: MotionValue<number>; still: boolean; children: React.ReactNode }) {
  const from = i / n;
  const scale = useTransform(progress, [from, 1], [1, 1 - (n - 1 - i) * 0.045]);
  const shade = useTransform(progress, [from, 1], [0, (n - 1 - i) * 0.06]);
  // on top from just before it settles until the next card has nearly settled over it
  const at = (v: number) => Math.min(n - 1, Math.max(0, Math.floor(v * n + 0.1)));
  const [top, setTop] = useState(i === 0);
  useMotionValueEvent(progress, "change", (v) => { const t = at(v) === i; if (t !== top) setTop(t); });
  return (
    <div className={still ? "" : "sticky"} style={still ? undefined : { top: `calc(var(--u) * ${96 + i * 18})` }}>
      <m.div className="relative origin-top will-change-transform" style={still ? undefined : { scale }}>
        <Top.Provider value={still || top}>{children}</Top.Provider>
        {!still && <m.span aria-hidden className="absolute inset-0 rounded-[calc(var(--u)*36)] bg-ink pointer-events-none" style={{ opacity: shade }} />}
      </m.div>
    </div>
  );
}

export function Trust() {
  const ref = useRef<HTMLDivElement>(null);
  const wide = useWide();
  const still = !!useReducedMotion() || !wide; // standing in a column: no stacking, each drawing still plays as its card comes up
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <section id="trust" aria-labelledby="lp-trust-h" className="grid gap-[calc(var(--u)*64)]">
      <div className="grid gap-[calc(var(--u)*20)] justify-items-start">
        <Eyebrow>What you get</Eyebrow>
        <Fill id="lp-trust-h" lines={["Six reasons to", "run on Pantara."]} className="lp-display lp-d2" />
      </div>
      <div ref={ref} className={`lp-fit grid ${still ? "gap-[calc(var(--u)*20)]" : "gap-[16vh]"}`}>
        {CARDS.map((c, i) => (
          <StackCard key={c.tag} i={i} n={CARDS.length} progress={scrollYProgress} still={still}>
            <article className="lp-stack grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[calc(var(--u)*28)] md:gap-[calc(var(--u)*40)] items-center md:min-h-[min(calc(var(--u)*560),72svh)] rounded-[calc(var(--u)*28)] md:rounded-[calc(var(--u)*36)] bg-surface p-[calc(var(--u)*22)] md:p-[calc(var(--u)*64)]">
              <div className="grid gap-[calc(var(--u)*20)] content-center">
                <span className="lp-sm font-semibold text-ink-2">{c.tag}</span>
                <h3 className="lp-display lp-d3 max-w-[16ch]">{c.title}</h3>
                <p className="lp-lead text-ink-2 max-w-[40ch]">{c.line}</p>
              </div>
              <div className="grid place-items-center">{c.draw}</div>
            </article>
          </StackCard>
        ))}
      </div>
      <div className="grid justify-items-center gap-[calc(var(--u)*16)] text-center">
        <p className="lp-lead text-ink-2 max-w-[44ch]">Free to join. A plan runs more at once and adds Pantara AI.</p>
        <Cta href="/premium" tone="ink">See plans</Cta>
      </div>
    </section>
  );
}
