import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { plans, premiumOf, creditUse } from "@/modules/premium/queries";
import { capHolders } from "@/modules/premium/premium-queries";
import { Hero } from "@/modules/premium/ui/Hero";
import { platformText } from "@/modules/admin/queries";
import { Cards } from "@/modules/premium/ui/Cards";
import { Ladder } from "@/modules/premium/ui/Ladder";
import { Pool } from "@/modules/premium/ui/Pool";
import { NeverForSale } from "@/modules/premium/ui/NeverForSale";
import { feePct } from "@/modules/premium/ui/types";
import { HOUSE_FREE_RAISES } from "@/modules/jobs/raise-fee";
import { H } from "@/ui/proto";

export const metadata = { title: "Plans" };

export default async function Premium() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/premium");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Plans" />;
  const [all, me, holders, use] = await Promise.all([plans(), premiumOf(actor.companyId), capHolders(actor.companyId), creditUse(actor.companyId)]);
  const fees = [...new Set(all.map(feePct))];
  const canManage = allowed(actor, "company.plan", null);
  const live = me.subscriptions.find((s) => s.state === "active" || s.state === "pending");
  const pendingCode = live?.state === "pending" ? live.plan_code : null;
  return (
    <div className="grid gap-8 pt-2 min-w-0">
      <Hero all={all} me={me} live={live} canCancel={canManage.ok} holders={holders} bank={live?.state === "pending" && live.rail === "manual" ? await platformText("bank_details") : null} tz={actor.settings} />
      <section className="grid gap-3" aria-labelledby="plans-h">
        <H mark="var(--color-d-pr)" sub={!canManage.ok ? "Only an owner changes the plan." : pendingCode ? "A change waits until its payment is confirmed; withdraw it above to choose another." : "A new plan starts once its payment is confirmed."}><span id="plans-h">Choose a plan</span></H>
        <Cards all={all} me={me} canManage={canManage.ok} pendingCode={pendingCode} extra={{ houseRaises: HOUSE_FREE_RAISES }} />
        {fees.length === 1 && <p className="text-[13px] text-ink-2">Every plan pays the same fee on work you post: {fees[0]}, at least 5 and at most 50,000 a job, paid by the buyer on top. The worker keeps the whole price.</p>}
      </section>
      <section id="ladder" className="grid gap-3 scroll-mt-6" aria-labelledby="ladder-h">
        <H mark="var(--color-d-in)" sub="Each cap on one rule, every plan on it, and where you are now."><span id="ladder-h">What each plan allows</span></H>
        <Ladder all={all} now={{ ...me.usage, credits: use.used }} mine={me.plan.code} />
      </section>
      <div className="grid gap-5 md:grid-cols-2 items-start">
        <Pool u={use} plans={false} id="credits" />
        <NeverForSale />
      </div>
    </div>
  );
}
