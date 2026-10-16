// The door of Premium (legacy/src/app/premium/page.tsx): what money buys here in one line, the counts that matter to you now,
// the three plans as rows with their price, and the state of any plan change you asked for.
import { fmt } from "@/core/money";
import { PRoom, Fig } from "@/ui/proto";
import { ButtonLink, Pill, Mono } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { cancelPlanAction } from "@/app/_actions/premium";
import { stateWord } from "@/ui/labels";
import { planHue, PREMIUM_HUE } from "./plan-hue";
import type { PlanRow, Mine, CapKey } from "./types";

type Sub = Mine["subscriptions"][number];

export function Hero({ all, me, live, canCancel }: { all: PlanRow[]; me: Mine; live: Sub | undefined; canCancel: boolean }) {
  const against = (["open_jobs", "projects", "rooms"] as CapKey[]).filter((k) => me.usage[k] >= me.plan.caps[k]).length;
  return (
    <PRoom tone="hue" hue={PREMIUM_HUE} flush className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-6 md:px-10 py-3" style={{ background: "var(--color-d-cp-deep)", color: "var(--color-d-cp-room)" }}>
        <span className="text-[11.5px] uppercase tracking-[0.18em] font-bold">Premium</span>
        <span className="font-mono text-[11.5px]">read from your record, live</span>
      </div>
      <div className="px-6 md:px-10 py-7 md:py-9 grid gap-7">
        <div className="grid gap-4 md:grid-cols-[1.3fr_1fr] md:items-end">
          <h1 className="font-display font-[800] text-[40px] md:text-[60px] leading-[0.92] tracking-[-0.045em]">Plans and credits</h1>
          <p className="text-[15px] md:text-[16px] leading-[1.45]">One price per plan. Caps apply when you act. Credits pay for the assistant, the Studio and scans; they renew monthly with your plan.</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-y-5" style={{ borderTop: "1px solid rgba(0,0,0,.1)" }}>
          {[
            <Fig key="p" value={all.length} label={all.length === 1 ? "plan" : "plans"} size={36} />,
            <Fig key="y" value={me.plan.name} label="your plan" size={36} />,
            <Fig key="a" value={against} label={against === 1 ? "cap you are against" : "caps you are against"} size={36} />,
            <Fig key="c" value={me.credits} label="credits left this month" sub={`${me.plan.creditsMonthly} a month`} size={36} />,
          ].map((f, i) => <div key={i} className="pt-4 pr-4 md:pl-4 md:first:pl-0" style={{ boxShadow: i % 4 ? "inset 1px 0 0 rgba(0,0,0,.1)" : undefined }}>{f}</div>)}
        </div>
        <ButtonLink href="#plans" tone="brand" className="justify-self-start">Compare the plans</ButtonLink>
        <ul className="grid">
          {all.map((p) => { const h = planHue(p.code); return (
            <li key={p.code} style={{ borderTop: "1px solid rgba(0,0,0,.1)" }}>
              <a href={`#plan-${p.code}`} className="flex items-center gap-3 py-3.5 hover:opacity-90">
                <span aria-hidden className="w-5 h-5 rounded-full grid place-items-center shrink-0" style={{ background: h.room, boxShadow: `inset 0 0 0 2px ${h.solid}` }} />
                <span className="font-semibold text-[16px]">{p.name}</span>
                {p.code === me.plan.code && <Pill className="bg-surface">yours</Pill>}
                <span className="ml-auto text-[13px] whitespace-nowrap">{p.monthly_minor === 0n ? <b className="font-display text-[18px]">Free</b> : <><b className="font-display text-[18px]">{fmt(p.monthly_minor, p.currency)}</b> a month</>}</span>
                <span aria-hidden>→</span>
              </a>
            </li>
          ); })}
        </ul>
        {live && (
          <div className="rounded-[20px] bg-surface p-4 md:p-5 text-[13px] text-ink">
            Subscription: <Pill>{stateWord("plan", live.state)}</Pill> {live.plan_code.charAt(0).toUpperCase() + live.plan_code.slice(1)}{live.rail_ref && <> · reference <Mono>{live.rail_ref}</Mono></>}{live.state === "pending" && (() => { const lp = all.find((p) => p.code === live.plan_code); return <> · {lp ? `${fmt(lp.monthly_minor, lp.currency)} a month` : ""} · {live.rail === "stripe" ? "pay by card from the link you were sent" : `pay by bank transfer quoting the reference above`}; it starts when {live.rail === "stripe" ? "the payment clears" : "an operator confirms receipt"}</>; })()}
            {canCancel && <ActForm action={cancelPlanAction} submit={live.state === "pending" ? "Cancel the request" : "Cancel"} tone="line" className="inline-block ml-3"><input type="hidden" name="subscriptionId" value={live.id} /></ActForm>}
          </div>
        )}
      </div>
    </PRoom>
  );
}
