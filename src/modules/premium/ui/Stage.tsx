"use client";
// The top of Plans, redrawn whole (user 2026-11-28: "complete restyle of this page, it's so bad, nobody will buy anything in this page ...
// awesome animations ... a completely new look with different elements"). A dark stage, House's own night, where the three plans are
// membership passes dealt onto the table as the page opens, fanned from one stack into their places (plans-depth.css .pass-deal), with a
// slow column of light in House's violet and the brand's persimmon twisting behind House (React Bits LightPillar, paused off screen, none
// for reduced motion). Each pass is a ticket: the plan, its price (the digits roll when the term changes), who it is for and the button
// on the top half; under the perforation, the stub with the lines that sell it, the rest unfolding on Show all. The pass leans toward the
// pointer and a light follows it (ui/fx/Tilt). The rules are the old cards': the next plan up wears the page's one bright button, a change
// waiting for payment holds every other choice until it is paid or withdrawn, and only an owner changes the plan.
import { useId, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, LazyMotion, domMax, m, useInView, useReducedMotion } from "motion/react";
import { Approx } from "@/ui/Approx";
import { fmt } from "@/core/money";
import { ActForm } from "@/ui/ActForm";
import { Tilt } from "@/ui/fx/Tilt";
import { Icon } from "@/ui/icons";
import { subscribeAction } from "@/app/_actions/premium";
import { leadPerks, noLimits, type Extra } from "./perks";
import { Roll } from "./motion";
import type { PlanRow, Mine } from "./types";
import "./plans-depth.css";

const LightPillar = dynamic(() => import("@/ui/reactbits/LightPillar"), { ssr: false });

type Term = 1 | 6;
const EASE = [0.16, 1, 0.3, 1] as const;
/** How many of a pass's lines show before Show all. */
const LEAD_LINES = 5;
/** Each plan's pass: its material, its mark and who it is for, in a line. */
const PASS: Record<string, { look: "paper" | "gold" | "night"; mark: "sprout" | "bolt" | "crown"; who: string }> = {
  standard: { look: "paper", mark: "sprout", who: "Try Pantara: post and take your first jobs." },
  operator: { look: "gold", mark: "bolt", who: "For a company posting and hiring every week." },
  house: { look: "night", mark: "crown", who: "Every limit lifted, and the most Pantara AI." },
};
/** A plan sold for six months as well as by the month. */
const sixOf = (p: PlanRow) => (p.six_months_minor !== null && p.monthly_minor > 0n ? p.six_months_minor : null);
/** What six months save against six paid one by one, in money (never a rounded percent), or null. */
const savingOf = (p: PlanRow) => { const s = sixOf(p); return s !== null && p.monthly_minor * 6n > s ? p.monthly_minor * 6n - s : null; };

/** A tick that draws itself as its pass comes into view, one after another down the list; standing still for reduced motion. */
function Tick({ j, still }: { j: number; still: boolean }) {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" className="pass-tick shrink-0 mt-px">
      <circle cx="12" cy="12" r="11" />
      <m.path d="m7.4 12.6 3.1 3.1 6.1-6.6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
        initial={still ? false : { pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.5, ease: EASE, delay: 0.9 + j * 0.07 }} />
    </svg>
  );
}

/** Monthly or six months: the pill slides to the side picked, and every pass's price rolls to match. */
function TermSwitch({ term, onTerm, save }: { term: Term; onTerm: (t: Term) => void; save: string | null }) {
  return (
    <div role="radiogroup" aria-label="How you pay" className="stage-switch inline-flex items-center gap-1 rounded-full p-1 justify-self-start md:justify-self-end">
      {([1, 6] as const).map((t) => (
        <button key={t} type="button" role="radio" aria-checked={term === t} onClick={() => onTerm(t)}
          className={`relative inline-flex items-center gap-2 h-10 px-4 rounded-full text-[14px] font-semibold cursor-pointer transition-colors duration-200 motion-reduce:transition-none ${term === t ? "text-[#1d1434]" : "text-white/75 hover:text-white"}`}>
          {term === t && <m.span layoutId="plan-term-pill" aria-hidden className="absolute inset-0 rounded-full bg-white" transition={{ type: "spring", bounce: 0.22, duration: 0.5 }} />}
          <span className="relative">{t === 1 ? "Monthly" : "Six months"}</span>
          {t === 6 && save && <span className="relative rounded-full bg-[color:var(--color-verified)] px-2 py-0.5 text-[11.5px] font-bold text-[#1b1420]">Save up to {save}</span>}
        </button>
      ))}
    </div>
  );
}

