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
import { Tilt } from "@/ui/fx/Tilt";
import { Ceiling } from "./Ceiling";
import { capsOf, feePct, CAP_NAMES, type PlanRow, type Mine, type CapKey, type Holders } from "./types";
import { capWord } from "@/core/plan-shape";
import "./plans-depth.css";

type Sub = Mine["subscriptions"][number];
// each plan's hero light and membership card: House violet with gold foil, Operator gold, Free green
const CARD: Record<string, { glow: string; card: string; ink: string; foil: string; chip: string; shadow: string; title: string }> = {
  house: { glow: "var(--color-gold-lit)", card: "linear-gradient(135deg, #3b2470, #160c27 55%, #2a1650)", ink: "var(--color-oink)", foil: "linear-gradient(100deg, #f6dd8a, #e0b843 40%, #fff3c4 60%, #c79a18)", chip: "linear-gradient(135deg, #f6dd8a, #b08514)", shadow: "rgba(139,71,224,.6)", title: "linear-gradient(100deg, var(--color-gold-lit), #ffb37a 45%, var(--color-d-fe-room))" },
  operator: { glow: "var(--color-brand)", card: "linear-gradient(135deg, #f6dd8a, #e0b843 45%, #b08514)", ink: "var(--color-ink)", foil: "linear-gradient(100deg, #1b1420, #4a3410 60%, #1b1420)", chip: "linear-gradient(135deg, #fff3c4, #c79a18)", shadow: "rgba(199,154,24,.65)", title: "linear-gradient(100deg, #e0b843, #ffe08a 50%, #fff3c4)" },
  standard: { glow: "var(--color-d-it)", card: "linear-gradient(135deg, #6ee7b0, #12b76a 50%, #0b7f4b)", ink: "var(--color-ink)", foil: "linear-gradient(100deg, #0b2a1c, #0b5a36 60%, #0b2a1c)", chip: "linear-gradient(135deg, #e7fff3, #7bd8aa)", shadow: "rgba(18,183,106,.55)", title: "linear-gradient(100deg, #34d399, #a7f3d0 55%, #ecfdf5)" },
};
const price = (p: PlanRow) => (p.monthly_minor === 0n ? "Free" : `${fmt(p.monthly_minor, p.currency)} a month`);

