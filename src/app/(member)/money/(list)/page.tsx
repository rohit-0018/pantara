import { NeedsCompany } from "@/ui/NeedsCompany";
import { redirect } from "next/navigation";
import Link from "next/link";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { moneyBoard, moneyList } from "@/modules/money/money-queries";
import { moneyStates } from "@/modules/money/state-queries";
import { WhereItIs } from "@/modules/money/ui/money/WhereItIs";
import { WhenItMoves } from "@/modules/money/ui/money/WhenItMoves";
import { StateRows } from "@/modules/money/ui/money/StateRows";
import { Stands } from "@/modules/money/ui/money/Stands";
import { Breakdown } from "@/modules/money/ui/money/Breakdown";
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
import { owedOf } from "@/modules/money/owed";
import { platformText } from "@/modules/admin/queries";
import { OwedToPantara } from "@/modules/money/ui/money/OwedToPantara";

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
  const [d, s, paged, owed] = await Promise.all([moneyBoard(actor.companyId), moneyStates(actor.companyId), list ? moneyList(actor.companyId, list, sp.before) : null, owedOf(actor.companyId)]);
  const canManage = allowed(actor, "company.money", null);
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page, at the first form in reading order
  const fundGates = d.toFund.map(() => gate());
  const payoutGates = tab !== "payouts" ? null : canManage.ok ? { remove: d.destinations.map(() => gate()), add: gate(), request: gate() } : { remove: [], add: canAct, request: canAct }; // an owner-only section: not drawn, so it says nothing
  const nothing = d.n.all === 0 && d.invoices.length === 0 && s.outside.length === 0 && owed.length === 0;
  const seeAll = (l: List) => (d.n[l] > MONEY_LIST ? { href: `/money?list=${l}#${LISTS[l].id}`, label: `See all ${d.n[l]}` } : null);
  const workInvoice = Object.fromEntries(d.invoices.filter((i) => i.kind === "work").map((i) => [i.code, i.number]));
  return (
    // the page walks in (design/11 motion): the door, then the tabs, then whichever reading is open; travel only
    <div className="grid gap-7 pt-2">
      <div className="arrive grid min-w-0"><Door d={d} s={s} fundGates={fundGates} canPayOut={canManage.ok && canAct.ok} tz={tz} list={list} /></div>
      {!list && owed.length > 0 && <div className="arrive grid min-w-0" style={{ "--delay": "30ms" } as React.CSSProperties}><OwedToPantara rows={owed} tz={tz} bank={await platformText("bank_details")} /></div>}
      <div className="arrive" style={{ "--delay": "60ms" } as React.CSSProperties}><Tabs at={tab} counts={{ payouts: d.payouts.length, invoices: d.invoices.length }} /></div>
      {tab === "now" && list && paged && (() => {
        const l = LISTS[list];
        return <div className="arrive grid gap-3" style={{ "--delay": "90ms" } as React.CSSProperties}>
          <Link className="justify-self-start text-[13.5px] font-semibold underline underline-offset-2" href="/money">Back to Money</Link>
          <HoldList id={l.id} title={l.title} rows={paged.rows} total={d.n[list]} figure={list === "paid" || list === "refunds" ? undefined : d.direction[list]} tone={TONE[l.tone]} fields={paged.fields} tz={tz}
            invoices={list === "paid" ? workInvoice : undefined} pick={list === "paid" ? paidPick : undefined} empty={{ say: "Nothing here." }}
            more={paged.next ? { href: `/money?list=${list}&before=${paged.next}#${l.id}`, label: `Next ${MONEY_LIST}` } : null} />
        </div>;
      })()}
      {tab === "now" && !list && (nothing
        ? <EmptyState title="Nothing has moved yet" what="When a job you posted is accepted, you pay it in here. When work you hold is ticked by both sides, it is paid to you here." next={{ label: "Open the market", href: "/market" }} />
        : <div className="arrive grid gap-7" style={{ "--delay": "90ms" } as React.CSSProperties}>
          {/* the door and its road already say what waits and where each payment is; the rest of the reading folds (2026-10-25) */}
          <Breakdown>
            {(d.n.all > 0 || s.outside.length > 0) && <Stands d={d} s={s} />}
            {d.n.all > 0 && <WhereItIs s={s} order={d.currencies} />}
            <WhenItMoves d={d} s={s} />
            {d.n.all > 0 && <StateRows d={d} s={s} /> /* no hold at all: four empty sections say nothing the door has not */}
          </Breakdown>
          {d.refunds.length > 0 && <HoldList id="refunds" title="Refunds" rows={d.refunds} total={d.n.refunds} more={seeAll("refunds")} tone={TONE.refund} fields={d.fields} tz={tz} empty={{ say: "" }} />}
        </div>)}
      {tab === "payouts" && payoutGates && <div className="arrive grid min-w-0" style={{ "--delay": "90ms" } as React.CSSProperties}><WherePaid d={d} tz={tz} canManage={canManage.ok} gates={payoutGates} primary={d.toFund.length === 0} /></div>}
      {tab === "invoices" && <div className="arrive grid min-w-0" style={{ "--delay": "90ms" } as React.CSSProperties}><Ledger invoices={d.invoices} /></div>}
      {tab === "how" && (
        <div className="arrive grid gap-8" style={{ "--delay": "90ms" } as React.CSSProperties}>
          <Closing />
          <Cascade c={d.cascade} />
          {d.positions.length > 1 && <PaidInWhat d={d} />}
        </div>
      )}
    </div>
  );
}