/** The price on a pass: the digits roll when the term changes; under it, what six months save. */
function Price({ p, term }: { p: PlanRow; term: Term }) {
  const six = term === 6 ? sixOf(p) : null;
  const amount = six ?? p.monthly_minor;
  const saving = six !== null ? savingOf(p) : null;
  return (
    <div className="grid gap-1">
      <span className="flex items-baseline gap-2 flex-wrap min-w-0">
        <Roll text={fmt(amount, p.currency)} className="pass-price font-display font-[800] text-[56px] md:text-[60px] leading-none tracking-[-0.045em] tabular-nums" />
        <span className="pass-quiet text-[14px] font-semibold">{six !== null ? "for six months" : p.monthly_minor === 0n ? "for good" : "a month"}{p.monthly_minor !== 0n && <Approx minor={amount} currency={p.currency} />}</span>
      </span>
      <span className="pass-quiet text-[13px] min-h-5">{saving !== null ? <>You save <b className="pass-strong">{fmt(saving, p.currency)}</b></> : null}</span>
    </div>
  );
}

/** Pantara Life on House's stub (Kirill 2026-11-26: "Pantara Life is a perk of House", "should be highlighted as a premium"), marked Coming
 *  soon: Life is not built this month and no plan row carries it. */
function Life() {
  return (
    <div className="pass-life rounded-[16px] p-4 grid gap-1">
      <span className="flex items-center justify-between gap-2 flex-wrap">
        <b className="font-display font-[800] text-[18px] tracking-[-0.02em] leading-tight">Pantara Life</b>
        <span className="pass-life-soon rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold">Coming soon</span>
      </span>
      <span className="text-[13px] leading-snug">Co-founders, mentors, investors and hires, matched from your record.</span>
    </div>
  );
}

/** The stub's lines: the ones that sell the plan first, the rest unfolding under them on Show all. */
function Lines({ lines, below, still }: { lines: string[]; below: string | null; still: boolean }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const lead = lines.slice(0, LEAD_LINES), rest = lines.slice(LEAD_LINES);
  const li = (t: string, j: number) => <li key={t} className="flex items-start gap-2.5"><Tick j={j} still={still} />{t}</li>;
  return (
    <div className="grid gap-3">
      <span className="pass-quiet text-[12.5px] font-semibold">{below ? `Everything in ${below}, plus` : "To start"}</span>
      <ul className="grid gap-2.5 text-[14px] leading-snug">{lead.map(li)}</ul>
      <AnimatePresence initial={false}>
        {open && (
          <m.ul id={id} key="rest" className="grid gap-2.5 text-[14px] leading-snug overflow-hidden" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
            transition={still ? { duration: 0 } : { duration: 0.45, ease: EASE }}>
            {rest.map((t, j) => li(t, j - LEAD_LINES))}
          </m.ul>
        )}
      </AnimatePresence>
      {rest.length > 0 && (
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
          className="pass-more justify-self-start inline-flex items-center gap-1.5 text-[13px] font-semibold underline underline-offset-4 cursor-pointer">
          {open ? "Show fewer" : `Show all ${lines.length}`}
          <Icon name="chevron" size={14} className={`transition-transform duration-300 motion-reduce:transition-none ${open ? "-rotate-90" : "rotate-90"}`} />
        </button>
      )}
    </div>
  );
}

/** The light behind House: React Bits' LightPillar in House's violet running into the brand's persimmon, slow, paused while the stage is
 *  off screen, none for reduced motion. Decoration: hidden from assistive tech and the pointer. */
function Backdrop() {
  const still = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { margin: "120px" });
  return (
    <div ref={ref} aria-hidden className="stage-light pointer-events-none absolute inset-y-0 right-[-12%] w-[64%] hidden md:block">
      {!still && <LightPillar topColor="#b9a5f3" bottomColor="#ff4d2e" intensity={0.85} rotationSpeed={0.16} pillarRotation={16} glowAmount={0.0024} intro={false} interactive={false} clickPulse={false} quality="medium" paused={!near} />}
    </div>
  );
}

