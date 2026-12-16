// Money paid on top of a held job (Checklist 14.2-14.4), for its two sides: what waits to be paid in, with Pay for the payer; what is
// held, released or given back; and, for the payer, a bonus to add before they confirm, with Pantara's fee on it shown first.
import { ActForm } from "@/ui/ActForm";
import { Field, Input } from "@/ui/prim";
import { H } from "@/ui/proto";
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { fundExtraAction, dropExtraAction, addBonusAction } from "@/app/_actions/money";
import type { Extra } from "../extra-queries";

type Gate = { ok: true } | { ok: false; why: string };
const STATE: Record<string, string> = { pending: "Waiting to be paid in", held: "Paid in, held with the rest", released: "Sent to the worker", refunded: "Given back to the payer", cancelled: "Dropped" };

export function Extras({ jobId, extras, payer, canBonus, currency, bonusFee, gate, tz }: {
  jobId: string; extras: Extra[]; /** the viewer's company pays for the job */ payer: boolean; canBonus: boolean; currency: string;
  /** Pantara's fee on a bonus of 100 (minor units) and 1,000, worked out on the job's total so far: shown before anyone adds one */
  bonusFee: string; gate: Gate; tz?: Fmt;
}) {
  if (extras.length === 0 && !canBonus) return null;
  const waiting = extras.filter((x) => x.state === "pending");
  const rest = extras.filter((x) => x.state !== "pending"); // QA 15 Dec HP-12c: a dropped rise is listed with its reason, as a dropped bonus is
  const what = (x: Extra) => (x.kind === "bonus" ? `Bonus of ${fmt(x.price, x.currency)}` : `${fmt(x.price, x.currency)} more for the agreed price`);
  // QA 15 Dec Q15-14: a rise a lower price gave back in full has its figures at zero; what went back is in the ledger
  const line = (x: Extra) => (x.state === "refunded" && x.back && x.amount === 0n ? `${fmt(x.back, x.currency)} back, the extra and Pantara’s fee on it` : `${what(x)}${x.fee > 0n ? ` · fee ${fmt(x.fee, x.currency)}` : ""}`);
  return (
    <section className="grid gap-3.5 min-w-0 scroll-mt-24 jp-rise">
      <div id="extras" className="scroll-mt-24" />
      <H level={2} sub="Money paid on top of what is held: a higher price both sides agreed, paid in before the work is handed in, or a bonus. Each carries Pantara's fee on it, and goes to the worker with the job's money.">Paid on top</H>
      {waiting.map((x) => (
        <div key={x.id} className="rounded-[20px] p-5 bg-surface grid gap-2">
          <span className="text-[13.5px] font-semibold">{what(x)} · {fmt(x.amount, x.currency)} with Pantara&rsquo;s fee of {fmt(x.fee, x.currency)}</span>
          {x.note && <p className="text-[13px] text-ink-2">&ldquo;{x.note}&rdquo;</p>}
          {payer
            ? <div className="flex flex-wrap gap-2">
                <ActForm gate={gate} action={fundExtraAction} submit={`Pay ${fmt(x.amount, x.currency)}`} tone="brand" className="[&>div]:mt-0"><input type="hidden" name="extraId" value={x.id} /></ActForm>
                {x.kind === "bonus" && <ActForm gate={gate} action={dropExtraAction} submit="Drop the bonus" tone="line" follow={false} className="[&>div]:mt-0"><input type="hidden" name="extraId" value={x.id} /></ActForm>}
              </div>
            : <p className="text-[13px] text-ink-3">{x.kind === "rise" ? "Waiting for the payer to pay it in. The work is handed in once it is." : "Waiting for the payer to pay it in."}</p>}
          {x.railRef && x.rail === "manual" && payer && <p className="text-[12.5px] text-ink-3">By bank transfer, quote {x.railRef}. An operator confirms when it arrives.</p>}
        </div>))}
      {canBonus && <details className="rounded-[14px] bg-sunk px-3 py-2 text-[13px]">
        <summary className="cursor-pointer font-semibold max-md:leading-[44px]">Add a bonus</summary>
        <ActForm gate={gate} action={addBonusAction} submit="Add the bonus" tone="line" className="grid gap-2 mt-2">
          <div className="grid md:grid-cols-2 gap-2">
            <Field label={`Bonus (${currency})`}><Input name="amount" inputMode="decimal" required /></Field>
            <Field label="A word for the worker (optional)"><Input name="note" maxLength={500} /></Field>
          </div>
          <input type="hidden" name="jobId" value={jobId} />
          <p className="text-[12px] text-ink-3">It goes to the worker with the job&rsquo;s money when it is released. Pantara&rsquo;s fee on it is worked out on the job&rsquo;s new total: {bonusFee}.</p>
        </ActForm>
      </details>}
      {rest.length > 0 && <ul className="grid gap-1.5">{rest.map((x) => (
        <li key={x.id} className="text-[12.5px] flex flex-wrap gap-x-2.5 gap-y-1 items-baseline">
          <span className="font-semibold">{STATE[x.state] ?? x.state}</span>
          <span>{line(x)}</span>
          <span className="text-ink-3">{fmtDate(x.settledAt ?? x.heldAt ?? x.at, tz ?? null)}{(x.state === "refunded" || x.state === "cancelled") && x.why ? ` · ${x.why}` : ""}</span>
        </li>))}</ul>}
    </section>
  );
}
