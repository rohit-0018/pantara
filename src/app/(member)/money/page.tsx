import { NeedsCompany } from "@/ui/NeedsCompany";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { moneyBoard } from "@/modules/money/money-queries";
import { EmptyState } from "@/ui/EmptyState";
import { HoldList } from "@/modules/money/ui/HoldList";
import { Door } from "@/modules/money/ui/money/Door";
import { Tabs, isTab } from "@/modules/money/ui/money/Tabs";
import { PaidInWhat } from "@/modules/money/ui/money/PaidInWhat";
import { Cascade } from "@/modules/money/ui/money/Cascade";
import { WherePaid } from "@/modules/money/ui/money/WherePaid";
import { Ledger } from "@/modules/money/ui/money/Ledger";
import { Closing } from "@/modules/money/ui/money/Closing";
import { TONE } from "@/modules/money/ui/money/tones";
import { readParams } from "@/core/params";

export const metadata = { title: "Money" };

export default async function Money_({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/money");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Money" />;
  const d = await moneyBoard(actor.companyId);
  const tab = isTab(sp.tab) ? sp.tab : "now";
  const canManage = allowed(actor, "company.manage_members", null);
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page, at the first form in reading order
  const fundGates = d.toFund.map(() => gate());
  const payoutGates = tab !== "payouts" ? null : canManage.ok ? { remove: d.destinations.map(() => gate()), add: gate(), request: gate() } : { remove: [], add: canAct, request: canAct }; // an owner-only section: not drawn, so it says nothing
  const nothing = d.holds.length === 0 && d.invoices.length === 0;
  const workInvoice = Object.fromEntries(d.invoices.filter((i) => i.kind === "work").map((i) => [i.code, i.number]));
  return (
    <div className="grid gap-7 pt-2">
      <Door d={d} fundGates={fundGates} canPayOut={canManage.ok && canAct.ok} />
      <Tabs at={tab} counts={{ payouts: d.payouts.length, invoices: d.invoices.length }} />
      {tab === "now" && (nothing
        ? <EmptyState title="Nothing has moved yet" what="When a job you posted is accepted, you pay it in here. When work you hold is ticked by both sides, it is paid to you here." next={{ label: "Open the market", href: "/market" }} />
        : <>
          <div className="grid gap-7 lg:grid-cols-2 items-start">
            <HoldList id="held-for-you" title="Owed to you" rows={d.heldForYouNow} figure={d.direction.heldForYouNow} tone={TONE.heldForYou} fields={d.fields} tz={tz}
              empty={{ say: "Nothing is held for your work right now.", next: { label: "Find work", href: "/market" } }} />
            <HoldList id="paid-in" title="You paid in, held" rows={d.paidInHeld} figure={d.direction.paidInHeld} tone={TONE.paidIn} fields={d.fields} tz={tz}
              empty={{ say: "None of your money is held right now.", next: { label: "Post a job", href: "/jobs/new" } }} />
          </div>
          <HoldList id="settled" title="Paid" rows={[...d.beingSent, ...d.settled]} tone={TONE.received} fields={d.fields} tz={tz} invoices={workInvoice} pick={(r) => (r.iAmPayer ? r.paidMinor : r.payeeMinor ?? r.amount)}
            empty={{ say: "Nothing has been paid yet. Money is paid when both sides tick a job." }} />
          {d.refunds.length > 0 && <HoldList id="refunds" title="Refunds" rows={d.refunds} tone={TONE.refund} fields={d.fields} tz={tz} empty={{ say: "" }} />}
        </>)}
      {tab === "payouts" && payoutGates && <WherePaid d={d} tz={tz} canManage={canManage.ok} gates={payoutGates} primary={d.toFund.length === 0} />}
      {tab === "invoices" && <Ledger invoices={d.invoices} />}
      {tab === "how" && (
        <div className="grid gap-8">
          <Closing />
          <Cascade c={d.cascade} />
          {d.positions.length > 1 && <PaidInWhat d={d} />}
        </div>
      )}
    </div>
  );
}
