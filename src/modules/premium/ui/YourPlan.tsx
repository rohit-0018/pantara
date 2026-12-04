// Your plan, under the stage, as Xeeno drew it (client via the user, 2026-12-01: "the animations for bricks etc is good"): one strip with
// the plan you are on in its own colour, its mark circled by small bricks, what it costs and the fee; then each cap as a cell, its figure
// counting up beside a stack of bricks in the plan's colour, one a slot in use (./Bricks). A plan change asked for and not yet paid is the
// strip's first row, its steps numbered with the one to do now lit, the reference to copy and the way to withdraw it; a cap you are
// against is drawn as a distance to the plan that lifts it (Ceiling); what holds your slots sits at its foot.
import Link from "next/link";
import { fmt } from "@/core/money";
import { Chip } from "@/ui/proto";
import { Pill, Mono } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { cancelPlanAction } from "@/app/_actions/premium";
import { stateWord } from "@/ui/labels";
import { fmtDate, type Fmt } from "@/core/when";
import { planHue, type PlanHue } from "./plan-hue";
import { Ceiling } from "./Ceiling";
import { CountUp } from "./motion";
import { CopyRef } from "./CopyRef";
import { Bricks } from "./Bricks";
import { Orbit } from "./Orbit";
import { capsOf, feePct, CAP_NAMES, type PlanRow, type Mine, type CapKey, type Holders } from "./types";
import { capWord } from "@/core/plan-shape";
import "./plans-depth.css";

type Sub = Mine["subscriptions"][number];
const price = (p: PlanRow) => (p.monthly_minor === 0n ? "Free" : `${fmt(p.monthly_minor, p.currency)} a month`);
const MARK: Record<string, "crown" | "bolt" | "sprout"> = { house: "crown", operator: "bolt" };
const SHORT: Record<CapKey, string> = { open_jobs: "Open jobs", projects: "Open projects", rooms: "Societies" };

/** A step of a change waiting for its payment: its number, and the one to do now lit. */
function Step({ n, now, children }: { n: number; now: boolean; children: React.ReactNode }) {
  return (
    <li className={`plan-step flex items-start gap-3 rounded-[16px] px-4 py-3.5 min-w-0 ${now ? "plan-step-now" : "bg-sunk"}`}>
      <span aria-hidden className="plan-step-n grid place-items-center size-6 shrink-0 rounded-[8px] text-[12.5px] font-bold tabular-nums">{n}</span>
      <div className="grid gap-2 text-[13.5px] text-ink min-w-0">{children}</div>
    </li>
  );
}

