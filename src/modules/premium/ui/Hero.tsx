// The door of Plans: the plan you are on, what it costs, and how much of it you use, cap by cap, with the plan that lifts each cap
// named once. A plan change you asked for and have not yet paid for stands here with its reference and the way to withdraw it.
// Redrawn 2026-11-27 (user: "redesign this entire thing"): no dark room. One flat panel holds the plan you are on (its name in its own
// scheme, the price and the fee as two quiet pills) beside its membership card; a change waiting for payment is a slim notice with its
// plan's colour down the edge and Withdraw at its end; the caps are one hairline strip of four figures, as Home's tiles read, each
// counting up as it comes into view (user 2026-11-27: the page "very animated", and fewer words: the line on what money cannot buy is
// the panel at the foot of the page).
import Link from "next/link";
import { fmt } from "@/core/money";
import { Chip } from "@/ui/proto";
import { Icon } from "@/ui/icons";
import { Pill, Mono } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { cancelPlanAction } from "@/app/_actions/premium";
import { stateWord } from "@/ui/labels";
import { fmtDate, type Fmt } from "@/core/when";
import { planHue } from "./plan-hue";
import { Tilt } from "@/ui/fx/Tilt";
import { Ceiling } from "./Ceiling";
import { CountUp } from "./motion";
import { capsOf, feePct, CAP_NAMES, type PlanRow, type Mine, type CapKey, type Holders } from "./types";
import { capWord } from "@/core/plan-shape";
import "./plans-depth.css";

type Sub = Mine["subscriptions"][number];
// each plan's membership card, flat (2026-11-23, Kirill's review: no filled gradients, no glows), in the plan's own scheme (globals
// --house-*, --op-*; Kirill 2026-11-27: "two clear colour schemes, one for House and one for Operator"): House soft violet, Operator gold,
// Free green. Its words are each scheme's dark ink in both themes (the night turns --color-ink white, and white on a soft fill does not read).
const CARD: Record<string, { card: string; ink: string; name: string; chip: string }> = {
  house: { card: "var(--house-accent)", ink: "var(--house-on)", name: "var(--house-on)", chip: "rgb(36 20 71 / .2)" },
  operator: { card: "var(--op-accent)", ink: "var(--op-on)", name: "var(--op-on)", chip: "rgb(27 20 32 / .22)" },
  standard: { card: "var(--color-verified)", ink: "#1b1420", name: "#1b1420", chip: "rgb(27 20 32 / .22)" },
};
const price = (p: PlanRow) => (p.monthly_minor === 0n ? "Free" : `${fmt(p.monthly_minor, p.currency)} a month`);
const MARK: Record<string, "crown" | "bolt" | "sprout"> = { house: "crown", operator: "bolt" };

function Meter({ label, used, cap, over, sub }: { label: string; used: number; cap: number; over: boolean; sub?: string }) {
  return (
    <div className="h-full bg-surface text-ink px-4 md:px-5 py-4 grid gap-2.5 content-between min-w-0">
      <span className="text-[13px] font-semibold text-ink-2">{label}</span>
      <span className="font-display font-[800] text-[30px] leading-none tracking-[-0.03em] tabular-nums" style={{ color: over ? "var(--color-disputed-deep)" : undefined }}><CountUp value={used} /><span className="text-[14px] text-ink-3 font-semibold tracking-normal">{Number.isFinite(cap) ? ` of ${capWord(cap)}` : ", no limit"}</span></span>
      <span aria-hidden className="h-1.5 rounded-full bg-sunk overflow-hidden"><span className="plan-fill block h-full rounded-full" style={{ width: `${Number.isFinite(cap) ? Math.min(100, (used / Math.max(1, cap)) * 100) : 100}%`, opacity: Number.isFinite(cap) ? 1 : 0.35, background: over ? "var(--color-disputed)" : "var(--color-verified)" }} /></span>
      {sub && <span className="text-[12px] leading-snug text-ink-2">{sub}</span>}
    </div>
  );
}

