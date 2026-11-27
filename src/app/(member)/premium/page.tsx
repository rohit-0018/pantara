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
import { Rise } from "@/modules/premium/ui/motion";
import { HOUSE_FREE_RAISES } from "@/modules/jobs/raise-fee";
import { H } from "@/ui/proto";

export const metadata = { title: "Plans" };

export default async function Premium() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/premium");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Plans" />;
  const [all, me, holders, use] = await Promise.all([plans(), premiumOf(actor.companyId), capHolders(actor.companyId), creditUse(actor.companyId)]);
  const canManage = allowed(actor, "company.plan", null);
  const live = me.subscriptions.find((s) => s.state === "active" || s.state === "pending");
  const pendingCode = live?.state === "pending" ? live.plan_code : null;
  return (
    <div className="grid gap-8 pt-2 min-w-0">
      <Hero all={all} me={me} live={live} canCancel={canManage.ok} holders={holders} bank={live?.state === "pending" && live.rail === "manual" ? await platformText("bank_details") : null} tz={actor.settings} />
      {/* fewer words (user 2026-11-27: "any text that is unwanted info in this page remove it like subdescription"): the headings stand
          alone; only a member who cannot change the plan is told why there are no buttons. The fee is in the head's pill. */}
      <section className="grid gap-3" aria-labelledby="plans-h">
        <Cards all={all} me={me} canManage={canManage.ok} pendingCode={pendingCode} extra={{ houseRaises: HOUSE_FREE_RAISES }}
          head={<H mark="var(--color-d-pr)" sub={!canManage.ok ? "Only an owner changes the plan." : undefined}><span id="plans-h">Choose a plan</span></H>} />
      </section>
      <Rise>
        <section id="ladder" className="grid gap-3 scroll-mt-6" aria-labelledby="ladder-h">
          <H mark="var(--color-d-in)"><span id="ladder-h">What each plan allows</span></H>
          <Ladder all={all} now={{ ...me.usage, credits: use.used }} mine={me.plan.code} />
        </section>
      </Rise>
      <div className="grid gap-5 md:grid-cols-2 items-start">
        <Rise><Pool u={use} plans={false} id="credits" /></Rise>
        <Rise at={1}><NeverForSale /></Rise>
      </div>
    </div>
  );
}
