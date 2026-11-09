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
import { planHue } from "./plan-hue";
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
      <span aria-hidden className="h-1.5 rounded-full bg-sunk overflow-hidden"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, (used / Math.max(1, cap)) * 100)}%`, background: over ? "var(--color-disputed)" : "linear-gradient(90deg, var(--color-verified), var(--color-d-it))" }} /></span>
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
    <PRoom tone="dark" className="grid gap-6 overflow-hidden">
      <span aria-hidden className="pointer-events-none absolute -top-40 -right-32 w-[560px] h-[560px] rounded-full -z-10 opacity-60" style={{ background: `radial-gradient(closest-side, color-mix(in oklab, ${h.solid} 70%, transparent), transparent)` }} />
      <span aria-hidden className="pointer-events-none absolute -bottom-48 left-1/4 w-[520px] h-[520px] rounded-full -z-10 opacity-35" style={{ background: "radial-gradient(closest-side, var(--color-gold-lit), transparent)" }} />
      <div className="grid gap-3 rise-stagger">
        <Label tone="var(--color-gold-lit)" className="tracking-[0.18em]">Plans</Label>
        <h1 className="font-display font-[800] text-[34px] md:text-[48px] leading-[0.95] tracking-[-0.04em] flex items-center gap-3 flex-wrap">
          <span aria-hidden className="hidden sm:inline-block w-6 h-6 rounded-full shrink-0" style={{ background: h.room, boxShadow: `inset 0 0 0 4px ${h.solid}` }} />You are on <span className="bg-clip-text text-transparent pb-1" style={{ backgroundImage: `linear-gradient(100deg, var(--color-gold-lit), #ffb37a 45%, ${h.lit})` }}>{me.plan.name}</span>
        </h1>
        <p className="flex flex-wrap items-center gap-2 text-[15px] md:text-[17px] leading-[1.4]">
          <span className="rounded-full px-3.5 py-1.5 font-semibold" style={{ background: "rgba(255,255,255,.1)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.16)" }}><b className="text-[var(--color-gold-lit)]">{mine ? price(mine) : ""}</b></span> ·
          <span className="rounded-full px-3.5 py-1.5" style={{ background: "rgba(255,255,255,.1)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.16)" }}><b>{mine ? feePct(mine) : ""}</b> fee on work you post and pay for.</span>
        </p>
        <p className="text-[14px] max-w-[60ch] text-oink-2">Money buys capacity. <b className="text-oink">It cannot buy a better place</b> in anything anybody sees.</p>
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
            confirm={live.state === "pending" ? undefined : `Cancel ${liveName}? You keep it until ${live.period_end ? fmtDate(live.period_end, tz) : "the end of the paid month"}; then Free's caps and ${all.find((p) => p.code === "standard")?.credits_monthly ?? "its"} monthly credits apply.`}><input type="hidden" name="subscriptionId" value={live.id} /></ActForm>}
        </div>
      )}
      <div className="grid gap-2.5 grid-cols-2 lg:grid-cols-4">
        {keys.map((k) => <Meter key={k} label={CAP_NAMES[k]} used={me.usage[k]} cap={me.plan.caps[k]} over={me.usage[k] >= me.plan.caps[k]} />)}
        <a href="#credits" className="grid rounded-[18px] hover:ring-2 hover:ring-[var(--color-d-cp)]"><Meter label="Credits left this month" used={me.credits} cap={me.plan.creditsMonthly} over={false} sub="What they went on, below" /></a>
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
