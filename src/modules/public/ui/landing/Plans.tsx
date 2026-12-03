"use client";
// The plans (the user, 2026-12-03: "sell the subscription", then "for the plans in landing, needs to be better"): their own band before the
// questions, three passes side by side, each with the pricing page's hover (a light in its colour following the pointer). No prices on the front door (the user, 2026-12-01; the front-ui test holds it): each pass sells by
// who it is for, its Pantara AI credits counting up as the band comes in with a bar against House's, what it adds over the plan below, and
// its own way in; the prices are on Plans. House stands on the ink as the one with no limits. A front door is static: these are the plan
// rows as they stand (migration 0075, premium/ui/perks, jobs/raise-fee HOUSE_FREE_RAISES); when the operator changes a plan, change it here
// too. With reduced motion nothing counts or fills; the figures simply stand.
import Link from "next/link";
import { useRef } from "react";
import { m, useInView, useReducedMotion } from "motion/react";
import { Cta, EASE, Eyebrow, Fill } from "./Bits";
import "./landing-p.css";

type Plan = { code: string; name: string; chip?: string; who: string; credits: number; once?: boolean; head: string; perks: string[]; cta: { href: string; label: string; tone: "brand" | "ink" | "glass" } };
const PLANS: Plan[] = [
  { code: "free", name: "Free", who: "To try it, and to take work.", credits: 50, once: true, head: "To start with",
    perks: ["Post and take jobs, the money held", "3 open jobs, 1 project, 1 society", "Up to 9 jobs from one Studio brief", "Private messages and your record"],
    cta: { href: "/join", label: "Get started", tone: "brand" } },
  { code: "operator", name: "Operator", who: "For a company running several jobs at once.", credits: 1000, head: "Everything in Free, plus",
    perks: ["20 open jobs, 3 projects, 7 societies", "10 introductions every month", "Instant alerts on new matches", "Browse privately, see who viewed you", "The Operator badge by your name"],
    cta: { href: "/premium", label: "Choose Operator", tone: "ink" } },
  { code: "house", name: "House", chip: "No limits", who: "For a company that runs on Pantara.", credits: 5000, head: "Everything in Operator, plus",
    perks: ["No limit on jobs, projects, societies or introductions", "Business analytics, with SEO and GEO", "Card designs for your jobs", "First 2 Capital raises free", "Pantara Life, when it opens"],
    cta: { href: "/premium", label: "Choose House", tone: "glass" } },
];
/** Where the pointer is on a pass, for the light that follows it (as premium/ui/Stage spot). */
const spot = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`); };
const MOST = 5000; // the credit bars are read against House's month
const TICK = <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="size-[62%]"><path d="M5 12.5l4.5 4.5L19 7" /></svg>;

/** The credits, counting up from nothing once the band is in view. */
// The credits roll up as the band comes in: each digit a strip of 0 to 9 that slides to its place, so only a transform moves. Writing the
// counted number into the page every frame changed the big figures' width and laid the cards out again each frame (the user, 2026-12-04:
// "when the numbers are loading, it's lagging"). The figure itself is said once, for a reader and a crawler.
const DIGITS = "0123456789".split("");
function Count({ to, on, still, delay }: { to: number; on: boolean; still: boolean; delay: number }) {
  const said = to.toLocaleString("en-GB");
  const at = still || on;
  return (
    <span className="lp-odo">
      <span className="sr-only">{said}</span>
      {[...said].map((c, i) => /\d/.test(c)
        ? <span key={i} aria-hidden className="lp-odo-col"><span className="lp-odo-strip" style={{ transform: `translate3d(0, ${at ? -Number(c) * 10 : 0}%, 0)`, transitionDelay: `${delay + i * 0.09}s` }}>{DIGITS.map((d) => <span key={d}>{d}</span>)}</span></span>
        : <span key={i} aria-hidden>{c}</span>)}
    </span>
  );
}

function Pass({ p, i, seen, still }: { p: Plan; i: number; seen: boolean; still: boolean }) {
  const fill = Math.max(0.02, p.credits / MOST);
  return (
    <m.li className="grid" initial={still ? false : { opacity: 0, y: 48 }} animate={seen || still ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.9, ease: EASE, delay: 0.1 + i * 0.12 }}>
      {/* the pricing page's own hover (premium/ui/plans-depth .price-card): a light in the plan's colour follows the pointer and the edge
          takes the colour; the pass never moves */}
      <div className={`lp-pass lp-pass-${p.code}`} onPointerMove={spot}>
      <span className="lp-pass-in">
      <span className="grid gap-[calc(var(--u)*10)]">
        <span className="flex items-center justify-between gap-3">
          <b className="lp-pass-name">{p.name}</b>
          {p.chip && <span className="lp-pass-chip">{p.chip}</span>}
        </span>
        <span className="lp-pass-who">{p.who}</span>
      </span>
      <span className="grid gap-[calc(var(--u)*10)]">
        <span className="lp-pass-credits tabular-nums"><Count to={p.credits} on={seen} still={still} delay={0.35 + i * 0.15} /></span>
        <span className="lp-pass-small">{p.once ? "Pantara AI credits once, to try" : "Pantara AI credits every month"}</span>
        <span aria-hidden className="lp-pass-bar">
          <m.span className="lp-pass-fill" initial={still ? false : { scaleX: 0 }} animate={seen || still ? { scaleX: fill } : undefined}
            style={still ? { scaleX: fill } : undefined} transition={{ duration: 1.6, ease: EASE, delay: 0.35 + i * 0.15 }} />
        </span>
      </span>
      <span className="grid gap-[calc(var(--u)*12)] content-start">
        <span className="lp-pass-small font-semibold">{p.head}</span>
        <ul className="grid gap-[calc(var(--u)*10)]">
          {p.perks.map((x) => <li key={x} className="lp-pass-perk"><span className="lp-pass-tick">{TICK}</span>{x}</li>)}
        </ul>
      </span>
      <span className="mt-auto pt-[calc(var(--u)*8)]"><Cta href={p.cta.href} tone={p.cta.tone}>{p.cta.label}</Cta></span>
      </span>
      </div>
    </m.li>
  );
}

export function Plans() {
  const still = !!useReducedMotion();
  const list = useRef<HTMLUListElement>(null);
  const seen = useInView(list, { once: true, margin: "-15% 0px" });
  return (
    <section id="plans" aria-labelledby="lp-plans-h" className="grid gap-[calc(var(--u)*56)]">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_auto] gap-[calc(var(--u)*28)] items-end">
        <div className="grid gap-[calc(var(--u)*20)] justify-items-start">
          <Eyebrow>Plans</Eyebrow>
          <Fill kind="mask" id="lp-plans-h" lines={["Start free.", "Grow when the work does."]} className="lp-display lp-d2" />
        </div>
      </div>
      <ul ref={list} className="grid lg:grid-cols-3 gap-[calc(var(--u)*16)] items-stretch">
        {PLANS.map((p, i) => <Pass key={p.code} p={p} i={i} seen={seen} still={still} />)}
      </ul>
      <p className="lp-sm text-ink-2 text-center">Held money, your record and private messages come with every plan. <Link href="/premium" className="lp-flink font-semibold text-ink cursor-pointer">See prices and every feature</Link></p>
    </section>
  );
}
