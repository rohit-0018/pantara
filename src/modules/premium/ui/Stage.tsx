"use client";
// The top of Plans, made clear (user 2026-11-28: "make it clear, concise and up to the point, no need to show the features in the main
// price cards"). The page's head as every page's (the name, one line, and at its right For companies or For investors and Monthly or Six
// months), then the plans as price cards in the house's look: the plan, its price (the digits roll when the term changes), who it is for
// and the button (the figure boxes went, the user 2026-12-01: "not needed"); what each includes is the comparison under them (Compare). The investors' two plans are a
// page of their own on the same kind of switch (client via the user, 2026-12-01: "investor plans should be a separate page, just like we
// have the monthly or pay for 6 months, same type of filter"), with what each includes under them; their track never moves the company's
// plan (premium/acts/investor). Each plan wears its own colour so the differences read at a glance (client, the same day: "highlight the
// differences between plans and their colours and the animations"): Free green, Operator gold, House violet, the investors silver and
// gold, as a band across the card's top and a tint over it. Switching between companies and investors runs inside a view transition, as
// the Market's Feed and Grid do (the user, the same day): each card is a slot, so Free turns into Investor and Operator into Investor Pro
// where they stand while House gives way, and the two tables of what each includes turn into each other. The cards lean up into place one
// after another as the page opens, each mark landing after its card, the line and button after it; a light follows the pointer across each, and
// a band of light crosses every card when the term changes. A hovered card never moves (house rule 2026-10-29). The rules are the old
// cards': the next plan up wears the page's one bright button, a change waiting for payment holds every other choice on its track until it
// is paid or withdrawn, and only an owner changes the plan. 2026-12-03 (client): the switch reads For entrepreneurs and For investors; each
// paid card says what its plan is known for (Pantara AI on Operator, Business analytics on House); the investor cards drop their gold edge
// and band, and what each investor plan includes marks, row by row, where Investor Pro differs, read from the plan rows.
import { LazyMotion, domMax, m, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { Approx } from "@/ui/Approx";
import { fmt } from "@/core/money";
import { ActForm, type FormAction } from "@/ui/ActForm";
import { Icon } from "@/ui/icons";
import { subscribeAction, subscribeInvestorAction } from "@/app/_actions/premium";
import { noLimits, PLAN_LEAD } from "./perks";
import { planHue } from "./plan-hue";
import { Roll } from "./motion";
import { plansFor, type PlansFor } from "./plan-views";
import type { PlanRow, Mine } from "./types";
import "./plans-depth.css";

type Term = 1 | 6;
const EASE = [0.16, 1, 0.3, 1] as const;
/** What a price card reads of a plan, a company plan's or an investor plan's. */
type Priced = { code: string; name: string; monthly_minor: bigint; six_months_minor: bigint | null; currency: string };
export type InvestorRow = Priced & { raise_cap_minor: bigint | null };
/** The investor track: its two plans, the one the company is on and the one waiting for its payment. */
export type Investors = { plans: InvestorRow[]; mine: string | null; pending: string | null };
type VT = Document & { startViewTransition?: (update: () => void) => unknown };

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

/** A two-way switch: the pill slides to the side picked (Monthly or Six months, For companies or For investors). */
function Switch<T extends string | number>({ label, value, onPick, options, pill }: { label: string; value: T; onPick: (v: T) => void; options: { v: T; text: string; extra?: React.ReactNode }[]; /** the sliding pill's own name */ pill: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex items-center gap-1 rounded-full p-1 bg-sunk shadow-[inset_0_0_0_1px_var(--color-line)]">
      {options.map((o) => (
        <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v} onClick={() => onPick(o.v)}
          className={`relative inline-flex items-center gap-2 h-10 px-4 rounded-full text-[14px] font-semibold cursor-pointer transition-colors duration-200 motion-reduce:transition-none ${value === o.v ? "text-ink" : "text-ink-2 hover:text-ink"}`}>
          {value === o.v && <m.span layoutId={pill} aria-hidden className="absolute inset-0 rounded-full bg-surface shadow-[0_1px_3px_rgba(27,20,32,0.12),inset_0_0_0_1px_var(--color-line)]" transition={{ type: "spring", bounce: 0.22, duration: 0.5 }} />}
          <span className="relative">{o.text}</span>
          {o.extra}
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
  can: boolean; action: FormAction; submit: string; held: string; /** signed out: where Join goes, in place of the act */ join?: string;
};

/** One price card: its mark and name, the price, who it is for and the button; its slot (i) is its place in the switch's transition. */
function Card({ p, i, term, still, swept, mine, pending, pick, tag, can, action, submit, held, join }: CardProps) {
  const look = PLAN[p.code] ?? PLAN.standard!;
  const lead = PLAN_LEAD[p.code];
  const company = p.code === "standard" || p.code === "operator" || p.code === "house"; // the company cards keep a line for the lead, so their prices align
  const h = planHue(p.code);
  const house = p.code === "house";
  const months = term === 6 && sixOf(p) !== null ? 6 : 1;
  const base = 0.08;
  // leaning up out of the page into place, the mark landing after its card and the line and button after the mark: travel only, never a fade
  const lean = { y: 0, rotateX: 0, scale: 1, transformPerspective: 1100 };
  const enter = still ? {} : { initial: { y: 44, rotateX: 9, scale: 0.97, transformPerspective: 1100 }, animate: lean };
  const after = (from: { y?: number; scale?: number; rotate?: number }) => (still ? {} : { initial: from, animate: { y: 0, scale: 1, rotate: 0 } });
  return (
    <m.article id={`plan-${p.code}`} aria-label={`${p.name}${mine ? ", your plan" : ""}`} data-plan={p.code} onPointerMove={spot}
      {...enter} transition={{ duration: 0.85, ease: EASE, delay: base + i * 0.1 }}
      className={`price-card ${house ? "price-house" : "price-light"} scroll-mt-6 rounded-[24px] p-6 md:p-7 grid gap-5 content-start`} style={{ "--pc": h.solid, viewTransitionName: `plan-slot-${i}`, viewTransitionClass: "plan-card" } as React.CSSProperties}>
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
      {company && (lead ? <span className="flex items-center min-h-7 -mt-2"><span className="price-lead inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[12.5px] font-bold"><Icon name={lead.icon} size={13} />{lead.text}</span></span>
        : <span aria-hidden className="hidden md:block min-h-7 -mt-2" />)}
      <Price p={p} term={term} />
      <m.p className="pq text-[14.5px] leading-snug min-h-[2.6em]" {...after({ y: 14 })} transition={{ duration: 0.7, ease: EASE, delay: base + 0.36 + i * 0.1 }}>{whoOf(p)}</m.p>
      <m.div className="pass-cta mt-auto min-h-12" data-look={pick ? "pick" : house ? "light" : "ink"} {...after({ y: 18 })} transition={{ duration: 0.7, ease: EASE, delay: base + 0.5 + i * 0.1 }}>
        {join ? <Link href={join} className={`btn-depth flex items-center justify-center h-12 rounded-full text-[14.5px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${pick ? "bg-brand text-[#1b1420]" : "btn-dark bg-ink text-paper"}`}>{p.monthly_minor === 0n ? "Join free" : `Join for ${p.name}`}</Link> : can ? (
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

/** What each investor plan includes, row by row as the client's Capital Tab document lists them (Kirill 2026-12-06: "the investor plans
 *  inside the plans tab ... need to work on them"; before that the table had three rows of the seventeen). In groups: reading raises,
 *  ratings, staying informed, your own tools, and what the document promises that is not built yet, said as Coming soon and never as
 *  a thing you get today. A row the plans differ on reads in full ink, and the plan that gives more is marked in its own colour: a line
 *  under its words or its tick; a row they share reads quiet. How far a plan reads comes from its row (raise_cap_minor). */
type IncludeRow = { label: string; of: (p: InvestorRow) => string | boolean };
const pro = (p: InvestorRow) => p.code === "investor_pro";
const INVESTOR_GROUPS: { name: string; soon?: boolean; rows: IncludeRow[] }[] = [
  { name: "Reading raises", rows: [
    { label: "Raises you read", of: (p) => (p.raise_cap_minor ? `Up to ${fmt(p.raise_cap_minor, p.currency).replace(/\.00$/, "")}` : "Every raise") },
    { label: "Read a raise in full, no fee per view", of: () => true },
  ] },
  { name: "Ratings", rows: [
    { label: "Rate and comment on a raise you read", of: () => true },
    { label: "Ratings and comments on every raise", of: (p) => (pro(p) ? "With who gave each" : "Without names") },
    { label: "How many times each raise was viewed", of: pro },
  ] },
  { name: "Staying informed", rows: [
    { label: "New raises that match", of: (p) => (pro(p) ? "Told at once" : "A weekly digest") },
    { label: "A monthly report on Capital", of: () => true },
  ] },
  { name: "Your own tools", rows: [
    { label: "Watch list and pipeline", of: (p) => (pro(p) ? "Notes, stages, reminders" : "A watch list") },
    { label: "Export your notes and history", of: pro },
    { label: "Investor-only societies", of: (p) => (pro(p) ? "Every one, gold-only too" : "Silver and gold ones") },
    { label: "A badge by your name", of: (p) => (pro(p) ? "Gold" : "Silver") },
  ] },
  { name: "Coming soon", soon: true, rows: [
    { label: "Thesis matching", of: () => true },
    { label: "Past investments on your profile", of: () => true },
    { label: "Open calls", of: pro },
    { label: "History and analytics", of: pro },
    { label: "Alerts when a company you backed posts again", of: pro },
  ] },
];

function InvestorIncludes({ plans }: { plans: InvestorRow[] }) {
  return (
    <section id="investor-includes" aria-labelledby="investor-includes-h" className="grid gap-4 scroll-mt-6 min-w-0" style={{ viewTransitionName: "plan-table", viewTransitionClass: "plan-card" } as React.CSSProperties}>
      <h2 id="investor-includes-h" className="font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-none">What each investor plan includes</h2>
      <div role="region" aria-label="The investor plans compared" tabIndex={0} className="rounded-[24px] bg-surface border border-line overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
        <table className="w-full min-w-[520px] border-collapse text-[14px]">
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="text-left px-5 py-4 w-[44%]"><span className="sr-only">What you get</span></th>
              {plans.map((p) => <th key={p.code} scope="col" className="px-4 py-4 text-center"><span className="font-display font-[800] text-[17px] tracking-[-0.02em]" style={{ color: planHue(p.code).deep }}>{p.name}</span></th>)}
            </tr>
          </thead>
          {INVESTOR_GROUPS.map((g) => (
            <tbody key={g.name}>
              <tr className="bg-sunk/60">
                <th scope="colgroup" colSpan={plans.length + 1} className="text-left px-5 py-2.5">
                  {g.soon ? <span className="inline-flex items-center h-6 px-2.5 rounded-full bg-surface text-[11.5px] font-semibold text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]">{g.name}</span>
                    : <span className="text-[12.5px] font-semibold text-ink-2">{g.name}</span>}
                </th>
              </tr>
              {g.rows.map((r) => {
                const vals = plans.map((p) => r.of(p));
                const differs = new Set(vals.map(String)).size > 1;
                const lit = differs && !g.soon; // what is not built yet never reads as today's difference
                return (
                  <tr key={r.label} className="border-t border-line">
                    <th scope="row" className={`text-left px-5 py-3 ${lit ? "font-semibold text-ink" : g.soon ? "font-normal text-ink-2" : "font-normal text-ink-3"}`}>{r.label}</th>
                    {plans.map((p, i) => {
                      const v = vals[i]!;
                      const more = lit && i > 0 && v !== false && String(v) !== String(vals[i - 1]); // what this plan gives over the one before it
                      return (
                        <td key={p.code} className={`px-4 py-3 text-center font-semibold ${lit ? "" : "text-ink-3"}`}>
                          {typeof v === "string" ? <span className={more ? "inv-more" : ""} style={more ? { "--pc": planHue(p.code).solid } as React.CSSProperties : undefined}>{v}</span>
                            : v ? (g.soon
                              // what is coming is an outlined tick in the plan's colour: the filled one is for what you get today
                              ? <><span aria-hidden className="inline-grid place-items-center size-6 rounded-[8px]" style={{ boxShadow: `inset 0 0 0 1.5px ${planHue(p.code).solid}`, color: planHue(p.code).deep }}><Icon name="check" size={14} /></span><span className="sr-only">Coming</span></>
                              : <><span aria-hidden className="price-yes inline-grid place-items-center size-6 rounded-[8px]" style={{ background: planHue(p.code).solid, color: planHue(p.code).on }}><Icon name="check" size={14} /></span><span className="sr-only">Included</span></>)
                            : <span className="text-ink-3">Not included</span>}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
    </section>
  );
}

export function Stage({ all, me, canManage, pendingCode, investors = null, initialFor = "companies" }: { all: PlanRow[]; /** null: read signed out, each card's button joins */ me: Mine | null; canManage: boolean; pendingCode: string | null;
  /** the investor plans, a page of their own on the switch */ investors?: Investors | null; /** the plans the address asked for (?for=investor) */ initialFor?: PlansFor }) {
  const [term, setTerm] = useState<Term>(1);
  const [swept, setSwept] = useState(0);
  const hasInvestors = !!investors && investors.plans.length > 0;
  const [view, setView] = useState<PlansFor>(hasInvestors ? initialFor : "companies");
  const still = !!useReducedMotion();
  // once the plans have been switched, the cards that arrive land at once: the transition carries them, not their own rise
  const [moved, setMoved] = useState(false);
  // an anchor the server never sees (#investor from Capital, #plan-investor_pro) opens the investors' page, then goes to it
  useEffect(() => {
    if (!hasInvestors) return;
    const open = () => {
      const want = plansFor(new URLSearchParams(window.location.search).get("for"), window.location.hash);
      setView(want);
      if (want === "investors" && window.location.hash) requestAnimationFrame(() => document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "start" }));
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [hasInvestors]);
  const onFor = (v: PlansFor) => {
    if (v === view) return;
    const go = () => {
      setMoved(true);
      setView(v);
      const url = new URL(window.location.href);
      if (v === "investors") url.searchParams.set("for", "investor"); else url.searchParams.delete("for");
      url.hash = "";
      window.history.replaceState(window.history.state, "", url);
    };
    // as the Market's Feed and Grid (ViewTabs): the browser carries each card from one view to the other; no View Transitions or reduced
    // motion, it just switches
    const doc = document as VT;
    if (!doc.startViewTransition || still) { go(); return; }
    doc.startViewTransition(() => flushSync(go));
  };
  const mineAt = me ? all.findIndex((p) => p.code === me.plan.code) : -1;
  const join = me ? undefined : "/join?to=/premium";
  const nextUp = all[mineAt + 1]?.code ?? null;
  const shown: Priced[] = view === "investors" ? investors?.plans ?? [] : all;
  const best = shown.map((p) => ({ p, s: savingOf(p) })).filter((x) => x.s !== null).sort((a, z) => (z.s! > a.s! ? 1 : -1))[0];
  const top = mineAt === all.length - 1;
  const pendingName = all.find((p) => p.code === pendingCode)?.name ?? "the change";
  const investorWaits = investors?.plans.find((p) => p.code === investors.pending)?.name ?? "the change";
  const onTerm = (t: Term) => { if (t === term) return; setTerm(t); setSwept((n) => n + 1); };
  return (
    <LazyMotion features={domMax}>
      <section aria-labelledby="plans-h" className="plan-top grid gap-6 md:gap-8 min-w-0" data-for={view}>
        <header className="grid gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div className="grid gap-1.5 min-w-0">
            <h1 id="plans-h" className="font-display font-[800] text-[28px] md:text-[32px] tracking-[-0.035em] leading-none">Plans</h1>
            {/* on the top plan the name alone (user 2026-12-01: "You are on House: every limit lifted ... remove this text") */}
            {view === "investors" ? <p className="text-[14px] text-ink-2 max-w-[60ch]">Read raises on Capital. Your company&apos;s plan stays as it is.</p>
              : !top && <p className="text-[14px] text-ink-2 max-w-[60ch]">Every plan posts and takes jobs. Paying runs more at once and adds Pantara AI credits each month.</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2.5 justify-self-start md:justify-self-end">
            {hasInvestors && <Switch label="Plans for" value={view} onPick={onFor} pill="plan-for-pill" options={[{ v: "companies", text: "For entrepreneurs" }, { v: "investors", text: "For investors" }]} />}
            {best && <Switch label="How you pay" value={term} onPick={onTerm} pill="plan-term-pill"
              options={[{ v: 1, text: "Monthly" }, { v: 6, text: "Six months", extra: <span className="relative rounded-full bg-[color:var(--color-verified)] px-2 py-0.5 text-[11.5px] font-bold text-[#1b1420]">Save up to {fmt(best.s!, best.p.currency)}</span> }]} />}
          </div>
        </header>
        {view === "companies" ? (
          <div id="plans" className="grid md:grid-cols-3 gap-4 md:gap-5 items-stretch scroll-mt-6 [perspective:1400px]">
            {all.map((p, i) => {
              const mine = p.code === me?.plan.code;
              return (
                <Card key={p.code} p={p} i={i} term={term} still={still || moved} swept={swept} mine={mine} pending={p.code === pendingCode} pick={p.code === nextUp && !pendingCode}
                  tag={noLimits(p) ? <span className="pq text-[12.5px] font-bold">No limits</span> : null}
                  join={join} can={!mine && canManage && !pendingCode} action={subscribeAction} submit={p.code === "standard" ? "Move to Free" : `Choose ${p.name}{six}`}
                  held={!canManage ? "Only an owner changes the plan" : `Held while ${pendingName} waits for payment`} />
              );
            })}
          </div>
        ) : investors && (
          // the investors' own page (client via the user 2026-12-01); Capital and its pipeline link here (#investor)
          <section id="investor" aria-labelledby="investor-h" className="grid gap-4 scroll-mt-6 min-w-0">
            <h2 id="investor-h" className="sr-only">For investors</h2>
            <div className="grid md:grid-cols-2 gap-4 md:gap-5 items-stretch [perspective:1400px]">
              {investors.plans.map((p, i) => {
                const mine = p.code === investors.mine;
                return (
                  <Card key={p.code} p={p} i={i} term={term} still={still || moved} swept={swept} mine={mine} pending={p.code === investors.pending} pick={false}
                    tag={p.code === "investor_pro" ? <span className="pq text-[12.5px] font-bold">Every raise</span> : null}
                    join={join} can={!mine && canManage && !investors.pending} action={subscribeInvestorAction} submit={`Choose ${p.name}{six}`}
                    held={!canManage ? "Only an owner changes the plan" : `Held while ${investorWaits} waits for payment`} />
                );
              })}
            </div>
            <InvestorIncludes plans={investors.plans} />
          </section>
        )}
        {view === "companies" && <a href="#ladder" className="justify-self-center inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-2 hover:text-ink transition-colors">See what each plan includes<Icon name="chevron" size={14} className="rotate-90" /></a>}
      </section>
    </LazyMotion>
  );
}