/** One cap: its name, how much of it is in use counting up, what the plan allows, and the bricks it stacks. */
function Cap({ k, used, cap, plan, h }: { k: CapKey; used: number; cap: number; plan: string; h: PlanHue }) {
  const open = !Number.isFinite(cap);
  const over = !open && used >= cap;
  return (
    <div className="bg-surface grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-5 min-w-0">
      <div className="grid gap-2.5 content-center min-w-0">
        <span className="text-[13px] font-semibold text-ink-2">{SHORT[k]}</span>
        <span className="flex items-baseline gap-2 flex-wrap">
          <b className="font-display font-[800] text-[40px] leading-none tracking-[-0.04em] tabular-nums" style={over ? { color: "var(--color-disputed-deep)" } : undefined}><CountUp value={used} /></b>
          <span className="text-[13.5px] font-semibold text-ink-2">{k === "rooms" ? "joined" : "open now"}</span>
        </span>
        <span className="justify-self-start rounded-full px-2.5 py-1 text-[12px] font-semibold tabular-nums"
          style={over ? { background: "var(--color-disputed-room)", color: "var(--color-disputed-deep)" } : { background: h.room, color: h.deep, boxShadow: `inset 0 0 0 1px ${h.line}` }}>
          {open ? `Unlimited on ${plan}` : `${used.toLocaleString("en-GB")} of ${capWord(cap)}`}
        </span>
      </div>
      <Bricks used={used} color={h.solid} />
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
  const moving = !!pendingPlan && pendingPlan.code !== me.plan.code;
  const h = planHue(me.plan.code);
  const ending = live?.state === "active" && live.cancelled_at && live.period_end ? live.period_end : null; // cancelled, running to the end of the paid month (25 T-24)
  const liveName = live ? live.plan_code.charAt(0).toUpperCase() + live.plan_code.slice(1) : "";
  return (
    <section aria-labelledby="mine-h" className="grid grid-cols-[minmax(0,1fr)] gap-3 scroll-mt-6 min-w-0">
      <div className="rounded-[24px] bg-surface border border-line overflow-hidden min-w-0">
        {live && (
          // a change asked for, the strip's own first row (user 2026-11-28: "use proper consistent ui", no card of its own): the move named,
          // its steps in turn with the one to do now lit, the reference to copy, and Withdraw under them
          <div className="grid gap-4 px-6 py-5 border-b border-line">
            <div className="flex items-center gap-2.5 flex-wrap">
              <b className="font-display font-[800] text-[20px] tracking-[-0.02em] text-ink">{live.state === "pending" ? `Move to ${liveName}` : liveName}</b>
              {pendingPlan && <span className="text-[14px] text-ink-2">{price(pendingPlan)}</span>}
              <Pill>{stateWord("plan", live.state)}</Pill>
            </div>
            {live.state === "pending" && (
              <ol className="grid gap-2.5 md:grid-cols-3">
                <Step n={1} now>
                  {live.rail === "stripe" ? <span>Pay by card from the link you were sent.</span> : <>
                    <span>Pay by bank transfer quoting</span>
                    <span className="flex items-center gap-1.5 flex-wrap"><Mono className="text-ink font-semibold">{live.rail_ref ?? ""}</Mono>{live.rail_ref && <CopyRef text={live.rail_ref} />}</span>
                    <span className="text-ink-2">{bank ? `Pay into ${bank}.` : "Ask support for the account to pay into."}</span>
                  </>}
                </Step>
                <Step n={2} now={false}>
                  <span className="text-ink-2">{moving ? `You stay on ${me.plan.name} until ${live.rail === "stripe" ? "the payment clears" : "an operator confirms it arrived"}.` : `It starts when ${live.rail === "stripe" ? "the payment clears" : "an operator confirms it arrived"}.`}</span>
                </Step>
                {moving && <Step n={3} now={false}><span className="text-ink-2">You move to {pendingPlan.name}</span></Step>}
              </ol>
            )}
            {ending && <p className="text-[13.5px] text-ink-2">Cancelled. {liveName} runs until {fmtDate(ending, tz)}, the end of the month you paid for; then you are on Free and nothing more is charged.</p>}
            {live.state === "active" && !ending && live.period_end && <p className="text-[13.5px] text-ink-2">Paid until {fmtDate(live.period_end, tz)}; it renews when the next payment is confirmed.</p>}
            {live.state !== "pending" && live.rail_ref && <p className="text-[12.5px] text-ink-2">Reference <Mono>{live.rail_ref}</Mono></p>}
            {canCancel && !ending && <ActForm action={cancelPlanAction} submit={live.state === "pending" ? "Withdraw the request" : "Cancel the plan"} tone="line" className="justify-self-start [&>div]:mt-0"
              confirm={live.state === "pending" ? undefined : `Cancel ${liveName}? You keep it until ${live.period_end ? fmtDate(live.period_end, tz) : "the end of the paid month"}; then Free's caps apply and no more credits come each month.`}><input type="hidden" name="subscriptionId" value={live.id} /></ActForm>}
          </div>
        )}
        <div className="grid lg:grid-cols-[300px_minmax(0,1fr)] min-w-0">
          {/* the plan you are on, in its own colour, its mark circled by bricks */}
          <div className="grid content-between gap-5 p-6 border-b lg:border-b-0 lg:border-r border-line" style={{ background: h.room }}>
            <Orbit mark={MARK[me.plan.code] ?? "sprout"} solid={h.solid} on={h.on} line={h.line} />
            <div className="grid gap-1.5">
              <h2 id="mine-h" className="text-[13px] font-semibold" style={{ color: h.deep }}>Your plan</h2>
              <b className="font-display font-[800] text-[34px] leading-none tracking-[-0.035em]" style={{ color: h.deep }}>{me.plan.name}</b>
              <span className="grid gap-1 pt-1 text-[13.5px]" style={{ color: h.deep }}>
                <b className="text-[15px]">{mine ? price(mine) : ""}</b>
                <span>{mine ? feePct(mine) : ""} fee on work you post and pay for</span>
              </span>
            </div>
          </div>
          {/* how much of it you use, cap by cap */}
          <div className="grid sm:grid-cols-3 gap-px bg-line min-w-0">
            {keys.map((k) => <Cap key={k} k={k} used={me.usage[k]} cap={me.plan.caps[k]} plan={me.plan.name} h={h} />)}
          </div>
        </div>
      </div>
      {full.length > 0 && <p className="text-[14px] font-semibold text-disputed-deep px-1">You are at your limit for {full.map((k) => CAP_NAMES[k].toLowerCase()).join(" and ")}.{lifts ? ` ${lifts.name} lifts it.` : ""}</p>}
      <Ceiling nextName={nextUp?.name ?? null} rows={full.map((k) => ({ key: k, label: CAP_NAMES[k], used: me.usage[k], cap: me.plan.caps[k], next: nextUp ? capsOf(nextUp)[k] ?? null : null }))} />
      {/* what holds the slots, lean (client 2026-12-03: "lean"): the first few, the rest as a count, each chip one short line */}
      {(holders.projects.length > 0 || holders.rooms.length > 0) && (() => {
        const all = [...holders.projects.map((p) => ({ key: `p-${p.code}`, href: `/projects/${p.code}`, name: p.title })), ...holders.rooms.map((s) => ({ key: `s-${s.slug}`, href: `/societies/${s.slug}`, name: s.name }))];
        const shown = all.slice(0, 4), more = all.length - shown.length;
        return (
          <div className="flex items-center gap-2 flex-wrap px-1" role="group" aria-label="What holds your slots">
            <span className="text-[12.5px] font-semibold text-ink-2">Using your slots</span>
            {shown.map((x) => <Chip key={x.key} href={x.href} className="bg-surface max-w-[200px] min-w-0"><span className="truncate" title={x.name}>{x.name}</span></Chip>)}
            {more > 0 && <Chip href="/projects" className="bg-surface">+{more} more</Chip>}
            <Link href="/work?side=issued" className="text-[12.5px] font-semibold text-ink-2 hover:text-ink">Open jobs</Link>
          </div>
        );
      })()}
    </section>
  );
}
