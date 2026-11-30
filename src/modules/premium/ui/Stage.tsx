"use client";
// The top of Plans, made clear (user 2026-11-28: "make it clear, concise and up to the point, no need to show the features in the main
// price cards; below it in a div you can show what features we have in all 3 tiers; use consistent styling but it should look good with
// animations"). The page's head as every page's (the name, one line, and here Monthly or Six months at its right), then the three plans
// as price cards in the house's look: the plan, its price (the digits roll when the term changes), who it is for and the button, nothing
// more; what each includes is the comparison under them (Compare). House is the dark card with its beam, as House's buttons are. Under
// the three, the two investor plans (client 2026-11-30: "Investor and Investor Pro beside House"), on the same switch: their own track,
// which never moves the company's plan (premium/acts/investor). The cards lean up into place one after another as the page opens (the
// investors' as they come into view), each mark landing after its card, the line and button after it; a light follows the pointer across
// each, and a band of light crosses every card when the term changes. A hovered card never moves (house rule 2026-10-29). The rules are
// the old cards': the next plan up wears the page's one bright button, a change waiting for payment holds every other choice on its track
// until it is paid or withdrawn, and only an owner changes the plan.
import { LazyMotion, domMax, m, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Approx } from "@/ui/Approx";
import { fmt } from "@/core/money";
import { ActForm, type FormAction } from "@/ui/ActForm";
import { Icon } from "@/ui/icons";
import { subscribeAction, subscribeInvestorAction } from "@/app/_actions/premium";
import { noLimits } from "./perks";
import { planHue } from "./plan-hue";
import { Roll } from "./motion";
import type { PlanRow, Mine } from "./types";
import "./plans-depth.css";

type Term = 1 | 6;
const EASE = [0.16, 1, 0.3, 1] as const;
/** What a price card reads of a plan, a company plan's or an investor plan's. */
type Priced = { code: string; name: string; monthly_minor: bigint; six_months_minor: bigint | null; currency: string };
export type InvestorRow = Priced & { raise_cap_minor: bigint | null };
/** The investor track: its two plans, the one the company is on and the one waiting for its payment. */
export type Investors = { plans: InvestorRow[]; mine: string | null; pending: string | null };

/** Each plan's mark and who it is for, in a line. */
const PLAN: Record<string, { mark: "sprout" | "bolt" | "crown" | "chart"; who: string }> = {
  standard: { mark: "sprout", who: "Try Pantara: post and take your first jobs." },
  operator: { mark: "bolt", who: "For a company posting and hiring every week." },
  house: { mark: "crown", who: "Every limit lifted, and the most Pantara AI." },
  investor: { mark: "chart", who: "Read raises on Capital, with a weekly digest of the new ones." },
  investor_pro: { mark: "chart", who: "Read every raise, told at once, with your own pipeline and its export." },
};
/** A plan sold for six months as well as by the month. */
const sixOf = (p: Priced) => (p.six_months_minor !== null && p.monthly_minor > 0n ? p.six_months_minor : null);
/** What six months save against six paid one by one, in money (never a rounded percent), or null. */
const savingOf = (p: Priced) => { const s = sixOf(p); return s !== null && p.monthly_minor * 6n > s ? p.monthly_minor * 6n - s : null; };
/** Who an investor plan is for: Investor reads raises up to its cap. */
const whoOf = (p: Priced & { raise_cap_minor?: bigint | null }) =>
  p.code === "investor" && p.raise_cap_minor ? `Read raises up to ${fmt(p.raise_cap_minor, p.currency)} on Capital, with a weekly digest of the new ones.` : (PLAN[p.code] ?? PLAN.standard!).who;

