// Your plan, under the stage (user 2026-11-28: the page redrawn to sell, so what you are on is no longer its door): one quiet strip with
// the plan you are on in its own colour, what it costs and the fee, then how much of it you use, cap by cap, each bar filling and each
// figure counting up as it comes into view. A plan change asked for and not yet paid is the panel's first row, with its reference to copy
// and the way to withdraw it; a cap you are against is drawn as a distance to the plan that lifts it (Ceiling); what holds your slots sits
// at its foot.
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
import { Ceiling } from "./Ceiling";
import { CountUp } from "./motion";
import { CopyRef } from "./CopyRef";
import { capsOf, feePct, CAP_NAMES, type PlanRow, type Mine, type CapKey, type Holders } from "./types";
import { capWord } from "@/core/plan-shape";
import "./plans-depth.css";

type Sub = Mine["subscriptions"][number];
const price = (p: PlanRow) => (p.monthly_minor === 0n ? "Free" : `${fmt(p.monthly_minor, p.currency)} a month`);
const MARK: Record<string, "crown" | "bolt" | "sprout"> = { house: "crown", operator: "bolt" };

function Meter({ label, used, cap, over, sub, i }: { label: string; used: number; cap: number; over: boolean; sub?: string; i: number }) {
  const pc = Number.isFinite(cap) ? Math.min(100, (used / Math.max(1, cap)) * 100) : 100;
  return (
    <div className="h-full grid gap-2 content-start min-w-0 px-5 py-4" style={{ "--i": i } as React.CSSProperties}>
      <span className="text-[13px] font-semibold text-ink-2">{label}</span>
      <span className="font-display font-[800] text-[30px] leading-none tracking-[-0.03em] tabular-nums" style={{ color: over ? "var(--color-disputed-deep)" : undefined }}>
        <CountUp value={used} /><span className="text-[13.5px] text-ink-3 font-semibold tracking-normal">{Number.isFinite(cap) ? ` of ${capWord(cap)}` : ", no limit"}</span>
      </span>
      <span aria-hidden className="h-2 rounded-full bg-sunk overflow-hidden">
        <span className="plan-fill block h-full rounded-full" style={{ width: `${pc}%`, opacity: Number.isFinite(cap) ? 1 : 0.4, background: over ? "var(--color-disputed)" : "var(--color-verified)" }} />
      </span>
      {sub && <span className="text-[12px] leading-snug text-ink-2">{sub}</span>}
    </div>
  );
}

