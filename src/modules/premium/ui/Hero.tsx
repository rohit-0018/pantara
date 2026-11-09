// The door of Plans: the plan you are on, what it costs, and how much of it you use, cap by cap, with the plan that lifts each cap
// named once. A plan change you asked for and have not yet paid for stands here with its reference and the way to withdraw it.
import Link from "next/link";
import { fmt } from "@/core/money";
import { PRoom, Label, Chip } from "@/ui/proto";
import { Pill, Mono } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { cancelPlanAction } from "@/app/_actions/premium";
import { stateWord } from "@/ui/labels";
import { fmtDate, type Fmt } from "@/core/when";
import { PREMIUM_HUE, planHue } from "./plan-hue";
import { Ceiling } from "./Ceiling";
import { capsOf, feePct, CAP_NAMES, type PlanRow, type Mine, type CapKey, type Holders } from "./types";
import { capWord } from "@/core/plan-shape";

type Sub = Mine["subscriptions"][number];
const price = (p: PlanRow) => (p.monthly_minor === 0n ? "Free" : `${fmt(p.monthly_minor, p.currency)} a month`);

function Meter({ label, used, cap, over, sub }: { label: string; used: number; cap: number; over: boolean; sub?: string }) {
  return (
    <div className="rounded-[18px] bg-surface text-ink px-4 py-3.5 grid gap-2 content-start min-w-0">
      <span className="text-[12.5px] font-semibold text-ink-2">{label}</span>
      <span className="font-display font-[800] text-[26px] leading-none tracking-[-0.03em]" style={{ color: over ? "var(--color-disputed-deep)" : undefined }}>{used.toLocaleString("en-GB")}<span className="text-[14px] text-ink-3 font-semibold">{Number.isFinite(cap) ? ` of ${capWord(cap)}` : ", no limit"}</span></span>
      <span aria-hidden className="h-1.5 rounded-full bg-sunk overflow-hidden"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, (used / Math.max(1, cap)) * 100)}%`, background: over ? "var(--color-disputed)" : "var(--color-verified)" }} /></span>
      {sub && <span className="text-[11.5px] text-ink-2">{sub}</span>}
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
  const ending = live?.state === "active" && live.cancelled_at && live.period_end ? live.period_end : null; // cancelled, running to the end of the paid month (25 T-24)
  const liveName = live ? live.plan_code.charAt(0).toUpperCase() + live.plan_code.slice(1) : "";
  return (
    <PRoom tone="hue" hue={PREMIUM_HUE} className="grid gap-6">
      <div className="grid gap-3">
        <Label tone={PREMIUM_HUE.deep} className="tracking-[0.18em]">Plans</Label>
        <h1 className="font-display font-[800] text-[34px] md:text-[48px] leading-[0.95] tracking-[-0.04em] flex items-center gap-3 flex-wrap">
          <span aria-hidden className="hidden sm:inline-block w-6 h-6 rounded-full shrink-0" style={{ background: h.room, boxShadow: `inset 0 0 0 4px ${h.solid}` }} />You are on {me.plan.name}
        </h1>
        <p className="text-[16px] md:text-[18px] leading-[1.4]">{mine ? price(mine) : ""} · {mine ? feePct(mine) : ""} fee on work you post and pay for.</p>
        <p className="text-[14px] max-w-[60ch]" style={{ color: PREMIUM_HUE.deep }}>Money buys capacity. It cannot buy a better place in anything anybody sees.</p>
        {full.length > 0 && <p className="text-[14px] font-semibold">You are at your limit for {full.map((k) => CAP_NAMES[k].toLowerCase()).join(" and ")}.{lifts ? ` ${lifts.name} lifts it.` : ""}</p>}
      </div>
      <Ceiling nextName={nextUp?.name ?? null} rows={full.map((k) => ({ key: k, label: CAP_NAMES[k], used: me.usage[k], cap: me.plan.caps[k], next: nextUp ? capsOf(nextUp)[k] ?? null : null }))} />
      {live && (
        <div className="rounded-[20px] bg-surface text-ink p-4 md:p-5 grid gap-2">
          <div className="flex items-center gap-2 flex-wrap text-[14px]"><Pill>{stateWord("plan", live.state)}</Pill><b>{live.plan_code.charAt(0).toUpperCase() + live.plan_code.slice(1)}</b>{pendingPlan && <span className="text-ink-2">· {price(pendingPlan)}</span>}</div>
          {live.state === "pending" && <p className="text-[13.5px] text-ink-2">{live.rail === "stripe" ? "Pay by card from the link you were sent" : <>Pay by bank transfer quoting <Mono className="text-ink font-semibold">{live.rail_ref ?? ""}</Mono>{bank ? <> into {bank}</> : <>; the account to pay into has not been published yet, so ask support for it</>}</>}. It starts when {live.rail === "stripe" ? "the payment clears" : "an operator confirms it arrived"}.</p>}
          {ending && <p className="text-[13.5px] text-ink-2">Cancelled. {liveName} runs until {fmtDate(ending, tz)}, the end of the month you paid for; then you are on Free and nothing more is charged.</p>}
          {live.state === "active" && !ending && live.period_end && <p className="text-[13.5px] text-ink-2">Paid until {fmtDate(live.period_end, tz)}; it renews when the next payment is confirmed.</p>}
          {live.state !== "pending" && live.rail_ref && <p className="text-[12.5px] text-ink-2">Reference <Mono>{live.rail_ref}</Mono></p>}
          {canCancel && !ending && <ActForm action={cancelPlanAction} submit={live.state === "pending" ? "Withdraw the request" : "Cancel the plan"} tone="line" className="[&>div]:mt-1"
            confirm={live.state === "pending" ? undefined : `Cancel ${liveName}? You keep it until ${live.period_end ? fmtDate(live.period_end, tz) : "the end of the paid month"}; then Free's caps apply and no more credits come each month.`}><input type="hidden" name="subscriptionId" value={live.id} /></ActForm>}
        </div>
      )}
      <div className="grid gap-2.5 grid-cols-2 lg:grid-cols-4">
        {keys.map((k) => <Meter key={k} label={CAP_NAMES[k]} used={me.usage[k]} cap={me.plan.caps[k]} over={me.usage[k] >= me.plan.caps[k]} />)}
        <a href="#credits" className="grid rounded-[18px] hover:ring-2 hover:ring-[var(--color-d-cp)]"><Meter label={me.plan.creditsMonthly > 0 ? "Credits left this month" : "Credits left"} used={me.credits} cap={me.plan.creditsMonthly > 0 ? me.plan.creditsMonthly : Math.max(me.plan.creditsOnce, me.credits) /* credits kept from before 0075 can pass Free's 50 */} over={false} sub="What they went on, below" /></a>
      </div>
      {(holders.projects.length > 0 || holders.rooms.length > 0) && (
        <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="What holds your slots">
          <span className="text-[12.5px] font-semibold">Using your slots:</span>
          {holders.projects.map((p) => <Chip key={p.code} href={`/projects/${p.code}`} className="bg-surface">{p.title}</Chip>)}
          {holders.rooms.map((s) => <Chip key={s.slug} href={`/societies/${s.slug}`}>{s.name}</Chip>)}
          <Link href="/work?side=issued" className="text-[12.5px] font-semibold underline underline-offset-2">your open jobs</Link>
        </div>
      )}
    </PRoom>
  );
}