export function Stage({ all, me, canManage, pendingCode, extra = {} }: { all: PlanRow[]; me: Mine; canManage: boolean; pendingCode: string | null; /** perks the rows do not carry (House's free raises) */ extra?: Extra }) {
  const [term, setTerm] = useState<Term>(1);
  const still = !!useReducedMotion();
  const mineAt = all.findIndex((p) => p.code === me.plan.code);
  const nextUp = all[mineAt + 1]?.code ?? null;
  const best = all.map((p) => ({ p, s: savingOf(p) })).filter((x) => x.s !== null).sort((a, z) => (z.s! > a.s! ? 1 : -1))[0];
  const top = mineAt === all.length - 1;
  const pendingName = all.find((p) => p.code === pendingCode)?.name ?? "the change";
  return (
    <LazyMotion features={domMax}>
      <section aria-labelledby="plans-h" className="plan-stage relative overflow-hidden rounded-[32px] px-5 pt-9 pb-10 md:px-10 md:pt-14 md:pb-14 min-w-0">
        <Backdrop />
        <div className="relative grid gap-10 md:gap-12">
          <header className="grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <div className="grid gap-4 max-w-[640px]">
              <h1 id="plans-h" className="stage-title font-display font-[800] text-[46px] md:text-[76px] leading-[0.92] tracking-[-0.05em] text-white">
                <span className="stage-line"><span>{top ? "Every limit," : "Raise your"}</span></span>{" "}
                <span className="stage-line"><span>{top ? "lifted" : "limits"}</span></span>
              </h1>
              <p className="stage-lead text-[16px] md:text-[18px] leading-[1.5] text-white/75 max-w-[54ch]">
                {top ? `You are on ${me.plan.name}: no caps on what runs at once, and the most Pantara AI.` : "Every plan posts and takes jobs. Paying opens more of them at once, adds Pantara AI credits each month and reaches further through introductions."}
              </p>
            </div>
            {best && <TermSwitch term={term} onTerm={setTerm} save={fmt(best.s!, best.p.currency)} />}
          </header>
          <div id="plans" className="grid md:grid-cols-3 gap-5 md:gap-6 items-start scroll-mt-6">
            {all.map((p, i) => {
              const look = PASS[p.code] ?? PASS.standard!;
              const mine = p.code === me.plan.code; const pending = p.code === pendingCode;
              const pick = p.code === nextUp && !pendingCode; const house = p.code === "house";
              const below = i > 0 ? all[i - 1]! : null;
              const months = term === 6 && sixOf(p) !== null ? 6 : 1;
              const can = !mine && canManage && !pendingCode;
              return (
                <article key={p.code} id={`plan-${p.code}`} aria-label={`${p.name}${mine ? ", your plan" : ""}`} data-plan={p.code}
                  className={`pass pass-deal scroll-mt-6 ${house ? "md:-mt-4" : ""}`} style={{ "--i": i, "--deal-x": `${(1 - i) * 104}%`, "--deal-r": `${(1 - i) * 7}deg` } as React.CSSProperties}>
                  <Tilt max={5} className={`pass-face pass-${look.look} rounded-[26px]`}>
                    {house && <span aria-hidden className="plan-beam" />}
                    <div className="relative grid gap-5 p-6 md:p-7">
                      <div className="flex flex-wrap items-center justify-between gap-2 min-h-8">
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span aria-hidden className="pass-mark grid place-items-center size-8 rounded-[10px]"><Icon name={look.mark} size={16} /></span>
                          <b className="font-display font-[800] text-[22px] tracking-[-0.02em] whitespace-nowrap">{p.name}</b>
                        </span>
                        {mine ? <span className="pass-tag rounded-full px-3 py-1 text-[12px] font-bold">Your plan</span>
                          : noLimits(p) ? <span className="pass-quiet text-[12.5px] font-bold">No limits</span> : null}
                      </div>
                      <Price p={p} term={term} />
                      <p className="pass-quiet text-[14.5px] leading-snug min-h-[2.6em]">{look.who}</p>
                      <div className="pass-cta min-h-12" data-look={pick ? "pick" : look.look === "night" ? "light" : "ink"}>
                        {can ? (
                          <ActForm action={subscribeAction} submit={p.code === "standard" ? "Move to Free" : months === 6 ? `Choose ${p.name} for six months` : `Choose ${p.name}`}
                            tone={pick ? "brand" : "dark"} className="[&>div]:mt-0" follow={false}>
                            <input type="hidden" name="plan" value={p.code} /><input type="hidden" name="months" value={String(months)} />
                          </ActForm>
                        ) : mine ? <span className="pass-here flex items-center justify-center h-12 rounded-full text-[14px] font-semibold">You are on {p.name}</span>
                          // never a blank where the button stands (user 2026-11-28): the plan waiting for its payment says so, the others say why they wait
                          : pending ? <span className="pass-tag flex items-center justify-center h-12 rounded-full text-[14px] font-bold">Waiting for your payment</span>
                          : <span className="pass-here pass-quiet flex items-center justify-center text-center min-h-12 px-4 py-2 rounded-full text-[13.5px] font-semibold">{!canManage ? "Only an owner changes the plan" : `Held while ${pendingName} waits for payment`}</span>}
                      </div>
                    </div>
                    <div aria-hidden className="pass-perf" />
                    <div className="relative grid gap-5 p-6 md:p-7 pt-5 md:pt-6">
                      <Lines lines={leadPerks(p, below, extra)} below={below?.name ?? null} still={still} />
                      {house && <Life />}
                    </div>
                  </Tilt>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </LazyMotion>
  );
}
