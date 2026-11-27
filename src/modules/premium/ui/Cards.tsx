"use client";
// The plans side by side (Kirill 2026-11-26: "Plans need to sell ... classes, colours, maybe certain things highlighted"; user 2026-11-27:
// the client finds the cards plain, "all cards should be super stylish", "this entire page should be very animated", taken from the best
// pricing pages): a Monthly / Six months switch whose pill slides between its sides and turns every price over in place, then a card per
// plan in its own scheme. House, the plan with no limits, is the dark card with a beam of light running round its edge (plans-depth.css);
// Free and Operator sit in their own rooms. Each card leans toward the pointer and a light follows it (ui/fx/Tilt); its ticks draw
// themselves down the list as it comes into view; the three rise in turn. The buttons sit under the card, never on the leaning face. House
// carries every perk its row gives it, and Pantara Life highlighted, marked Coming soon (not built: DEVIATIONS 2026-10-13). The next plan
// up wears the page's one bright button; a pending change shows on its card and holds every other choice until it is paid or withdrawn.
import { useState } from "react";
import { AnimatePresence, LazyMotion, domMax, m, useReducedMotion } from "motion/react";
import { Approx } from "@/ui/Approx";
import { fmt } from "@/core/money";
import { ActForm } from "@/ui/ActForm";
import { Tilt } from "@/ui/fx/Tilt";
import { PlanBadge } from "@/ui/PlanBadge";
import { Icon } from "@/ui/icons";
import { subscribeAction } from "@/app/_actions/premium";
import { planHue } from "./plan-hue";
import { perksOf, noLimits, type Extra } from "./perks";
import type { PlanRow, Mine } from "./types";
import "./plans-depth.css";

type Term = 1 | 6;
/** Each plan's mark (its badge's), drawn large and faint in the card's corner; it turns as the pointer arrives. */
const GLYPH: Record<string, "crown" | "bolt" | "sprout"> = { house: "crown", operator: "bolt", standard: "sprout" };
const EASE = [0.16, 1, 0.3, 1] as const;
/** A plan sold for six months as well as by the month. */
const sixOf = (p: PlanRow) => (p.six_months_minor !== null && p.monthly_minor > 0n ? p.six_months_minor : null);
/** What six months save against six paid one by one, in money (never a rounded percent), or null. */
const savingOf = (p: PlanRow) => { const s = sixOf(p); return s !== null && p.monthly_minor * 6n > s ? p.monthly_minor * 6n - s : null; };

/** A tick that draws itself as its card comes into view, one after another down the list; standing still for reduced motion. */
function Tick({ color, j, still }: { color: string; j: number; still: boolean }) {
  return (
    <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" className="shrink-0 mt-px">
      <circle cx="12" cy="12" r="11" fill={color} opacity="0.16" />
      <m.path d="m7.4 12.6 3.1 3.1 6.1-6.6" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
        initial={still ? false : { pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.5, ease: EASE, delay: 0.3 + j * 0.06 }} />
    </svg>
  );
}

/** Monthly or six months: the pill slides to the side picked, and every card's price turns over to match. */
function TermSwitch({ term, onTerm, save }: { term: Term; onTerm: (t: Term) => void; save: string | null }) {
  return (
    <div role="radiogroup" aria-label="How you pay" className="plan-term inline-flex items-center gap-1 rounded-full bg-sunk p-1">
      {([1, 6] as const).map((t) => (
        <button key={t} type="button" role="radio" aria-checked={term === t} onClick={() => onTerm(t)}
          className={`relative inline-flex items-center gap-2 h-9 px-4 rounded-full text-[13.5px] font-semibold cursor-pointer transition-colors duration-200 motion-reduce:transition-none ${term === t ? "text-ink" : "text-ink-2 hover:text-ink"}`}>
          {term === t && <m.span layoutId="plan-term-pill" aria-hidden className="absolute inset-0 rounded-full bg-surface shadow-[var(--lift-1)]" transition={{ type: "spring", bounce: 0.22, duration: 0.5 }} />}
          <span className="relative">{t === 1 ? "Monthly" : "Six months"}</span>
          {t === 6 && save && <span className="relative rounded-full bg-[color:var(--color-verified-room)] px-2 py-0.5 text-[11.5px] font-bold text-verified-deep">Save up to {save}</span>}
        </button>
      ))}
    </div>
  );
}

/** The price, turned over in place when the term changes: the old figure leaves upward, the new one comes up from below. */
function Price({ p, term, ink }: { p: PlanRow; term: Term; ink: string }) {
  const six = term === 6 ? sixOf(p) : null;
  const amount = six ?? p.monthly_minor;
  const saving = six !== null ? savingOf(p) : null;
  return (
    <div className="grid gap-1.5">
      <span className="flex items-baseline gap-2 min-w-0">
        <span className="relative inline-grid overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <m.span key={String(amount)} className="plan-price font-display font-[800] text-[52px] leading-[1.02] tracking-[-0.045em] tabular-nums" style={{ color: ink }}
              initial={{ y: "80%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-80%", opacity: 0 }} transition={{ duration: 0.5, ease: EASE }}>
              {fmt(amount, p.currency)}
            </m.span>
          </AnimatePresence>
        </span>
        <span className="plan-per text-[14px] font-semibold">{six !== null ? "for six months" : "a month"}{p.monthly_minor !== 0n && <Approx minor={amount} currency={p.currency} />}</span>
      </span>
      <span className="plan-sub text-[13px] min-h-5">{saving !== null ? <>You save <b>{fmt(saving, p.currency)}</b></> : null}</span>
    </div>
  );
}

