import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { fmt } from "@/core/money";
import { plans, premiumOf } from "@/modules/premium/queries";
import { Room, Display, Lead, Card, Meta, Pill, Figure, Mono } from "@/ui/prim";
import { ActForm } from "@/ui/ActForm";
import { subscribeAction, cancelPlanAction } from "@/app/_actions/premium";
import { stateWord } from "@/ui/labels";

export const metadata = { title: "Plans" };

export default async function Premium() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/premium");
  if (!actor.companyId) redirect("/settings");
  const [all, me] = await Promise.all([plans(), premiumOf(actor.companyId)]);
  const canManage = allowed(actor, "company.manage_members", null);
  const live = me.subscriptions.find((s) => s.state === "active" || s.state === "pending");
  return (
    <div className="grid gap-5 pt-2">
      <Room>
        <Display>Plans and credits</Display>
        <Lead className="mt-2">One price per plan. Caps apply when you act. Credits pay for the assistant, the Studio and scans; they renew monthly with your plan.</Lead>
        <div className="grid md:grid-cols-4 gap-4 mt-5">
          <Figure value={me.plan.name} label="your plan" />
          <Figure value={me.credits} label="credits left this month" source={`${me.plan.creditsMonthly} a month`} />
          <Figure value={`${me.usage.open_jobs} / ${me.plan.caps.open_jobs}`} label="open jobs" />
          <Figure value={`${me.usage.projects} / ${me.plan.caps.projects} · ${me.usage.rooms} / ${me.plan.caps.rooms}`} label="projects · rooms" />
        </div>
        {live && <div className="mt-4 text-[13px]">Subscription: <Pill>{stateWord("plan", live.state)}</Pill> {live.plan_code.charAt(0).toUpperCase() + live.plan_code.slice(1)}{live.rail_ref && <> · reference <Mono>{live.rail_ref}</Mono></>}{live.state === "pending" && (() => { const lp = all.find((p) => p.code === live.plan_code); return <> · {lp ? `${fmt(lp.monthly_minor, lp.currency)} a month` : ""} · {live.rail === "stripe" ? "pay by card from the link you were sent" : `pay by bank transfer quoting the reference above`}; it starts when {live.rail === "stripe" ? "the payment clears" : "an operator confirms receipt"}</>; })()}{canManage.ok && <ActForm action={cancelPlanAction} submit={live.state === "pending" ? "Cancel the request" : "Cancel"} tone="line" className="inline-block ml-3"><input type="hidden" name="subscriptionId" value={live.id} /></ActForm>}</div>}
      </Room>
      {!canManage.ok && <p className="text-[12.5px] text-ink-3">Only an owner changes the plan.</p>}
      <div className="grid md:grid-cols-3 gap-4">{all.map((p) => {
        const caps = p.caps as { open_jobs: number; projects: number; rooms: number }; const f = p.features as { seo_scan?: boolean; reach_depth?: number };
        return (
          <Card key={p.code} tone={p.code === me.plan.code ? "sunk" : "paper"}>
            <Meta>{p.name}{p.code === me.plan.code && <Pill className="ml-2">yours</Pill>}</Meta>
            <div className="font-display font-[800] text-[28px] tracking-[-0.03em] mt-1">{p.monthly_minor === 0n ? "Free" : `${fmt(p.monthly_minor, p.currency)} a month`}</div>
            <ul className="mt-3 text-[13px] grid gap-1"><li>{p.credits_monthly} credits a month</li><li>{caps.open_jobs} open jobs at once</li><li>{caps.projects} projects · {caps.rooms} rooms</li><li>Network reach {f.reach_depth ?? 2} steps</li><li>{f.seo_scan ? "SEO & GEO scans included" : "SEO & GEO scans on credits"}</li><li>Fee {(me.plan.features.fee_bps / 100).toFixed(1).replace(/\.0$/, "")}% on settled work</li></ul>
            {canManage.ok && p.code !== me.plan.code && !live?.state?.includes("pending") && <ActForm action={subscribeAction} submit={p.code === "standard" ? "Move to Standard" : `Choose ${p.name}`} tone={p.code === "standard" ? "line" : "dark"} className="mt-4" follow={false}><input type="hidden" name="plan" value={p.code} /></ActForm>}
          </Card>
        );
      })}</div>
      <p className="text-[12px] text-ink-3">A plan changes only when a payment is confirmed or an operator records one.</p>
    </div>
  );
}
