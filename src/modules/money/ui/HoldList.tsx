// The jobs behind one money figure, one line each: the job (its door), who is on the other side, what the money waits on, and the
// amount. A settled line names its invoice. No job code on a row (the house rule): the title is the door. The heading carries the count and the total, so nothing above the list repeats them.
import Link from "next/link";
import { fmt, RELEASE_CONFIRM_WITHIN, settledNote } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { FieldMark, Money } from "@/ui/proto";
import { ButtonLink } from "@/ui/prim";
import type { HoldRow } from "../queries";
import type { FieldHue } from "../money-queries";
import { waitingOn } from "./money/waiting";
import { Steps } from "./money/Steps";
import { Faced } from "@/ui/FaceName";

export const paidPick = (r: { iAmPayer: boolean; paidMinor: bigint; payeeMinor: bigint | null; amount: bigint }) => (r.iAmPayer ? r.paidMinor : r.payeeMinor ?? r.amount);

const NO_FIELD: FieldHue["hue"] = { solid: "var(--color-line)", room: "var(--color-sunk)", deep: "var(--color-ink-2)" };

export function HoldList({ id, title, rows, tz, empty, fields = {}, figure, tone, pick, invoices = {}, total, more }: {
  id: string; title: string; rows: HoldRow[]; tz: Fmt | string;
  /** Why it is empty, and the one step that would fill it. */ empty: { say: string; next?: { label: string; href: string } };
  fields?: Record<string, FieldHue>; figure?: Record<string, bigint>; tone: { solid: string; deep: string };
  /** Which amount a line shows: the price, or what reaches the payee after the fee. */ pick?: (r: HoldRow) => bigint;
  invoices?: Record<string, string>;
  /** Every hold behind the figure; the list shows at most a page of them (25 F-3). */ total?: number;
  /** Where the rest are: "see all" under a capped list, or the next page of a paged one. */ more?: { href: string; label: string } | null;
}) {
  const n = total ?? rows.length;
  const figs = Object.entries(figure ?? {}).filter(([, v]) => v !== 0n);
  return (
    <section id={id} className="grid gap-3 content-start scroll-mt-20 min-w-0">
      <div className="flex items-end justify-between gap-3 flex-wrap pl-3 min-h-[32px]" style={{ boxShadow: `inset 3px 0 0 ${tone.solid}` }}>
        <h2 className="font-display font-[800] text-[20px] md:text-[22px] tracking-[-0.03em] leading-[1.05]">{title} · {n}</h2>
        {figs.length > 0 && <span className="flex gap-3 items-baseline flex-wrap">{figs.map(([c, v]) => <Money key={c} minor={v} currency={c} size={22} weight={800} tone={tone.deep} />)}</span>}
      </div>
      {rows.length === 0 ? (
        <div className="rounded-[18px] bg-surface border border-line px-5 py-4 flex items-center justify-between gap-3 flex-wrap">
          <span className="text-[13.5px] text-ink-2">{empty.say}</span>
          {empty.next && <ButtonLink href={empty.next.href} tone="line" size="sm">{empty.next.label}</ButtonLink>}
        </div>
      ) : (
        <ul className="rounded-[18px] bg-surface border border-line px-4 md:px-5 grid">{rows.map((h) => {
          const f = fields[h.job_id]; const hue = f?.hue ?? NO_FIELD;
          const w = h.releasePending ? null : waitingOn(h);
          const pct = h.fee_bps ? `${Number(h.fee_bps) / 100}% ` : "";
          const old = h.feeHeldMinor === null; // the old model takes the fee from the payee's share; the take rate never does
          const moved = ["released", "split", "refunded"].includes(h.state); // money somebody sends: every penny (lead's Money exact)
          const cancelled = h.state === "split" && h.job_state === "withdrawn"; // the poster cancelled: no split was decided (QA 2026-12-12 #44)
          const amount = pick ? pick(h) : h.iAmPayer ? h.amount : h.priceMinor; // the payee's side of a take-rate hold is its price; the fee on top is the buyer's
          const inv = invoices[h.code];
          const note = h.releasePending ? settledNote(h.rail_says) : null;
          return (
            <li key={`${id}-${h.id}`} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-1 items-start py-3.5 border-b border-line-2 last:border-0">
              {f ? <FieldMark id={f.id} hue={f.hue} size={26} /> : <span aria-hidden className="w-[26px] h-[26px] rounded-[7px]" style={{ background: hue.room }} />}
              <div className="grid gap-1 min-w-0">
                <Link className="font-semibold text-[14.5px] leading-[1.25] hover:underline" href={`/jobs/${h.code}`}>{h.title}</Link>
                <span className="text-[12.5px] text-ink-2 leading-[1.4]">
                  {h.iAmPayer ? <>To {h.payee_name ? <Faced face={h.payee_face}>{h.payee_name}</Faced> : "nobody yet"}</> : <>From <Faced face={h.payer_face}>{h.payer_name}</Faced></>}
                  {h.released_at && !w && <> · {h.state === "refunded" ? (h.refundPending ? "being returned" : "returned") : h.releasePending ? "released" : "paid"} {fmtDate(h.released_at, tz)}</>}
                  {h.state === "split" && h.iAmPayer && <> · {cancelled ? "cancelled" : "split"}: {fmt(h.amount - h.paidMinor, h.currency)} {h.rail === "stripe" ? "back to your card" : "credited to your Pantara balance"}</>}
                  {inv && <> · <Link className="font-semibold underline underline-offset-2" href={`/money/invoices/${inv}`}>invoice {inv}</Link></>}
                </span>
                <Steps h={h} quiet={h.releasePending} />
                {h.releasePending && (
                  <span className="justify-self-start inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold" style={{ background: "var(--color-verified-room)", color: "var(--color-verified-deep)" }}>
                    {h.state === "split" ? (cancelled ? "Cancelled" : "Split") : "Released"} · {h.iAmPayer ? (h.state === "split" ? `${cancelled ? `${fmt(h.payeeMinor ?? 0n, h.currency)}, half the fee,` : fmt(h.paidMinor, h.currency)} to ${h.payee_name ?? "the holder"}, ${fmt(h.amount - h.paidMinor, h.currency)} ${h.rail === "stripe" ? "back to your card" : "credited back to you"}; Pantara is confirming it` : `released to ${h.payee_name ?? "the holder"}; Pantara confirms it ${RELEASE_CONFIRM_WITHIN}`) : `on its way to your balance: Pantara confirms it ${RELEASE_CONFIRM_WITHIN}, then you can pay it out`}
                  </span>
                )}
                {note && <span className="text-[12px] text-ink-2 leading-[1.4]">{note}.</span>}
              </div>
              <span className="grid justify-items-end gap-0.5">
                <Money minor={amount} currency={h.currency} size={17} weight={800} exact={moved} />
                {h.iAmPayer && h.feeHeldMinor !== null && h.feeHeldMinor > 0n && amount === h.amount && <span className="text-[11.5px] text-ink-3 whitespace-nowrap">including Pantara&rsquo;s {fmt(h.feeHeldMinor, h.currency)} fee</span>}
                {/* the payee's figures are net of the fee, the invoice gross: say which this one is */}
                {old && !h.iAmPayer && h.payeeMinor !== null && h.payeeMinor !== h.amount && amount === h.amount && <span className="text-[11.5px] text-ink-3 whitespace-nowrap">{fmt(h.payeeMinor, h.currency)} after the {pct}fee</span>}
                {old && !h.iAmPayer && h.payeeMinor !== null && h.payeeMinor !== h.amount && amount === h.payeeMinor && <span className="text-[11.5px] text-ink-3 whitespace-nowrap">after the {pct}fee on {fmt(h.state === "split" ? h.paidMinor : h.amount, h.currency)}{h.state === "split" ? ", your share of the split" : ""}</span>}
                {!h.iAmPayer && h.payeeMinor === null && pct && (h.state === "held" || h.state === "frozen") && <span className="text-[11.5px] text-ink-3 whitespace-nowrap">before the {pct}fee</span>}
              </span>
            </li>
          );
        })}</ul>
      )}
      {more && <Link className="justify-self-start text-[13.5px] font-semibold underline underline-offset-2" href={more.href}>{more.label}</Link>}
    </section>
  );
}
