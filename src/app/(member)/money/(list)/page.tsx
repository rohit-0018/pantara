import { NeedsCompany } from "@/ui/NeedsCompany";
import { redirect } from "next/navigation";
import Link from "next/link";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { accountingExport, moneyBoard, moneyList, fieldsFor, payerGate, type FieldHue } from "@/modules/money/money-queries";
import { PostFace } from "@/modules/jobs/ui/market/PostFace";
import { Money } from "@/ui/proto";
import { fmtDate } from "@/core/when";
import { moneyStates } from "@/modules/money/state-queries";
import { payeeStripeOnView } from "@/modules/money/acts/connect";
import { isHoldList, MONEY_LIST, type HoldList as List } from "@/modules/money/queries";
import { EmptyState } from "@/ui/EmptyState";
import { HoldList, paidPick } from "@/modules/money/ui/HoldList";
import { Door, ListDoors } from "@/modules/money/ui/money/Door";
import { Coming, comingOf } from "@/modules/money/ui/money/Coming";
import { Owe, oweOf, type Faces } from "@/modules/money/ui/money/Owe";
import { InOut, InOutChart } from "@/modules/money/ui/money/InOut";
import { Held, Refunds, Wallet } from "@/modules/money/ui/money/Side";
import { Tabs, isTab } from "@/modules/money/ui/money/Tabs";
import { PaidInWhat } from "@/modules/money/ui/money/PaidInWhat";
import { Cascade } from "@/modules/money/ui/money/Cascade";
import { payeeAccounts } from "@/core/ports/connect";
import { WherePaid } from "@/modules/money/ui/money/WherePaid";
import { Ledger } from "@/modules/money/ui/money/Ledger";
import { Journey } from "@/modules/money/ui/money/Journey";
import { TONE } from "@/modules/money/ui/money/tones";
import { readParams } from "@/core/params";
import { env } from "@/core/env";
import { owedOf } from "@/modules/money/owed";
import { platformText } from "@/modules/admin/queries";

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
  if (tab === "payouts" && payeeAccounts()) await payeeStripeOnView(actor.companyId).catch(() => null); // Stripe may have finished checking since the return (QA 2026-12-11)
  const [d, s, paged, owed, bank] = await Promise.all([moneyBoard(actor.companyId), moneyStates(actor.companyId), list ? moneyList(actor.companyId, list, sp.before) : null, owedOf(actor.companyId), platformText("bank_details")]);
  // where a USDC transfer is sent, as fundHold says it (acts/fund): the host's own address, else the one an operator published
  const usdcTo = tab === "now" && d.toFund.some((h) => h.rail === "usdc") ? env().USDC_TREASURY_ADDRESS || await platformText("usdc_address") : null;
  const canManage = allowed(actor, "company.money", null);
  const accounting = await accountingExport(actor.companyId); // House (Plans "Data")
  const tz = actor.settings;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page, at the first form in reading order
  const payer = d.toFund.length ? await payerGate(actor.personId) : { ok: true as const };
  const fundGates = d.toFund.map((_, i) => (payer.ok ? gate() : i === 0 ? payer : { ok: false as const, why: "" })); // the identity check said once, at the first card (Take-Rate §8)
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
  // each job's own card face for the cards about it (the owner 2026-12-07: "use the actual job card ... that way it's understood it's a job
  // card"): the jobs module's picture face, as the Market and My Work draw it, composed here because Money does not draw another module's card
  const faces: Faces = {};
  if (tab === "now" && !list) {
    const outside = oweOf(d, s, owed).outside;
    const fields: Record<string, FieldHue> = { ...d.fields, ...(await fieldsFor(outside.map((o) => o.job_id))) };
    const draw = (jobId: string, j: { code: string; title: string; price: bigint; currency: string; deadline?: Date | null }) => {
      const f = fields[jobId];
      if (!f) return;
      faces[jobId] = (
        <PostFace compact wide cardBg={f.cardBg} code={j.code} hue={f.hue} fieldId={f.id} fieldName={f.name} title={j.title}
          corner={j.deadline ? <span className="rounded-full px-3 py-1 text-[12px] font-semibold text-white backdrop-blur-md whitespace-nowrap" style={{ background: "rgba(10,6,20,.42)" }}>due {fmtDate(j.deadline, tz)}</span> : undefined}
          money={<Money minor={j.price} currency={j.currency} size={22} weight={800} tone="var(--face-ink)" className="font-display leading-none" />} />
      );
    };
    for (const h of [...d.toFund, ...d.toTick]) draw(h.job_id, { code: h.code, title: h.title, price: h.priceMinor, currency: h.currency, deadline: h.deadline });
    for (const o of outside) draw(o.job_id, { code: o.code, title: o.title, price: o.price, currency: o.currency });
  }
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
        // 2026-12-07 (the owner: "remodel this into a better UI/UX, currently it looks very bad"): two columns, as the record and the shared
        // page lay out. The wide one is what to act on and read, in order: what you owe and the deliveries to confirm, what is coming to
        // you (its bar by how close it is, each stage a press), the payments. The narrow one is the same money at a glance: the balance
        // as a card, in and out by month, what Pantara holds, the refunds. Under 1280 one column. "Room for another job" and the folded
        // breakdown by state went.
        : <div className="arrive grid gap-7 xl:grid-cols-[minmax(0,1fr)_360px] items-start min-w-0" style={{ "--delay": "60ms" } as React.CSSProperties}>
          <div className="max-xl:contents xl:grid xl:gap-9 xl:content-start min-w-0">
            <Owe d={d} s={s} owed={owed} fundGates={fundGates} tz={tz} bank={bank} usdc={usdcTo} faces={faces} />
            <Coming d={d} s={s} tz={tz} />
            <InOut d={d} tz={tz} />
          </div>
          <aside aria-label="Your money at a glance" className="max-xl:contents xl:grid xl:gap-4 xl:content-start min-w-0">
            <Wallet d={d} canPayOut={canManage.ok && canAct.ok} />
            <InOutChart d={d} tz={tz} />
            <Held d={d} />
            <Refunds d={d} tz={tz} more={seeAll("refunds")} />
          </aside>
        </div>)}
      {tab === "payouts" && payoutGates && <div className="arrive grid min-w-0" style={{ "--delay": "80ms" } as React.CSSProperties}><WherePaid d={d} tz={tz} canManage={canManage.ok} gates={payoutGates} stripe={payeeAccounts() !== null} primary={d.toFund.length === 0} />
        {/* the company's own sales, apart from job money (Checklist 25) */}
        <p className="text-[13px] text-ink-2 mt-4">Selling to your own customers? <Link href="/money/links" className="underline underline-offset-2 font-semibold text-ink">Payment links</Link> take card payments straight to your own Stripe account.</p></div>}
      {tab === "invoices" && <div className="arrive grid min-w-0" style={{ "--delay": "80ms" } as React.CSSProperties}><Ledger invoices={d.invoices} companyId={actor.companyId} tz={tz} /></div>}
      {tab === "how" && (
        // the road money travels and, beside it, your last payment as its paper (2026-12-07, the owner: "do how it works the same way")
        <div className="arrive grid gap-7 xl:grid-cols-[minmax(0,1fr)_400px] items-start min-w-0" style={{ "--delay": "80ms" } as React.CSSProperties}>
          <div className="grid gap-9 content-start min-w-0">
            <Journey />
            {d.positions.length > 1 && <PaidInWhat d={d} />}
          </div>
          <aside aria-label="Your last payment" className="xl:sticky xl:top-[76px] min-w-0"><Cascade c={d.cascade} /></aside>
        </div>
      )}
    </div>
  );
}
