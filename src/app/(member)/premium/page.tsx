import { redirect } from "next/navigation";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { plans, premiumOf } from "@/modules/premium/queries";
import { capHolders } from "@/modules/premium/premium-queries";
import { Hero } from "@/modules/premium/ui/Hero";
import { Caps } from "@/modules/premium/ui/Caps";
import { Allows } from "@/modules/premium/ui/Allows";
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
  return (
    <div className="grid gap-10 pt-2 min-w-0">
      <Hero all={all} me={me} live={live} canCancel={canManage.ok} />
      <Caps all={all} me={me} holders={holders} />
      <Allows all={all} me={me} />
      <section className="grid gap-3">
        <H sub="A plan changes only when a payment is confirmed or an operator records one.">The plans</H>
        {!canManage.ok && <p className="text-[12.5px] text-ink-2">Only an owner changes the plan.</p>}
        <Cards all={all} me={me} canManage={canManage.ok} pending={!!live?.state?.includes("pending")} />
      </section>
    </div>
  );
}