/** Pantara Life on House's card (Kirill 2026-11-26: "Pantara Life is a perk of House", "should be highlighted as a premium"): House's
 *  accent lit on the dark card, and Coming soon, since Life is not built this month and no plan row carries it. */
function Life() {
  return (
    <div className="plan-life rounded-[18px] p-4 grid gap-1" style={{ background: "var(--house-accent)", color: "var(--house-on)" }}>
      <span className="flex items-center justify-between gap-2 flex-wrap">
        <b className="font-display font-[800] text-[19px] tracking-[-0.02em] leading-tight">Pantara Life</b>
        <span className="rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold" style={{ background: "var(--house-on)", color: "var(--house-accent)" }}>Coming soon</span>
      </span>
      <span className="text-[13px] leading-snug">Co-founders, mentors, investors and hires, matched from your record.</span>
    </div>
  );
}

export function Cards({ all, me, canManage, pendingCode, extra = {}, head }: { all: PlanRow[]; me: Mine; canManage: boolean; pendingCode: string | null; /** perks the rows do not carry (House's free raises) */ extra?: Extra;
  /** the section's heading, set on the switch's row */ head?: React.ReactNode }) {
  const [term, setTerm] = useState<Term>(1);
  const still = !!useReducedMotion();
  const mineAt = all.findIndex((p) => p.code === me.plan.code);
  const nextUp = all[mineAt + 1]?.code ?? null;
  const best = all.map((p) => ({ p, s: savingOf(p) })).filter((x) => x.s !== null).sort((a, z) => (z.s! > a.s! ? 1 : -1))[0];
  return (
    <LazyMotion features={domMax}>
      <div className="grid gap-5 min-w-0">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          {head}
          {best && <TermSwitch term={term} onTerm={setTerm} save={fmt(best.s!, best.p.currency)} />}
        </div>
        <div id="plans" className="grid md:grid-cols-3 gap-5 scroll-mt-6 items-stretch">
          {all.map((p, i) => {
            const h = planHue(p.code); const mine = p.code === me.plan.code; const pending = p.code === pendingCode;
            const pick = p.code === nextUp && !pendingCode; const house = p.code === "house";
            const below = i > 0 ? all[i - 1]! : null;
            const perks = perksOf(p, below, extra);
            // the words on the face: House's accent on its dark card, every other plan its own dark ink on its room
            const ink = house ? "var(--house-accent)" : h.deep;
            const months = term === 6 && sixOf(p) !== null ? 6 : 1;
            return (
              <article key={p.code} id={`plan-${p.code}`} aria-label={`${p.name}${mine ? ", your plan" : ""}`} data-plan={p.code}
                className="plan-card grid grid-rows-[1fr_auto] gap-3 min-w-0 scroll-mt-6" style={{ "--i": i } as React.CSSProperties}>
                <Tilt max={6} className={`plan-face plan-face-${p.code} h-full rounded-[28px]`}
                  style={{ background: house ? undefined : h.room, "--ring": mine || house ? h.solid : h.line, "--ring-w": mine ? "2px" : "1px", "--glow": h.solid } as React.CSSProperties}>
                  {house && <span aria-hidden className="plan-beam" />}
                  <span aria-hidden className="plan-glyph" style={{ color: house ? "var(--house-accent)" : h.solid }}><Icon name={GLYPH[p.code] ?? "sprout"} size={180} /></span>
                  <div className="relative h-full p-6 md:p-7 grid content-start gap-6">
                    <div className="flex items-center justify-between gap-2 min-h-7">
                      <PlanBadge code={p.code} name={p.name} />
                      {mine ? <span className="rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: h.solid, color: h.on }}>Your plan</span>
                        : pending ? <span className="rounded-full px-3 py-1 text-[12px] font-bold bg-surface text-ink">Waiting for payment</span>
                        : noLimits(p) ? <span className="text-[12.5px] font-bold" style={{ color: ink }}>No limits</span> : null}
                    </div>
                    <Price p={p} term={term} ink={house ? "#ffffff" : h.deep} />
                    <div className="plan-list grid gap-3 pt-5 border-t" style={{ borderColor: house ? "rgb(185 165 243 / 0.22)" : h.line }}>
                      <span className="text-[12.5px] font-semibold" style={{ color: ink }}>{below ? `Everything in ${below.name}, plus` : "To start"}</span>
                      <ul className="grid gap-2.5 text-[13.5px] leading-snug">
                        {perks.map((t, j) => <li key={t} className="flex items-start gap-2.5"><Tick color={ink} j={j} still={still} />{t}</li>)}
                      </ul>
                    </div>
                    {house && <Life />}
                  </div>
                </Tilt>
                {!mine && canManage && !pendingCode && (
                  <ActForm action={subscribeAction} submit={p.code === "standard" ? "Move to Free" : months === 6 ? `Choose ${p.name} for six months` : `Choose ${p.name}`}
                    tone={pick ? "brand" : i < mineAt ? "quiet" : "line"} className="[&>div]:mt-0 [&_button]:w-full [&_button]:h-12" follow={false}>
                    <input type="hidden" name="plan" value={p.code} /><input type="hidden" name="months" value={String(months)} />
                  </ActForm>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </LazyMotion>
  );
}