/** House's crown, chunkier than the line icon (client 2026-11-30): filled, on a band of its own. */
function Crown() {
  return (
    <svg aria-hidden width="21" height="21" viewBox="0 0 24 24" fill="currentColor">
      <path d="M2.9 8.3a1.1 1.1 0 0 1 1.8-1l3.5 2.8 2.9-5.2a1.1 1.1 0 0 1 1.9 0l2.9 5.2 3.5-2.8a1.1 1.1 0 0 1 1.8 1L19.6 16.6H4.4z" />
      <rect x="4.2" y="18" width="15.6" height="2.9" rx="1.45" />
    </svg>
  );
}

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
function Price({ p, term }: { p: Priced; term: Term }) {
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

/** A light that follows the pointer across a card (plans-depth.css .price-card::before); the card itself never moves. */
const spot = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`); };

type CardProps = {
  p: Priced; i: number; term: Term; still: boolean; swept: number; mine: boolean; pending: boolean; pick: boolean; tag?: React.ReactNode;
  /** the investors' row is under the fold: it plays as it comes into view, not as the page opens */ later?: boolean;
  can: boolean; action: FormAction; submit: string; held: string;
};

/** One price card: its mark and name, the price, who it is for and the button. */
function Card({ p, i, term, still, swept, mine, pending, pick, tag, later = false, can, action, submit, held }: CardProps) {
  const look = PLAN[p.code] ?? PLAN.standard!;
  const h = planHue(p.code);
  const house = p.code === "house";
  const months = term === 6 && sixOf(p) !== null ? 6 : 1;
  const base = later ? 0.05 : 0.08;
  // leaning up out of the page into place, the mark landing after its card and the line and button after the mark: travel only, never a fade
  const lean = { y: 0, rotateX: 0, scale: 1, transformPerspective: 1100 };
  const enter = still ? {} : later ? { initial: { y: 44, rotateX: 9, scale: 0.97, transformPerspective: 1100 }, whileInView: lean, viewport: { once: true, margin: "-60px" } } : { initial: { y: 44, rotateX: 9, scale: 0.97, transformPerspective: 1100 }, animate: lean };
  const after = (from: { y?: number; scale?: number; rotate?: number }) => (still ? {} : later ? { initial: from, whileInView: { y: 0, scale: 1, rotate: 0 }, viewport: { once: true, margin: "-60px" } } : { initial: from, animate: { y: 0, scale: 1, rotate: 0 } });
  return (
    <m.article id={`plan-${p.code}`} aria-label={`${p.name}${mine ? ", your plan" : ""}`} data-plan={p.code} onPointerMove={spot}
      {...enter} transition={{ duration: 0.85, ease: EASE, delay: base + i * 0.1 }}
      className={`price-card ${house ? "price-house" : "price-light"} scroll-mt-6 rounded-[24px] p-6 md:p-7 grid gap-5 content-start`} style={{ "--pc": h.solid } as React.CSSProperties}>
      {house && <span aria-hidden className="plan-beam" />}
      {/* a band of light across the card each time the term changes, as the prices roll */}
      {swept > 0 && <span key={swept} aria-hidden className="price-sweep" style={{ "--i": i } as React.CSSProperties} />}
      <div className="flex flex-wrap items-center justify-between gap-2 min-h-8">
        <span className="flex items-center gap-2.5 min-w-0">
          <m.span aria-hidden className={`grid place-items-center rounded-[11px] ${house ? "size-10 price-crown" : "size-9"}`} style={{ background: h.solid, color: h.on }}
            {...after({ scale: 0.5, rotate: -14 })} transition={{ type: "spring", bounce: 0.45, duration: 0.7, delay: base + 0.3 + i * 0.1 }}>
            {house ? <Crown /> : <Icon name={look.mark} size={17} />}
          </m.span>
          <b className="font-display font-[800] text-[22px] tracking-[-0.02em] whitespace-nowrap">{p.name}</b>
        </span>
        {mine ? <span className="price-tag rounded-full px-3 py-1 text-[12px] font-bold">Your plan</span> : tag}
      </div>
      <Price p={p} term={term} />
      <m.p className="pq text-[14.5px] leading-snug min-h-[2.6em]" {...after({ y: 14 })} transition={{ duration: 0.7, ease: EASE, delay: base + 0.36 + i * 0.1 }}>{whoOf(p)}</m.p>
      <m.div className="pass-cta mt-auto min-h-12" data-look={pick ? "pick" : house ? "light" : "ink"} {...after({ y: 18 })} transition={{ duration: 0.7, ease: EASE, delay: base + 0.44 + i * 0.1 }}>
        {can ? (
          <ActForm action={action} submit={submit.replace("{six}", months === 6 ? " for six months" : "")} tone={pick ? "brand" : "dark"} className="[&>div]:mt-0" follow={false}>
            <input type="hidden" name="plan" value={p.code} /><input type="hidden" name="months" value={String(months)} />
          </ActForm>
        ) : mine ? <span className="price-here flex items-center justify-center h-12 rounded-full text-[14px] font-semibold">You are on {p.name}</span>
          // never a blank where the button stands (user 2026-11-28): the plan waiting for its payment says so, the others say why they wait
          : pending ? <span className="price-tag flex items-center justify-center h-12 rounded-full text-[14px] font-bold">Waiting for your payment</span>
          : <span className="price-here pq flex items-center justify-center text-center min-h-12 px-4 py-2 rounded-full text-[13.5px] font-semibold">{held}</span>}
      </m.div>
    </m.article>
  );
}

export function Stage({ all, me, canManage, pendingCode, investors = null }: { all: PlanRow[]; me: Mine; canManage: boolean; pendingCode: string | null; /** the investor plans, beside the company's */ investors?: Investors | null }) {
  const [term, setTerm] = useState<Term>(1);
  const [swept, setSwept] = useState(0);
  const still = !!useReducedMotion();
  const mineAt = all.findIndex((p) => p.code === me.plan.code);
  const nextUp = all[mineAt + 1]?.code ?? null;
  const priced: Priced[] = [...all, ...(investors?.plans ?? [])];
  const best = priced.map((p) => ({ p, s: savingOf(p) })).filter((x) => x.s !== null).sort((a, z) => (z.s! > a.s! ? 1 : -1))[0];
  const top = mineAt === all.length - 1;
  const pendingName = all.find((p) => p.code === pendingCode)?.name ?? "the change";
  const investorWaits = investors?.plans.find((p) => p.code === investors.pending)?.name ?? "the change";
  const onTerm = (t: Term) => { if (t === term) return; setTerm(t); setSwept((n) => n + 1); };
  return (
    <LazyMotion features={domMax}>
      <section aria-labelledby="plans-h" className="plan-top grid gap-6 md:gap-8 min-w-0">
        <header className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="grid gap-1.5 min-w-0">
            <h1 id="plans-h" className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Plans</h1>
            {/* on the top plan the name alone (user 2026-12-01: "You are on House: every limit lifted ... remove this text") */}
            {!top && <p className="text-[14px] text-ink-2 max-w-[60ch]">Every plan posts and takes jobs. Paying runs more at once and adds Pantara AI credits each month.</p>}
          </div>
          {best && <TermSwitch term={term} onTerm={onTerm} save={fmt(best.s!, best.p.currency)} />}
        </header>
        <div id="plans" className="grid md:grid-cols-3 gap-4 md:gap-5 items-stretch scroll-mt-6 [perspective:1400px]">
          {all.map((p, i) => {
            const mine = p.code === me.plan.code;
            return (
              <Card key={p.code} p={p} i={i} term={term} still={still} swept={swept} mine={mine} pending={p.code === pendingCode} pick={p.code === nextUp && !pendingCode}
                tag={noLimits(p) ? <span className="pq text-[12.5px] font-bold">No limits</span> : null}
                can={!mine && canManage && !pendingCode} action={subscribeAction} submit={p.code === "standard" ? "Move to Free" : `Choose ${p.name}{six}`}
                held={!canManage ? "Only an owner changes the plan" : `Held while ${pendingName} waits for payment`} />
            );
          })}
        </div>
        {/* the investor track beside the company's (client 2026-11-30), on the same switch; Capital and its pipeline link here (#investor) */}
        {investors && investors.plans.length > 0 && (
          <section id="investor" aria-labelledby="investor-h" className="grid gap-4 scroll-mt-6 min-w-0">
            <h2 id="investor-h" className="font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-none">For investors</h2>
            <div className="grid md:grid-cols-2 gap-4 md:gap-5 items-stretch [perspective:1400px]">
              {investors.plans.map((p, i) => {
                const mine = p.code === investors.mine;
                return (
                  <Card key={p.code} p={p} i={i} later term={term} still={still} swept={swept} mine={mine} pending={p.code === investors.pending} pick={false}
                    tag={p.code === "investor_pro" ? <span className="pq text-[12.5px] font-bold">Every raise</span> : null}
                    can={!mine && canManage && !investors.pending} action={subscribeInvestorAction} submit={`Choose ${p.name}{six}`}
                    held={!canManage ? "Only an owner changes the plan" : `Held while ${investorWaits} waits for payment`} />
                );
              })}
            </div>
          </section>
        )}
        <a href="#ladder" className="justify-self-center inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-2 hover:text-ink transition-colors">See what each plan includes<Icon name="chevron" size={14} className="rotate-90" /></a>
      </section>
    </LazyMotion>
  );
}