function Meter({ label, used, cap, over, sub }: { label: string; used: number; cap: number; over: boolean; sub?: string }) {
  return (
    <div className="plan-meter rounded-[18px] bg-surface text-ink px-4 py-3.5 grid gap-2 content-between min-w-0">
      <span className="text-[12.5px] font-semibold text-ink-2">{label}</span>
      <span className="font-display font-[800] text-[26px] leading-none tracking-[-0.03em]" style={{ color: over ? "var(--color-disputed-deep)" : undefined }}>{used.toLocaleString("en-GB")}<span className="text-[14px] text-ink-3 font-semibold">{Number.isFinite(cap) ? ` of ${capWord(cap)}` : ", no limit"}</span></span>
      <span aria-hidden className="h-2 rounded-full bg-sunk overflow-hidden shadow-[inset_0_1px_2px_rgba(29,19,32,.15)]"><span className="plan-fill block h-full rounded-full" style={{ width: `${Number.isFinite(cap) ? Math.min(100, (used / Math.max(1, cap)) * 100) : 100}%`, opacity: Number.isFinite(cap) ? 1 : 0.3, background: over ? "var(--color-disputed)" : "linear-gradient(90deg, var(--color-verified), var(--color-d-it))" }} /></span>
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
  const look = CARD[me.plan.code] ?? CARD.standard!;
  const ending = live?.state === "active" && live.cancelled_at && live.period_end ? live.period_end : null; // cancelled, running to the end of the paid month (25 T-24)
  const liveName = live ? live.plan_code.charAt(0).toUpperCase() + live.plan_code.slice(1) : "";
  return (
    <PRoom tone="dark" className="grid gap-6 overflow-hidden">
      <span aria-hidden className="pointer-events-none absolute -top-40 -right-32 w-[560px] h-[560px] rounded-full -z-10 opacity-60" style={{ background: `radial-gradient(closest-side, color-mix(in oklab, ${h.solid} 70%, transparent), transparent)` }} />
      <span aria-hidden className="pointer-events-none absolute -bottom-48 left-1/4 w-[520px] h-[520px] rounded-full -z-10 opacity-35" style={{ background: `radial-gradient(closest-side, ${look.glow}, transparent)` }} />
      <div className="grid gap-6 lg:grid-cols-[1fr_auto] items-center">
      <div className="grid gap-3 rise-stagger">
        <Label tone="var(--color-gold-lit)" className="tracking-[0.18em]">Plans</Label>
        <h1 className="font-display font-[800] text-[34px] md:text-[48px] leading-[0.95] tracking-[-0.04em] flex items-center gap-3 flex-wrap">
          <span aria-hidden className="hidden sm:inline-block w-6 h-6 rounded-full shrink-0" style={{ background: h.room, boxShadow: `inset 0 0 0 4px ${h.solid}` }} />You are on <span className="bg-clip-text text-transparent pb-1" style={{ backgroundImage: look.title }}>{me.plan.name}</span>
        </h1>
        <p className="flex flex-wrap items-center gap-2 text-[15px] md:text-[17px] leading-[1.4]">
          <span className="rounded-full px-3.5 py-1.5 font-semibold" style={{ background: "rgba(255,255,255,.1)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.16)" }}><b className="text-[var(--color-gold-lit)]">{mine ? price(mine) : ""}</b></span> ·
          <span className="rounded-full px-3.5 py-1.5" style={{ background: "rgba(255,255,255,.1)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.16)" }}><b>{mine ? feePct(mine) : ""}</b> fee on work you post and pay for.</span>
        </p>
        <p className="text-[14px] max-w-[60ch] text-oink-2">Money buys capacity. <b className="text-oink">It cannot buy a better place</b> in anything anybody sees.</p>
        {full.length > 0 && <p className="text-[14px] font-semibold">You are at your limit for {full.map((k) => CAP_NAMES[k].toLowerCase()).join(" and ")}.{lifts ? ` ${lifts.name} lifts it.` : ""}</p>}
      </div>
      <Tilt className="hidden lg:block w-[340px] aspect-[1.586] rounded-[22px] plan-card-in" max={14} style={{ background: look.card, color: look.ink, boxShadow: `0 30px 60px -24px ${look.shadow}, inset 0 0 0 1px rgba(255,255,255,.18)` }}>
        <div aria-hidden className="relative h-full p-6 grid content-between overflow-hidden rounded-[inherit]">
          <span className="absolute inset-0 fx-sheen" />
          <span className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.22em] opacity-80"><span>Pantara</span><span className="w-9 h-7 rounded-[6px]" style={{ background: look.chip }} /></span>
          <span className="font-display font-[800] text-[40px] leading-none tracking-[-0.04em] bg-clip-text text-transparent" style={{ backgroundImage: look.foil }}>{me.plan.name}</span>
          <span className="text-[14px] font-semibold">{mine && mine.monthly_minor !== 0n ? price(mine) : ""}</span>
        </div>
      </Tilt>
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
        <a href="#credits" className="grid rounded-[18px] hover:ring-2 hover:ring-[var(--color-d-cp)]"><Meter label={me.plan.creditsMonthly > 0 && me.credits <= me.plan.creditsMonthly ? "Credits left this month" : "Credits left"} used={me.credits} cap={Math.max(me.plan.creditsMonthly > 0 ? me.plan.creditsMonthly : me.plan.creditsOnce, me.credits) /* a balance kept from before 0075 can pass the plan's grant: never "23,753 of 5,000" */} over={false} sub={me.plan.creditsMonthly > 0 && me.credits > me.plan.creditsMonthly ? `${me.plan.creditsMonthly.toLocaleString("en-GB")} come each month; the rest were kept from before. What they went on, below` : "What they went on, below"} /></a>
      </div>
      {(holders.projects.length > 0 || holders.rooms.length > 0) && (
        <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="What holds your slots">
          <span className="text-[12.5px] font-semibold">Using your slots:</span>
          {holders.projects.map((p) => <Chip key={p.code} href={`/projects/${p.code}`} className="bg-surface max-w-[min(100%,300px)] min-w-0"><span className="truncate" title={p.title}>{p.title}</span></Chip>)}
          {holders.rooms.map((s) => <Chip key={s.slug} href={`/societies/${s.slug}`} className="max-w-full min-w-0"><span className="truncate">{s.name}</span></Chip>)}
          <Link href="/work?side=issued" className="text-[12.5px] font-semibold underline underline-offset-2">your open jobs</Link>
        </div>
      )}
    </PRoom>
  );
}