export function YourPlan({ all, me, live, canCancel, holders, bank = null, tz }: { all: PlanRow[]; me: Mine; live: Sub | undefined; canCancel: boolean; holders: Holders; /** the account a plan transfer is paid into */ bank?: string | null; tz?: Fmt }) {
  const mine = all.find((p) => p.code === me.plan.code);
  const keys: CapKey[] = ["open_jobs", "projects", "rooms"];
  const full = keys.filter((k) => me.usage[k] >= me.plan.caps[k]);
  const lifts = full.length ? all.filter((p) => p.monthly_minor > (mine?.monthly_minor ?? 0n) && full.every((k) => (capsOf(p)[k] ?? 0) > me.plan.caps[k]))[0] ?? null : null;
  const nextUp = all[all.findIndex((p) => p.code === me.plan.code) + 1] ?? null; // the next plan's cap, marked on each bar you are against
  const pendingPlan = live?.state === "pending" ? all.find((p) => p.code === live.plan_code) : undefined;
  const h = planHue(me.plan.code);
  const ending = live?.state === "active" && live.cancelled_at && live.period_end ? live.period_end : null; // cancelled, running to the end of the paid month (25 T-24)
  const liveName = live ? live.plan_code.charAt(0).toUpperCase() + live.plan_code.slice(1) : "";
  const credit = me.plan.creditsMonthly > 0 && me.credits <= me.plan.creditsMonthly ? "Credits left this month" : "Credits left";
  return (
    <section aria-labelledby="mine-h" className="grid grid-cols-[minmax(0,1fr)] gap-3 scroll-mt-6 min-w-0">
      <div className="grid lg:grid-cols-[300px_minmax(0,1fr)] rounded-[24px] bg-surface border border-line overflow-hidden min-w-0">
        {live && (
          // a change asked for, the panel's own first row (user 2026-11-28: "why does it say payment pending on Operator when I'm on House";
          // then "use proper consistent ui", no card of its own and no colour down its edge): the move named, how to pay with the reference
          // to copy, what you are on until it is paid, and Withdraw at the end of the row
          <div className="lg:col-span-2 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center px-6 py-5 border-b border-line">
            <div className="grid gap-1.5 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <b className="text-[15px] font-semibold text-ink">{live.state === "pending" ? `Move to ${liveName}` : liveName}</b>
                {pendingPlan && <span className="text-[14px] text-ink-2">{price(pendingPlan)}</span>}
                <Pill>{stateWord("plan", live.state)}</Pill>
              </div>
              {live.state === "pending" && (live.rail === "stripe"
                ? <p className="text-[13.5px] text-ink-2">Pay by card from the link you were sent. You stay on {me.plan.name} until the payment clears.</p>
                : <p className="flex items-center gap-x-2 gap-y-1.5 flex-wrap text-[13.5px] text-ink-2">
                    <span>Pay by bank transfer quoting</span><Mono className="text-ink font-semibold">{live.rail_ref ?? ""}</Mono>{live.rail_ref && <CopyRef text={live.rail_ref} />}
                    <span>{bank ? `into ${bank}.` : "Ask support for the account to pay into."} {pendingPlan && pendingPlan.code !== me.plan.code ? `You stay on ${me.plan.name} until an operator confirms it arrived.` : `It starts when an operator confirms it arrived.`}</span>
                  </p>)}
              {ending && <p className="text-[13.5px] text-ink-2">Cancelled. {liveName} runs until {fmtDate(ending, tz)}, the end of the month you paid for; then you are on Free and nothing more is charged.</p>}
              {live.state === "active" && !ending && live.period_end && <p className="text-[13.5px] text-ink-2">Paid until {fmtDate(live.period_end, tz)}; it renews when the next payment is confirmed.</p>}
              {live.state !== "pending" && live.rail_ref && <p className="text-[12.5px] text-ink-2">Reference <Mono>{live.rail_ref}</Mono></p>}
            </div>
            {canCancel && !ending && <ActForm action={cancelPlanAction} submit={live.state === "pending" ? "Withdraw the request" : "Cancel the plan"} tone="line" className="[&>div]:mt-0"
              confirm={live.state === "pending" ? undefined : `Cancel ${liveName}? You keep it until ${live.period_end ? fmtDate(live.period_end, tz) : "the end of the paid month"}; then Free's caps apply and no more credits come each month.`}><input type="hidden" name="subscriptionId" value={live.id} /></ActForm>}
          </div>
        )}
        {/* the plan you are on, in its own colour */}
        <div className="grid content-between gap-4 p-6 border-b lg:border-b-0 lg:border-r border-line" style={{ background: h.room }}>
          <div className="grid gap-2">
            <h2 id="mine-h" className="text-[13px] font-semibold" style={{ color: h.deep }}>Your plan</h2>
            <span className="flex items-center gap-3">
              <span aria-hidden className="grid place-items-center size-10 rounded-[12px]" style={{ background: h.solid, color: h.on }}><Icon name={MARK[me.plan.code] ?? "sprout"} size={19} /></span>
              <b className="font-display font-[800] text-[34px] leading-none tracking-[-0.035em]" style={{ color: h.deep }}>{me.plan.name}</b>
            </span>
          </div>
          <div className="grid gap-1 text-[13.5px]" style={{ color: h.deep }}>
            <b className="text-[15px]">{mine ? price(mine) : ""}</b>
            <span>{mine ? feePct(mine) : ""} fee on work you post and pay for</span>
          </div>
        </div>
        {/* how much of it you use */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-px bg-line min-w-0">
          {keys.map((k, i) => <div key={k} className="bg-surface"><Meter i={i} label={CAP_NAMES[k]} used={me.usage[k]} cap={me.plan.caps[k]} over={me.usage[k] >= me.plan.caps[k]} /></div>)}
          <a href="#credits" className="bg-surface transition-colors hover:bg-[color:var(--tint-brand)]">
            <Meter i={3} label={credit} used={me.credits} cap={Math.max(me.plan.creditsMonthly > 0 ? me.plan.creditsMonthly : me.plan.creditsOnce, me.credits) /* a balance kept from before 0075 can pass the plan's grant: never "23,753 of 5,000" */} over={false}
              sub={me.plan.creditsMonthly > 0 && me.credits > me.plan.creditsMonthly ? `${me.plan.creditsMonthly.toLocaleString("en-GB")} a month; the rest kept from before` : undefined} />
          </a>
        </div>
      </div>
      {full.length > 0 && <p className="text-[14px] font-semibold text-disputed-deep px-1">You are at your limit for {full.map((k) => CAP_NAMES[k].toLowerCase()).join(" and ")}.{lifts ? ` ${lifts.name} lifts it.` : ""}</p>}
      <Ceiling nextName={nextUp?.name ?? null} rows={full.map((k) => ({ key: k, label: CAP_NAMES[k], used: me.usage[k], cap: me.plan.caps[k], next: nextUp ? capsOf(nextUp)[k] ?? null : null }))} />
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
