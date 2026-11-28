"use client";
// The top of Plans, made clear (user 2026-11-28: "make it clear, concise and up to the point, no need to show the features in the main
// price cards; below it in a div you can show what features we have in all 3 tiers; use consistent styling but it should look good with
// animations"). The page's head as every page's (the name, one line, and here Monthly or Six months at its right), then the three plans
// as price cards in the house's look: the plan, its price (the digits roll when the term changes), who it is for and the button, nothing
// more; what each includes is the comparison under them (Compare). House is the dark card with its beam, as House's buttons are. The cards
// step up into place one after another as the page opens and a light follows the pointer across each; a hovered card never moves (house
// rule 2026-10-29). The rules are the old cards': the next plan up wears the page's one bright button, a change waiting for payment
// holds every other choice until it is paid or withdrawn, and only an owner changes the plan.
import { LazyMotion, domMax, m, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Approx } from "@/ui/Approx";
import { fmt } from "@/core/money";
import { ActForm } from "@/ui/ActForm";
import { Icon } from "@/ui/icons";
import { subscribeAction } from "@/app/_actions/premium";
import { noLimits } from "./perks";
import { planHue } from "./plan-hue";
import { Roll } from "./motion";
import type { PlanRow, Mine } from "./types";
import "./plans-depth.css";

type Term = 1 | 6;
const EASE = [0.16, 1, 0.3, 1] as const;
/** Each plan's mark and who it is for, in a line. */
const PLAN: Record<string, { mark: "sprout" | "bolt" | "crown"; who: string }> = {
  standard: { mark: "sprout", who: "Try Pantara: post and take your first jobs." },
  operator: { mark: "bolt", who: "For a company posting and hiring every week." },
  house: { mark: "crown", who: "Every limit lifted, and the most Pantara AI." },
};
/** A plan sold for six months as well as by the month. */
const sixOf = (p: PlanRow) => (p.six_months_minor !== null && p.monthly_minor > 0n ? p.six_months_minor : null);
/** What six months save against six paid one by one, in money (never a rounded percent), or null. */
const savingOf = (p: PlanRow) => { const s = sixOf(p); return s !== null && p.monthly_minor * 6n > s ? p.monthly_minor * 6n - s : null; };

/** Monthly or six months: the pill slides to the side picked, and every card's price rolls to match. */
function TermSwitch({ term, onTerm, save }: { term: Term; onTerm: (t: Term) => void; save: string | null }) {
  return (
    <div role="radiogroup" aria-label="How you pay" className="inline-flex items-center gap-1 rounded-full p-1 bg-sunk shadow-[inset_0_0_0_1px_var(--color-line)] justify-self-start md:justify-self-end">
      {([1, 6] as const).map((t) => (
        <button key={t} type="button" role="radio" aria-checked={term === t} onClick={() => onTerm(t)}
          className={`relative inline-flex items-center gap-2 h-10 px-4 rounded-full text-[14px] font-semibold cursor-pointer transition-colors duration-200 motion-reduce:transition-none ${term === t ? "text-ink" : "text-ink-2 hover:text-ink"}`}>
          {term === t && <m.span layoutId="plan-term-pill" aria-hidden className="absolute inset-0 rounded-full bg-surface shadow-[0_1px_3px_rgba(27,20,32,0.12),inset_0_0_0_1px_var(--color-line)]" transition={{ type: "spring", bounce: 0.22, duration: 0.5 }} />}
          <span className="relative">{t === 1 ? "Monthly" : "Six months"}</span>
          {t === 6 && save && <span className="relative rounded-full bg-[color:var(--color-verified)] px-2 py-0.5 text-[11.5px] font-bold text-[#1b1420]">Save up to {save}</span>}
        </button>
      ))}
    </div>
  );
}

/** The price: the digits roll when the term changes; under it, what six months save. */
function Price({ p, term }: { p: PlanRow; term: Term }) {
  const six = term === 6 ? sixOf(p) : null;
  const amount = six ?? p.monthly_minor;
  const saving = six !== null ? savingOf(p) : null;
  return (
    <div className="grid gap-1">
      <span className="flex items-baseline gap-2 flex-wrap min-w-0">
        <Roll text={fmt(amount, p.currency)} className="font-display font-[800] text-[48px] md:text-[54px] leading-none tracking-[-0.045em] tabular-nums" />
        <span className="pq text-[14px] font-semibold">{six !== null ? "for six months" : p.monthly_minor === 0n ? "for good" : "a month"}{p.monthly_minor !== 0n && <Approx minor={amount} currency={p.currency} />}</span>
      </span>
      <span className="pq text-[13px] min-h-5">{saving !== null ? <>You save <b className="font-semibold text-[color:inherit]">{fmt(saving, p.currency)}</b></> : null}</span>
    </div>
  );
}

