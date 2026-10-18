import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { plans, premiumOf } from "@/modules/premium/queries";
import { capHolders } from "@/modules/premium/premium-queries";
import { Hero } from "@/modules/premium/ui/Hero";
import { platformText } from "@/modules/admin/queries";
import { Cards } from "@/modules/premium/ui/Cards";
import { H } from "@/ui/proto";

export const metadata = { title: "Plans" };

export default async function Premium() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/premium");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Plans" />;
  const [all, me, holders] = await Promise.all([plans(), premiumOf(actor.companyId), capHolders(actor.companyId)]);
  const canManage = allowed(actor, "company.manage_members", null);
  const live = me.subscriptions.find((s) => s.state === "active" || s.state === "pending");
  const pendingCode = live?.state === "pending" ? live.plan_code : null;
  return (
    <div className="grid gap-8 pt-2 min-w-0">
      <Hero all={all} me={me} live={live} canCancel={canManage.ok} holders={holders} bank={live?.state === "pending" && live.rail === "manual" ? await platformText("bank_details") : null} tz={actor.settings} />
      <section className="grid gap-3" aria-labelledby="plans-h">
        <H sub={!canManage.ok ? "Only an owner changes the plan." : pendingCode ? "A change waits until its payment is confirmed; withdraw it above to choose another." : "A new plan starts when its payment is confirmed. Every cap and the fee change with it."}><span id="plans-h">Choose a plan</span></H>
        <Cards all={all} me={me} canManage={canManage.ok} pendingCode={pendingCode} />
      </section>
    </div>
  );
}