export function Hero({ all, me, live, canCancel, holders, bank = null, tz }: { all: PlanRow[]; me: Mine; live: Sub | undefined; canCancel: boolean; holders: Holders; /** the account a plan transfer is paid into */ bank?: string | null; tz?: Fmt }) {
  const mine = all.find((p) => p.code === me.plan.code);
  const keys: CapKey[] = ["open_jobs", "projects", "rooms"];
  const full = keys.filter((k) => me.usage[k] >= me.plan.caps[k]);
  const lifts = full.length ? all.filter((p) => p.monthly_minor > (mine?.monthly_minor ?? 0n) && full.every((k) => (capsOf(p)[k] ?? 0) > me.plan.caps[k]))[0] ?? null : null;
  const nextUp = all[all.findIndex((p) => p.code === me.plan.code) + 1] ?? null; // the next plan's cap, marked on each bar you are against
  const pendingPlan = live?.state === "pending" ? all.find((p) => p.code === live.plan_code) : undefined;
  const h = planHue(me.plan.code);
  const look = CARD[me.plan.code] ?? CARD.standard!;
  const ending = live?.state === "active" && live.cancelled_at && live.period_end ? live.period_end : null; // cancelled, running to the end of the paid month (25 T-24)
  const liveName = live ? live.plan_code.charAt(0).toUpperCase() + live.plan_code.slice(1) : "";
  const ph = pendingPlan ? planHue(pendingPlan.code) : planHue(live?.plan_code ?? me.plan.code);
  return (
    <section aria-labelledby="plan-h" className="grid gap-4">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] items-center rounded-[28px] bg-surface border border-line p-6 md:p-8 min-w-0">
        <div className="grid gap-4 rise-stagger min-w-0">
          <span className="text-[13px] font-semibold text-ink-2">Your plan</span>
          <h1 id="plan-h" className="font-display font-[800] text-[36px] md:text-[54px] leading-[0.95] tracking-[-0.04em]">
            You are on <span style={{ color: h.deep }}>{me.plan.name}</span>
          </h1>
          <p className="flex flex-wrap items-center gap-2 text-[14px] md:text-[15px]">
            <span className="inline-flex items-center h-9 px-4 rounded-full font-bold" style={{ background: h.room, color: h.deep, boxShadow: `inset 0 0 0 1px ${h.line}` }}>{mine ? price(mine) : ""}</span>
            <span className="inline-flex items-center h-9 px-4 rounded-full bg-sunk text-ink-2"><b className="text-ink mr-1">{mine ? feePct(mine) : ""}</b> fee on work you post and pay for</span>
          </p>
          {full.length > 0 && <p className="text-[14px] font-semibold text-disputed-deep">You are at your limit for {full.map((k) => CAP_NAMES[k].toLowerCase()).join(" and ")}.{lifts ? ` ${lifts.name} lifts it.` : ""}</p>}
        </div>
        <Tilt className="hidden lg:block w-[340px] aspect-[1.586] rounded-[22px] plan-card-in plan-member" max={12} style={{ background: look.card, color: look.ink, boxShadow: "inset 0 0 0 1px rgba(255,255,255,.22), 0 24px 48px -24px rgba(27,20,32,.45)" }}>
          <div aria-hidden className="relative h-full p-6 grid content-between overflow-hidden rounded-[inherit]">
            <span className="flex items-center justify-between text-[12.5px] font-semibold opacity-80"><span>Pantara membership</span><span className="grid place-items-center size-8 rounded-[10px]" style={{ background: look.chip }}><Icon name={MARK[me.plan.code] ?? "sprout"} size={16} /></span></span>
            <span className="font-display font-[800] text-[44px] leading-none tracking-[-0.04em]" style={{ color: look.name }}>{me.plan.name}</span>
            <span className="flex items-baseline justify-between gap-3 text-[14px] font-semibold"><span>{mine && mine.monthly_minor !== 0n ? price(mine) : "Free"}</span><span className="text-[12px] opacity-75">{mine ? feePct(mine) : ""} fee</span></span>
          </div>
        </Tilt>
      </div>
      <Ceiling nextName={nextUp?.name ?? null} rows={full.map((k) => ({ key: k, label: CAP_NAMES[k], used: me.usage[k], cap: me.plan.caps[k], next: nextUp ? capsOf(nextUp)[k] ?? null : null }))} />
      {live && (
        // a change asked for: a slim notice with its plan's colour down the edge, what to do, and Withdraw (or Cancel) at its end
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center rounded-[20px] bg-surface border border-line pl-5 pr-4 md:pr-5 py-4" style={{ boxShadow: `inset 4px 0 0 ${ph.solid}` }}>
          <div className="grid gap-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap text-[14px]"><Pill>{stateWord("plan", live.state)}</Pill><b>{liveName}</b>{pendingPlan && <span className="text-ink-2">· {price(pendingPlan)}</span>}</div>
            {live.state === "pending" && <p className="text-[13.5px] text-ink-2">{live.rail === "stripe" ? "Pay by card from the link you were sent" : <>Pay by bank transfer quoting <Mono className="text-ink font-semibold">{live.rail_ref ?? ""}</Mono>{bank ? <> into {bank}</> : <>; ask support for the account to pay into</>}</>}. It starts when {live.rail === "stripe" ? "the payment clears" : "an operator confirms it arrived"}.</p>}
            {ending && <p className="text-[13.5px] text-ink-2">Cancelled. {liveName} runs until {fmtDate(ending, tz)}, the end of the month you paid for; then you are on Free and nothing more is charged.</p>}
            {live.state === "active" && !ending && live.period_end && <p className="text-[13.5px] text-ink-2">Paid until {fmtDate(live.period_end, tz)}; it renews when the next payment is confirmed.</p>}
            {live.state !== "pending" && live.rail_ref && <p className="text-[12.5px] text-ink-2">Reference <Mono>{live.rail_ref}</Mono></p>}
          </div>
          {canCancel && !ending && <ActForm action={cancelPlanAction} submit={live.state === "pending" ? "Withdraw the request" : "Cancel the plan"} tone="line" className="[&>div]:mt-0"
            confirm={live.state === "pending" ? undefined : `Cancel ${liveName}? You keep it until ${live.period_end ? fmtDate(live.period_end, tz) : "the end of the paid month"}; then Free's caps apply and no more credits come each month.`}><input type="hidden" name="subscriptionId" value={live.id} /></ActForm>}
        </div>
      )}
      {/* how much of the plan is used: one hairline strip of four figures, as Home's tiles read */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-[20px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
        {keys.map((k) => <Meter key={k} label={CAP_NAMES[k]} used={me.usage[k]} cap={me.plan.caps[k]} over={me.usage[k] >= me.plan.caps[k]} />)}
        <a href="#credits" className="grid transition-colors [&>div]:hover:bg-[color:var(--tint-brand)]"><Meter label={me.plan.creditsMonthly > 0 && me.credits <= me.plan.creditsMonthly ? "Credits left this month" : "Credits left"} used={me.credits} cap={Math.max(me.plan.creditsMonthly > 0 ? me.plan.creditsMonthly : me.plan.creditsOnce, me.credits) /* a balance kept from before 0075 can pass the plan's grant: never "23,753 of 5,000" */} over={false} sub={me.plan.creditsMonthly > 0 && me.credits > me.plan.creditsMonthly ? `${me.plan.creditsMonthly.toLocaleString("en-GB")} a month; the rest kept from before` : "What they went on, below"} /></a>
      </div>
      {(holders.projects.length > 0 || holders.rooms.length > 0) && (
        <div className="flex items-center gap-2 flex-wrap px-1" role="group" aria-label="What holds your slots">
          <span className="text-[12.5px] font-semibold text-ink-2">Using your slots:</span>
          {holders.projects.map((p) => <Chip key={p.code} href={`/projects/${p.code}`} className="bg-surface max-w-[min(100%,300px)] min-w-0"><span className="truncate" title={p.title}>{p.title}</span></Chip>)}
          {holders.rooms.map((s) => <Chip key={s.slug} href={`/societies/${s.slug}`} className="max-w-full min-w-0"><span className="truncate">{s.name}</span></Chip>)}
          <Link href="/work?side=issued" className="text-[12.5px] font-semibold underline underline-offset-2">your open jobs</Link>
        </div>
      )}
    </section>
  );
}