export function Stage({ all, me, canManage, pendingCode }: { all: PlanRow[]; me: Mine; canManage: boolean; pendingCode: string | null }) {
  const [term, setTerm] = useState<Term>(1);
  const still = !!useReducedMotion();
  const mineAt = all.findIndex((p) => p.code === me.plan.code);
  const nextUp = all[mineAt + 1]?.code ?? null;
  const best = all.map((p) => ({ p, s: savingOf(p) })).filter((x) => x.s !== null).sort((a, z) => (z.s! > a.s! ? 1 : -1))[0];
  const top = mineAt === all.length - 1;
  const pendingName = all.find((p) => p.code === pendingCode)?.name ?? "the change";
  // a light that follows the pointer across a card (plans-depth.css .price-card::before); the card itself never moves
  const spot = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`); };
  return (
    <LazyMotion features={domMax}>
      <section aria-labelledby="plans-h" className="plan-top grid gap-6 md:gap-8 min-w-0">
        <header className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="grid gap-1.5 min-w-0">
            <h1 id="plans-h" className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Plans</h1>
            <p className="text-[14px] text-ink-2 max-w-[60ch]">{top ? `You are on ${me.plan.name}: every limit lifted, and the most Pantara AI.` : "Every plan posts and takes jobs. Paying runs more at once and adds Pantara AI credits each month."}</p>
          </div>
          {best && <TermSwitch term={term} onTerm={setTerm} save={fmt(best.s!, best.p.currency)} />}
        </header>
        <div id="plans" className="grid md:grid-cols-3 gap-4 md:gap-5 items-stretch scroll-mt-6">
          {all.map((p, i) => {
            const look = PLAN[p.code] ?? PLAN.standard!;
            const h = planHue(p.code);
            const mine = p.code === me.plan.code; const pending = p.code === pendingCode;
            const pick = p.code === nextUp && !pendingCode; const house = p.code === "house";
            const months = term === 6 && sixOf(p) !== null ? 6 : 1;
            const can = !mine && canManage && !pendingCode;
            return (
              <m.article key={p.code} id={`plan-${p.code}`} aria-label={`${p.name}${mine ? ", your plan" : ""}`} data-plan={p.code} onPointerMove={spot}
                initial={still ? false : { y: 36 }} animate={{ y: 0 }} transition={{ duration: 0.75, ease: EASE, delay: 0.08 + i * 0.1 }}
                className={`price-card ${house ? "price-house" : "price-light"} scroll-mt-6 rounded-[24px] p-6 md:p-7 grid gap-5 content-start`} style={{ "--pc": h.solid } as React.CSSProperties}>
                {house && <span aria-hidden className="plan-beam" />}
                <div className="flex flex-wrap items-center justify-between gap-2 min-h-8">
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span aria-hidden className="grid place-items-center size-9 rounded-[11px]" style={{ background: h.solid, color: h.on }}><Icon name={look.mark} size={17} /></span>
                    <b className="font-display font-[800] text-[22px] tracking-[-0.02em] whitespace-nowrap">{p.name}</b>
                  </span>
                  {mine ? <span className="price-tag rounded-full px-3 py-1 text-[12px] font-bold">Your plan</span>
                    : noLimits(p) ? <span className="pq text-[12.5px] font-bold">No limits</span> : null}
                </div>
                <Price p={p} term={term} />
                <p className="pq text-[14.5px] leading-snug min-h-[2.6em]">{look.who}</p>
                <div className="pass-cta mt-auto min-h-12" data-look={pick ? "pick" : house ? "light" : "ink"}>
                  {can ? (
                    <ActForm action={subscribeAction} submit={p.code === "standard" ? "Move to Free" : months === 6 ? `Choose ${p.name} for six months` : `Choose ${p.name}`}
                      tone={pick ? "brand" : "dark"} className="[&>div]:mt-0" follow={false}>
                      <input type="hidden" name="plan" value={p.code} /><input type="hidden" name="months" value={String(months)} />
                    </ActForm>
                  ) : mine ? <span className="price-here flex items-center justify-center h-12 rounded-full text-[14px] font-semibold">You are on {p.name}</span>
                    // never a blank where the button stands (user 2026-11-28): the plan waiting for its payment says so, the others say why they wait
                    : pending ? <span className="price-tag flex items-center justify-center h-12 rounded-full text-[14px] font-bold">Waiting for your payment</span>
                    : <span className="price-here pq flex items-center justify-center text-center min-h-12 px-4 py-2 rounded-full text-[13.5px] font-semibold">{!canManage ? "Only an owner changes the plan" : `Held while ${pendingName} waits for payment`}</span>}
                </div>
              </m.article>
            );
          })}
        </div>
        <a href="#ladder" className="justify-self-center inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-2 hover:text-ink transition-colors">See what each plan includes<Icon name="chevron" size={14} className="rotate-90" /></a>
      </section>
    </LazyMotion>
  );
}
