import { NeedsCompany } from "@/ui/NeedsCompany";
import { viewer } from "@/core/session";
import { allowed } from "@/core/authz";
import { plans, premiumOf, creditUse, creditPrices, investorPlans, investorOf, topUpOf } from "@/modules/premium/queries";
import { AutoTopUp } from "@/modules/premium/ui/AutoTopUp";
import { strayPlanPayments } from "@/modules/money/queries";
import { strayLine } from "@/modules/money/ui/money/job-lines";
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
import { plansFor } from "@/modules/premium/ui/plan-views";
import { readParams } from "@/core/params";

export const metadata = { title: "Plans", description: "What each Pantara plan costs and what it includes." };

// Plans, made clear (user 2026-11-28: "make it clear, concise and up to the point, no need to show the features in the main price cards;
// below it in a div you can show what features we have in all 3 tiers"): the three price cards, or the two investor plans on their own page
// of the same switch (?for=investor; client via the user 2026-12-01), then what each plan includes side by side, then the plan you are on
// with its bricks, your credits drawn as Xeeno's ring and list, and the questions asked before paying.
export default async function Premium({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) return <SignedOut asked={sp.for} />;
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Plans" />;
  const [all, me, holders, use, inv, invMe, strays, topUp] = await Promise.all([plans(), premiumOf(actor.companyId), capHolders(actor.companyId), creditUse(actor.companyId), investorPlans(), investorOf(actor.companyId),
    Promise.all([strayPlanPayments(actor.companyId, false), strayPlanPayments(actor.companyId, true)]).then((x) => x.flat()), topUpOf(actor.companyId)]); // QA 15 Dec round 5: a plan payment not taken
  const canManage = allowed(actor, "company.plan", null);
  const live = me.subscriptions.find((s) => s.state === "active" || s.state === "pending");
  const pendingCode = live?.state === "pending" ? live.plan_code : null;
  const extra = { houseRaises: HOUSE_FREE_RAISES };
  return (
    // one column the page's width, never its content's: the free belt and the comparison would otherwise widen it past the screen
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12 md:gap-16 pt-2 pb-8 min-w-0">
      {strays.length > 0 && <div className="grid gap-1">{strays.map((x) => <p key={x.ref} className="text-[13px] text-ink-2">{strayLine(x)}</p>)}</div>}
      <Stage all={all} me={me} canManage={canManage.ok} pendingCode={pendingCode} initialFor={plansFor(sp.for)}
        investors={{ plans: investorRows(inv), mine: invMe.plan, pending: invMe.subscriptions.find((s) => s.state === "pending")?.plan_code ?? null }} />
      <Compare plans={all.map((p) => ({ code: p.code, name: p.name }))} groups={compareRows(all, extra)} mine={me.plan.code} />
      <YourPlan all={all} me={me} live={live} canCancel={canManage.ok} holders={holders} bank={live?.state === "pending" && live.rail === "manual" ? await platformText("bank_details") : null} tz={actor.settings} />
      <div className="grid gap-4 min-w-0">
        <Pool u={use} plans={false} id="credits" chart />
        <AutoTopUp t={topUp} canSet={canManage} />
      </div>
      <Faq items={questionsOf(all, use, inv)} />
    </div>
  );
}

const investorRows = (inv: Awaited<ReturnType<typeof investorPlans>>) => inv.map((p) => ({ code: p.code, name: p.name, monthly_minor: p.monthly_minor, six_months_minor: p.six_months_minor, currency: p.currency, raise_cap_minor: p.raise_cap_minor }));

/** Read before joining (status report 2026-12-11, B13): the same cards, comparison and questions; each button joins. */
async function SignedOut({ asked }: { asked?: string }) {
  const [all, inv, prices] = await Promise.all([plans(), investorPlans(), creditPrices()]);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-12 md:gap-16 pt-2 pb-8 min-w-0">
      <Stage all={all} me={null} canManage={false} pendingCode={null} initialFor={plansFor(asked)} investors={{ plans: investorRows(inv), mine: null, pending: null }} />
      <Compare plans={all.map((p) => ({ code: p.code, name: p.name }))} groups={compareRows(all, { houseRaises: HOUSE_FREE_RAISES })} mine="" />
      <Faq items={questionsOf(all, { prices }, inv)} />
    </div>
  );
}
