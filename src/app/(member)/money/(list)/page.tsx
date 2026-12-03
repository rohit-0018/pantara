import { NeedsCompany } from "@/ui/NeedsCompany";
import { redirect } from "next/navigation";
import Link from "next/link";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { accountingExport, moneyBoard, moneyList } from "@/modules/money/money-queries";
import { moneyStates } from "@/modules/money/state-queries";
import { WhereItIs } from "@/modules/money/ui/money/WhereItIs";
import { WhenItMoves } from "@/modules/money/ui/money/WhenItMoves";
import { StateRows } from "@/modules/money/ui/money/StateRows";
import { Stands } from "@/modules/money/ui/money/Stands";
import { Breakdown } from "@/modules/money/ui/money/Breakdown";
import { isHoldList, MONEY_LIST, type HoldList as List } from "@/modules/money/queries";
import { EmptyState } from "@/ui/EmptyState";
import { HoldList, paidPick } from "@/modules/money/ui/HoldList";
import { Door, ListDoors } from "@/modules/money/ui/money/Door";
import { Coming, comingOf } from "@/modules/money/ui/money/Coming";
import { Owe, oweOf } from "@/modules/money/ui/money/Owe";
import { InOut } from "@/modules/money/ui/money/InOut";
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
import { roomFor } from "@/modules/money/room";
import { Room } from "@/modules/money/ui/money/Room";

export const metadata = { title: "Money" };

const LISTS: Record<List, { id: string; title: string; tone: keyof typeof TONE }> = {
  toFund: { id: "fund", title: "You owe", tone: "toFund" }, paidInHeld: { id: "paid-in", title: "You paid in, held", tone: "paidIn" },
  heldForYouNow: { id: "held-for-you", title: "Held for your work", tone: "heldForYou" }, paid: { id: "settled", title: "Paid", tone: "received" }, refunds: { id: "refunds", title: "Refunds", tone: "refund" },
};

