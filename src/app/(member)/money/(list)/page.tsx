import { NeedsCompany } from "@/ui/NeedsCompany";
import { redirect } from "next/navigation";
import Link from "next/link";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { moneyBoard, moneyList, offHold } from "@/modules/money/money-queries";
import { OffHold } from "@/modules/money/ui/money/OffHold";
import { isHoldList, MONEY_LIST, type HoldList as List } from "@/modules/money/queries";
import { EmptyState } from "@/ui/EmptyState";
import { HoldList, paidPick } from "@/modules/money/ui/HoldList";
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

const LISTS: Record<List, { id: string; title: string; tone: keyof typeof TONE }> = {
  toFund: { id: "fund", title: "You owe", tone: "toFund" }, paidInHeld: { id: "paid-in", title: "You paid in, held", tone: "paidIn" },
  heldForYouNow: { id: "held-for-you", title: "Held for your work", tone: "heldForYou" }, paid: { id: "settled", title: "Paid", tone: "received" }, refunds: { id: "refunds", title: "Refunds", tone: "refund" },
};

export default async function Money_({ searchParams }: { searchParams: Promise<{ tab?: string; list?: string; before?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/money");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Money" />;
  const tab = isTab(sp.tab) ? sp.tab : "now";
  const list = tab === "now" && isHoldList(sp.list) ? sp.list : null; // one list, all of it, a page at a time (25 F-3)
  const [d, paged, off] = await Promise.all([moneyBoard(actor.companyId), list ? moneyList(actor.companyId, list, sp.before) : null, offHold(actor.companyId)]);
  const canManage = allowed(actor, "company.money", null);
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page, at the first form in reading order
  const fundGates = d.toFund.map(() => gate());
  const payoutGates = tab !== "payouts" ? null : canManage.ok ? { remove: d.destinations.map(() => gate()), add: gate(), request: gate() } : { remove: [], add: canAct, request: canAct }; // an owner-only section: not drawn, so it says nothing
  const nothing = d.n.all === 0 && d.invoices.length === 0;
  const seeAll = (l: List) => (d.n[l] > MONEY_LIST ? { href: `/money?list=${l}#${LISTS[l].id}`, label: `See all ${d.n[l]}` } : null);
  const workInvoice = Object.fromEntries(d.invoices.filter((i) => i.kind === "work").map((i) => [i.code, i.number]));
  return (
    <div className="grid gap-7 pt-2">
      <Door d={d} fundGates={fundGates} canPayOut={canManage.ok && canAct.ok} />
      <Tabs at={tab} counts={{ payouts: d.payouts.length, invoices: d.invoices.length }} />
      {tab === "now" && list && paged && (() => {
        const l = LISTS[list];
        return <div className="grid gap-3">
          <Link className="justify-self-start text-[13.5px] font-semibold underline underline-offset-2" href="/money">Back to Money</Link>
          <HoldList id={l.id} title={l.title} rows={paged.rows} total={d.n[list]} figure={list === "paid" || list === "refunds" ? undefined : d.direction[list]} tone={TONE[l.tone]} fields={paged.fields} tz={tz}
            invoices={list === "paid" ? workInvoice : undefined} pick={list === "paid" ? paidPick : undefined} empty={{ say: "Nothing here." }}
            more={paged.next ? { href: `/money?list=${list}&before=${paged.next}#${l.id}`, label: `Next ${MONEY_LIST}` } : null} />
        </div>;
      })()}
      {tab === "now" && !list && <OffHold o={off} />}
      {tab === "now" && !list && (nothing
        ? off.total > 0 ? null : <EmptyState title="Nothing has moved yet" what="When a job you posted is accepted, you pay it in here. When work you hold is ticked by both sides, it is paid to you here." next={{ label: "Open the market", href: "/market" }} />
        : <>
          <div className="grid gap-7 lg:grid-cols-2 items-start">
            <HoldList id="held-for-you" title="Held for your work" /* paid in for work you hold, not owed until it is delivered and ticked (26 C-26) */ rows={d.heldForYouNow} total={d.n.heldForYouNow} more={seeAll("heldForYouNow")} figure={d.direction.heldForYouNow} tone={TONE.heldForYou} fields={d.fields} tz={tz}
              empty={{ say: "Nothing is held for your work right now.", next: { label: "Find work", href: "/market" } }} />
            <HoldList id="paid-in" title="You paid in, held" rows={d.paidInHeld} total={d.n.paidInHeld} more={seeAll("paidInHeld")} figure={d.direction.paidInHeld} tone={TONE.paidIn} fields={d.fields} tz={tz}
              empty={{ say: "None of your money is held right now.", next: { label: "Post a job", href: "/jobs/new" } }} />
          </div>
          <HoldList id="settled" title="Paid" rows={[...d.beingSent, ...d.settled]} total={d.n.paid} more={seeAll("paid")} tone={TONE.received} fields={d.fields} tz={tz} invoices={workInvoice} pick={paidPick}
            empty={{ say: "Nothing has been paid yet. Money is paid when both sides tick a job." }} />
          {d.refunds.length > 0 && <HoldList id="refunds" title="Refunds" rows={d.refunds} total={d.n.refunds} more={seeAll("refunds")} tone={TONE.refund} fields={d.fields} tz={tz} empty={{ say: "" }} />}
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
