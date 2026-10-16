import Link from "next/link";
import { NeedsCompany } from "@/ui/NeedsCompany";
import { redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { allowed, sayOnce } from "@/core/authz";
import { fmt } from "@/core/money";
import { moneyBoard } from "@/modules/money/money-queries";
import type { HoldRow } from "@/modules/money/queries";
import { PRoom, H, FieldMark, StateMark, Money } from "@/ui/proto";
import { ActForm } from "@/ui/ActForm";
import { EmptyState } from "@/ui/EmptyState";
import { fundHoldAction } from "@/app/_actions/money";
import { HoldList } from "@/modules/money/ui/HoldList";
import { Hero } from "@/modules/money/ui/money/Hero";
import { WhereItIs } from "@/modules/money/ui/money/WhereItIs";
import { PaidInWhat } from "@/modules/money/ui/money/PaidInWhat";
import { Cascade } from "@/modules/money/ui/money/Cascade";
import { Frozen } from "@/modules/money/ui/money/Frozen";
import { WherePaid } from "@/modules/money/ui/money/WherePaid";
import { Ledger } from "@/modules/money/ui/money/Ledger";
import { Closing } from "@/modules/money/ui/money/Closing";
import { TONE } from "@/modules/money/ui/money/tones";

export const metadata = { title: "Money" };

export default async function Money_() {
  const actor = await viewer();
  if (!actor) redirect("/enter?to=/money");
  if (!actor.companyId) return <NeedsCompany actor={actor} place="Money" />;
  const d = await moneyBoard(actor.companyId);
  const canManage = allowed(actor, "company.manage_members", null);
  const tz = actor.settings;
  const unfunded = d.toFund;
  const canAct = allowed(actor, "company.act", null); // a viewer reads: forms give way to the reason
  const gate = sayOnce(canAct); // the viewer reads the reason once on this page, at the first form in reading order
  const fundGates = unfunded.map(() => gate());
  const payoutGates = canManage.ok ? { remove: d.destinations.map(() => gate()), add: gate(), request: gate() } : { remove: [], add: canAct, request: canAct }; // an owner-only section: not drawn, so it says nothing
  const nothing = d.holds.length === 0 && d.invoices.length === 0;
  return (
    <div className="grid gap-8 pt-2">
      <Hero d={d} />
      {nothing && <EmptyState title="Nothing has moved yet" what="When a job you posted is accepted, the hold shows here to fund. When a job you hold is confirmed, the release shows here." next={{ label: "Open the market", href: "/market" }} />}
      {unfunded.length > 0 && (
        <PRoom id="fund" tone="soft" className="grid gap-4 scroll-mt-20">
          <H sub="Accepted work waiting on your money. The holder starts once it is funded; it releases only when you both confirm.">Waiting for your funding</H>
          <div className="grid gap-2.5 md:grid-cols-2 items-start">{unfunded.map((h: HoldRow, i) => {
            const f = d.fields[h.job_id];
            return (
              <article key={h.id} className="rounded-[20px] bg-surface p-4 grid gap-2.5 min-w-0" style={{ boxShadow: `inset 4px 0 0 ${f?.hue.solid ?? "var(--color-line)"}` }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">{f && <FieldMark id={f.id} hue={f.hue} size={22} />}<span className="font-mono text-[11.5px] text-ink-3">{h.code}</span><StateMark state={h.job_state} size="sm" /></div>
                  <Money minor={h.amount} currency={h.currency} size={18} weight={800} tone={TONE.toFund.deep} />
                </div>
                <Link className="font-display font-[800] text-[16px] tracking-[-0.02em] leading-[1.15] hover:underline" href={`/jobs/${h.code}`}>{h.title}</Link>
                <div className="text-[12.5px] text-ink-2">{fmt(h.amount, h.currency)} · held by {h.payee_name ?? "nobody yet"}{h.rail_ref && <div className="text-ink-3 mt-0.5">Quote <span className="font-mono">{h.rail_ref}</span> on the transfer; an operator confirms receipt.</div>}</div>
                <ActForm gate={fundGates[i]} action={fundHoldAction} submit={h.rail_ref ? "Show instructions again" : h.rail === "stripe" ? "Fund it · pay by card" : h.rail === "usdc" ? "Fund it · USDC instructions" : "Fund it · bank transfer details"} tone="brand" follow={false}><input type="hidden" name="holdId" value={h.id} /></ActForm>
              </article>
            );
          })}</div>
        </PRoom>
      )}
      <WhereItIs d={d} />
      <HoldList id="paid-in" title="Paid in, waiting on confirmation or a dispute" sub="You paid it in. It releases to the holder when you both confirm, or an operator decides a dispute." rows={d.paidIn} figure={d.direction.paidIn} tone={TONE.paidIn} fields={d.fields} tz={tz} empty="You have no money in a hold right now." />
      <HoldList id="held-for-you" title="Held for you, released when you both confirm" sub="The other side paid it in for your work." rows={d.heldForYou} figure={d.direction.heldForYou} tone={TONE.heldForYou} fields={d.fields} tz={tz} empty="Nothing is held for you right now." />
      <HoldList id="settled" title="Settled: received and paid out" sub="Actually moved: released to you, or from you to the holder." rows={d.settled} tone={TONE.received} fields={d.fields} tz={tz} empty="Nothing has settled yet." />
      <PaidInWhat d={d} />
      {!nothing && <Cascade c={d.cascade} />}
      {!nothing && (
        <div className="grid gap-6 md:grid-cols-2 items-start">
          <Frozen rows={d.frozen} tz={tz} />
          {d.refunds.length > 0
            ? <HoldList id="refunds" title="Refunds" sub="Gone back to the company that paid it in." rows={d.refunds} tone={TONE.refund} fields={d.fields} tz={tz} empty="" compact />
            : <section className="grid gap-3 content-start"><H level={3}>Refunds</H><p className="rounded-[20px] bg-sunk p-5 text-[13px] text-ink-2">Nothing has gone back to a payer.</p></section>}
        </div>
      )}
      <WherePaid d={d} tz={tz} canManage={canManage.ok} gates={payoutGates} />
      <Ledger invoices={d.invoices} />
      <Closing />
    </div>
  );
}