// Money, redone after the client call of 2026-11-26 (36:56, Kirill: "There is no way a new user is going to understand this ... You need to
// understand what you're getting paid, when you're getting paid, when it lands. Clean data display"): one plain head, then what is coming
// to you and when it lands, what you owe and when, and money in and out by month with the payments under it. The states and the jobs behind
// each stay one fold away at the foot, for whoever wants every figure.
export default async function Money_({ searchParams }: { searchParams: Promise<{ tab?: string; list?: string; before?: string }> }) {
  const sp = await readParams(searchParams);
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/money");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Money" />;
  const tab = isTab(sp.tab) ? sp.tab : "now";
  const list = tab === "now" && isHoldList(sp.list) ? sp.list : null; // one list, all of it, a page at a time (25 F-3)
  const [d, s, paged, owed, bank, room] = await Promise.all([moneyBoard(actor.companyId), moneyStates(actor.companyId), list ? moneyList(actor.companyId, list, sp.before) : null, owedOf(actor.companyId), platformText("bank_details"), roomFor(actor.companyId)]);
  const canManage = allowed(actor, "company.money", null);
  const accounting = await accountingExport(actor.companyId); // House (Plans "Data")
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page, at the first form in reading order
  const fundGates = d.toFund.map(() => gate());
  const payoutGates = tab !== "payouts" ? null : canManage.ok ? { remove: d.destinations.map(() => gate()), add: gate(), request: gate() } : { remove: [], add: canAct, request: canAct }; // an owner-only section: not drawn, so it says nothing
  const nothing = d.n.all === 0 && d.invoices.length === 0 && s.outside.length === 0 && owed.length === 0;
  const seeAll = (l: List) => (d.n[l] > MONEY_LIST ? { href: `/money?list=${l}#${LISTS[l].id}`, label: `See all ${d.n[l]}` } : null);
  const workInvoice = Object.fromEntries(d.invoices.filter((i) => i.kind === "work").map((i) => [i.code, i.number]));
  // the four answers on the head (2026-11-28), each the sum its section shows
  const figs = [
    // each on its own flat room in the landing's colours (the user, 2026-12-03)
    { href: "/money#coming", by: comingOf(d, s, tz).total, label: "coming to you", tone: "var(--color-verified-deep)", room: "var(--color-verified-room)" },
    { href: "/money?tab=payouts#tabs", by: d.available, label: "ready to pay out", tone: "var(--op-ink)", room: "var(--op-room)" },
    { href: "/money#fund", by: oweOf(d, s, owed).total, label: "you owe", tone: "var(--color-brand-ink)", room: "var(--color-brand-soft)" },
    { href: "/money#history", by: d.direction.received, label: "paid to you", tone: "var(--house-ink)", room: "var(--house-room)" },
  ];
  return (
    // the page walks in (design/11 motion): the head, then the tabs, then whichever reading is open; travel only
    <div className="grid gap-8 pt-2 min-w-0">
      <div className="arrive grid min-w-0"><Door d={d} canPayOut={canManage.ok && canAct.ok} figs={figs} /></div>
      <div className="arrive" style={{ "--delay": "40ms" } as React.CSSProperties}><Tabs at={tab} counts={{ payouts: d.payouts.length, invoices: d.invoices.length }} /></div>
      {tab === "now" && list && paged && (() => {
        const l = LISTS[list];
        return <div className="arrive grid gap-3" style={{ "--delay": "80ms" } as React.CSSProperties}>
          <Link className="justify-self-start text-[13.5px] font-semibold underline underline-offset-2" href="/money">Back to Money</Link>
          <ListDoors d={d} at={list} />
          <HoldList id={l.id} title={l.title} rows={paged.rows} total={d.n[list]} figure={list === "paid" || list === "refunds" ? undefined : d.direction[list]} tone={TONE[l.tone]} fields={paged.fields} tz={tz}
            invoices={list === "paid" ? workInvoice : undefined} pick={list === "paid" ? paidPick : undefined} empty={{ say: "Nothing here." }}
            more={paged.next ? { href: `/money?list=${list}&before=${paged.next}#${l.id}`, label: `Next ${MONEY_LIST}` } : null} />
          {/* the plan's statement history (Plans "Data"), said under the settled lists, with the way to more */}
          {paged.historyDays ? <p className="text-[12.5px] text-ink-3">Your plan shows the last {paged.historyDays >= 365 ? `${Math.round(paged.historyDays / 365)} years` : `${paged.historyDays} days`} of settled work. <Link href="/premium" className="underline">House shows everything</Link>, and exports it for your accounts.</p>
            : canManage && accounting ? <p className="text-[12.5px] text-ink-3"><a href="/money/export" download className="underline font-semibold text-ink">Export for your accounts (.csv)</a>: every payment in and out, with its fee, for Xero, QuickBooks or a spreadsheet.</p> : null}
        </div>;
      })()}
      {tab === "now" && !list && (nothing
        ? <EmptyState title="Nothing has moved yet" what="When a job you posted is taken, you pay it in here. When work you did is ticked by both sides, it is paid to you here." next={{ label: "Open the market", href: "/market" }} />
        : <div className="grid gap-12 min-w-0">
          {/* how much another job fits, today and once what is coming lands (client call 2026-11-26, 37:22) */}
          {room.rooms.length > 0 && <div className="arrive grid min-w-0" style={{ "--delay": "60ms" } as React.CSSProperties}><Room rooms={room.rooms} landing={room.landing} /></div>}
          <div className="arrive grid min-w-0" style={{ "--delay": "80ms" } as React.CSSProperties}><Coming d={d} s={s} tz={tz} /></div>
          <div className="arrive grid min-w-0" style={{ "--delay": "120ms" } as React.CSSProperties}><Owe d={d} s={s} owed={owed} fundGates={fundGates} tz={tz} bank={bank} /></div>
          <div className="arrive grid min-w-0" style={{ "--delay": "160ms" } as React.CSSProperties}><InOut d={d} tz={tz} /></div>
          {d.refunds.length > 0 && <HoldList id="refunds" title="Refunds" rows={d.refunds} total={d.n.refunds} more={seeAll("refunds")} tone={TONE.refund} fields={d.fields} tz={tz} empty={{ say: "" }} />}
          {/* every figure by state and the jobs behind each, for whoever wants them; the sections above are what a member reads (2026-11-26) */}
          <Breakdown>
            {(d.n.all > 0 || s.outside.length > 0) && <Stands d={d} s={s} />}
            {d.n.all > 0 && <WhereItIs s={s} order={d.currencies} />}
            <WhenItMoves d={d} s={s} />
            {d.n.all > 0 && <StateRows d={d} s={s} /> /* no hold at all: four empty sections say nothing the sections above have not */}
          </Breakdown>
        </div>)}
      {tab === "payouts" && payoutGates && <div className="arrive grid min-w-0" style={{ "--delay": "80ms" } as React.CSSProperties}><WherePaid d={d} tz={tz} canManage={canManage.ok} gates={payoutGates} primary={d.toFund.length === 0} /></div>}
      {tab === "invoices" && <div className="arrive grid min-w-0" style={{ "--delay": "80ms" } as React.CSSProperties}><Ledger invoices={d.invoices} /></div>}
      {tab === "how" && (
        <div className="arrive grid gap-8" style={{ "--delay": "80ms" } as React.CSSProperties}>
          <Closing />
          <Cascade c={d.cascade} />
          {d.positions.length > 1 && <PaidInWhat d={d} />}
        </div>
      )}
    </div>
  );
}
