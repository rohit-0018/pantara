import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { plans, premiumOf, creditUse, investorPlans, investorOf } from "@/modules/premium/queries";
import { capHolders } from "@/modules/premium/premium-queries";
import { platformText } from "@/modules/admin/queries";
import { Stage } from "@/modules/premium/ui/Stage";
import { YourPlan } from "@/modules/premium/ui/YourPlan";
import { Compare } from "@/modules/premium/ui/Compare";
import { Pool } from "@/modules/premium/ui/Pool";
import { Faq } from "@/modules/premium/ui/Faq";
import { compareRows } from "@/modules/premium/ui/perks";
import { questionsOf } from "@/modules/premium/ui/questions";
import { HOUSE_FREE_RAISES } from "@/modules/jobs/raise-fee";

export const metadata = { title: "Plans" };

// Plans, made clear (user 2026-11-28: "make it clear, concise and up to the point, no need to show the features in the main price cards;
// below it in a div you can show what features we have in all 3 tiers"): the three price cards and the two investor plans under them
// (client 2026-11-30), then what each plan includes side by side,
// then the plan you are on, your credits and the questions asked before paying.
export default async function Premium() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/premium");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Plans" />;
  const [all, me, holders, use, inv, invMe] = await Promise.all([plans(), premiumOf(actor.companyId), capHolders(actor.companyId), creditUse(actor.companyId), investorPlans(), investorOf(actor.companyId)]);
  const canManage = allowed(actor, "company.plan", null);
  const live = me.subscriptions.find((s) => s.state === "active" || s.state === "pending");
  const pendingCode = live?.state === "pending" ? live.plan_code : null;
  const extra = { houseRaises: HOUSE_FREE_RAISES };
  return (
    // one column the page's width, never its content's: the free belt and the comparison would otherwise widen it past the screen
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12 md:gap-16 pt-2 pb-8 min-w-0">
      <Stage all={all} me={me} canManage={canManage.ok} pendingCode={pendingCode}
        investors={{ plans: inv.map((p) => ({ code: p.code, name: p.name, monthly_minor: p.monthly_minor, six_months_minor: p.six_months_minor, currency: p.currency, raise_cap_minor: p.raise_cap_minor })), mine: invMe.plan, pending: invMe.subscriptions.find((s) => s.state === "pending")?.plan_code ?? null }} />
      <Compare plans={all.map((p) => ({ code: p.code, name: p.name }))} groups={compareRows(all, extra)} mine={me.plan.code} />
      <YourPlan all={all} me={me} live={live} canCancel={canManage.ok} holders={holders} bank={live?.state === "pending" && live.rail === "manual" ? await platformText("bank_details") : null} tz={actor.settings} />
      <div className="grid gap-12 lg:gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start">
        <Pool u={use} plans={false} id="credits" />
        <Faq items={questionsOf(all, use)} />
      </div>
    </div>
  );
}
