// Money in and out on Money (Kirill, call of 2026-11-26: "what data is displayed, how it's displayed in bars ... clean data display"):
// the payments themselves, newest first (InOut), and beside them what was paid to you and by you with the months as bars (InOutChart).
import Link from "next/link";
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { Money } from "@/ui/proto";
import { Reveal } from "@/ui/motion";
import { ButtonLink } from "@/ui/prim";
import { Faced } from "@/ui/FaceName";
import type { MoneyBoard } from "../../money-queries";
import type { HoldRow } from "../../queries";
import { paidPick } from "../HoldList";
import { plural, CHIP, H2, ROWS, ROW, ROW_LI } from "./tones";
import "./money-depth.css";

const MONTHS = 6, LIST = 8;
const IN = "var(--color-verified)", OUT = "var(--color-mute)";

type Month = { key: string; label: string; inn: bigint; out: bigint };
const zoneOf = (tz: Fmt | string) => (typeof tz === "string" ? tz : tz.timezone);
const keyOf = (d: Date, zone: string) => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: zone }).format(d).slice(0, 7);

/** The last six months, oldest first, each with what was paid to you and by you in `currency`, by the day each payment was released. */
export function monthsOf(rows: HoldRow[], currency: string, tz: Fmt | string, now = new Date()): Month[] {
  const zone = zoneOf(tz);
  const months: Month[] = [];
  for (let i = MONTHS - 1; i >= 0; i--) {
    const at = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 15));
    months.push({ key: keyOf(at, zone), label: new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: zone }).format(at), inn: 0n, out: 0n });
  }
  for (const h of rows) {
    if (h.currency !== currency || !h.released_at) continue;
    const m = months.find((x) => x.key === keyOf(new Date(h.released_at!), zone));
    if (!m) continue;
    if (h.iAmPayer) m.out += paidPick(h); else m.inn += paidPick(h);
  }
  return months;
}

/** A bar's height in percent of the chart: the tallest of in and out across the months is 100 (a month whose out beat its in drew past the
 *  chart, 2026-11-27); anything paid is at least a sliver. */
export function barHeights(months: Month[]): { inn: number; out: number }[] {
  const max = months.reduce((t, m) => { const big = m.inn > m.out ? m.inn : m.out; return big > t ? big : t; }, 1n);
  const pct = (v: bigint) => (v === 0n ? 0 : Math.max(3, Number((v * 1000n) / max) / 10));
  return months.map((m) => ({ inn: pct(m.inn), out: pct(m.out) }));
}

/** Once the card is seen (ui/motion Reveal) each month's pair rises from the floor in turn, in before out, and the months fade in under them. */
function Bars({ months, currency }: { months: Month[]; currency: string }) {
  const h = barHeights(months);
  return (
    <Reveal role="img" aria-label={`Paid to you and by you, by month: ${months.map((m) => `${m.label} in ${fmt(m.inn, currency)}, out ${fmt(m.out, currency)}`).join("; ")}`} className="grid gap-2 min-w-0">
      <div aria-hidden className="grid gap-2 items-end h-[104px] border-b border-line" style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}>
        {months.map((m, i) => (
          <div key={m.key} className="flex items-end justify-center gap-1 h-full min-w-0" title={`${m.label}: in ${fmt(m.inn, currency)}, out ${fmt(m.out, currency)}`}>
            <span className="grow-y w-full max-w-[16px] rounded-t-[4px]" style={{ height: `${h[i]!.inn}%`, background: IN, "--i": i } as React.CSSProperties} />
            <span className="grow-y w-full max-w-[16px] rounded-t-[4px]" style={{ height: `${h[i]!.out}%`, background: OUT, "--i": i + 0.5 } as React.CSSProperties} />
          </div>
        ))}
      </div>
      <div aria-hidden className="grid gap-2 text-center text-[11.5px] text-ink-3" style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}>
        {months.map((m, i) => <span key={m.key} className="fade-in truncate" style={{ "--i": i } as React.CSSProperties}>{m.label}</span>)}
      </div>
    </Reveal>
  );
}

type Paid = { key: string; at: Date; title: string; href: string; who: React.ReactNode; sign: "in" | "out" | "back"; amount: bigint; currency: string; invoice?: string };

const said = (by: Record<string, bigint>) => Object.entries(by).filter(([, v]) => v !== 0n).map(([c, v]) => fmt(v, c)).join(" and ");
/** money in points down to you, money out points away: a meaningful mark at the head of a payment row, never a dot */
const ARROW = { in: "M17 7 7 17M15 17H7V9", back: "M17 7 7 17M15 17H7V9", out: "M7 17 17 7M9 7h8v8" } as const;

/** The payments themselves, newest first: what each was for, when and with whom, and what moved. 2026-12-07 (the owner: "remodel this
 *  into a better UI/UX"): the list alone in the wide column; the months as bars sit beside it (InOutChart). */
export function InOut({ d, tz }: { d: MoneyBoard; tz: Fmt | string }) {
  const paid = [...d.received, ...d.paidOut];
  const invoice = Object.fromEntries(d.invoices.filter((i) => i.kind === "work").map((i) => [i.code, i.number]));
  const rows: Paid[] = [
    ...paid.map((h): Paid => ({ key: h.id, at: new Date(h.released_at ?? h.created_at), title: h.title, href: `/jobs/${h.code}`, sign: h.iAmPayer ? "out" : "in", amount: paidPick(h), currency: h.currency, invoice: invoice[h.code],
      who: h.iAmPayer ? (h.job_state === "withdrawn" ? "fee kept on cancelling" /* QA 2026-12-12 #31 */ : <>to {h.payee_name ? <Faced face={h.payee_face}>{h.payee_name}</Faced> : "the holder"}</>) : <>from <Faced face={h.payer_face}>{h.payer_name}</Faced></> })),
    ...d.refunds.filter((h) => h.iAmPayer && !h.refundPending).map((h): Paid => ({ key: h.id, at: new Date(h.released_at ?? h.created_at), title: h.title, href: `/jobs/${h.code}`, sign: "back", amount: h.amount, currency: h.currency, who: "returned to you" })),
    ...d.cutsBack.map((c): Paid => ({ key: `cut-${c.change_id}`, at: new Date(c.at), title: c.title, href: `/jobs/${c.code}#changes`, sign: "back", amount: c.amount, currency: c.currency, who: c.rail === "stripe" ? "lower price, back to your card" : "lower price, back to your balance" })),
    // a card's share going back is a refund to the card, not a payout to the bank (QA 2026-12-12 #31)
    ...d.payouts.filter((p) => p.state === "settled").map((p): Paid => p.masked === "card" ? { key: p.id, at: new Date(p.created_at), title: `Refund to ${p.label.replace(/^The /, "the ")}`, href: "/money?tab=payouts#tabs", sign: "back", amount: p.amount, currency: p.currency, who: "back to your card" }
      : { key: p.id, at: new Date(p.created_at), title: `Payout to ${p.label}`, href: "/money?tab=payouts#tabs", sign: "out", amount: p.amount, currency: p.currency, who: "to your bank" }),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());
  return (
    <section id="history" aria-labelledby="history-h" className="grid gap-3.5 scroll-mt-20 min-w-0 max-xl:order-5">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h2 id="history-h" className={H2}>Payments</h2>
        {(rows.length > LIST || d.n.paid > LIST) && <ButtonLink href="/money?list=paid#settled" tone="line" size="sm">See every payment</ButtonLink>}
      </div>
      {rows.length === 0 ? <p className="rounded-[18px] bg-surface px-5 py-4 text-[14px] text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]">Nothing has been paid yet.</p> : (
        <ul className={ROWS}>
          {rows.slice(0, LIST).map((r) => (
            <li key={r.key} className={ROW_LI}>
              <Link href={r.href} className={`${ROW} !grid-cols-[auto_minmax(0,1fr)_auto]`}>
                <span aria-hidden className={`grid place-items-center size-9 rounded-[11px] ${r.sign === "out" ? "bg-sunk text-ink-2" : "bg-verified-room text-verified-deep"}`}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={ARROW[r.sign]} /></svg>
                </span>
                <span className="grid gap-0.5 min-w-0">
                  <span className="text-[14.5px] font-semibold text-ink sm:truncate">{r.title}</span>
                  <span className="text-[12.5px] text-ink-2 sm:truncate">{fmtDate(r.at, tz)} · {r.who}{r.invoice ? <> · invoice {r.invoice}</> : ""}</span>
                </span>
                <span className="text-right shrink-0" style={{ color: r.sign === "out" ? "var(--color-ink-2)" : "var(--color-verified-deep)" }}>
                  <span className="text-[15px] font-bold">{r.sign === "out" ? "−" : "+"}</span><Money minor={r.amount} currency={r.currency} size={17} weight={800} exact tone="currentColor" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** In and out: what was paid to you and by you, each a door to every payment, and the last six months as bars in one currency. Drawn from
 *  the board's list of paid holds (the newest MONEY_LIST); when the company has more than that, the card says it reads those only. */
export function InOutChart({ d, tz }: { d: MoneyBoard; tz: Fmt | string }) {
  const paid = [...d.received, ...d.paidOut];
  const lead = d.lead?.currency ?? paid[0]?.currency ?? "GBP";
  const months = monthsOf(paid, lead, tz);
  const drawn = months.some((m) => m.inn > 0n || m.out > 0n);
  const settled = d.holds.filter((h) => h.state === "released" || h.state === "split").length;
  const capped = d.n.paid > settled;
  const figures = [
    { label: "paid to you", by: d.direction.received, n: d.n.received, tone: "var(--color-verified-deep)" },
    { label: "paid by you", by: d.direction.paidOut, n: d.n.paidOut, tone: "var(--color-ink)" },
  ].filter((f) => said(f.by));
  if (!figures.length && !drawn) return null;
  return (
    <section aria-labelledby="inout-h" className="m-side-card max-xl:order-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="inout-h" className="m-side-h">In and out</h2>
        {drawn && <span className="text-[12px] text-ink-3">{capped ? `Last ${plural(settled, "payment")}` : "6 months"} · {lead}</span>}
      </div>
      {figures.length > 0 && (
        <div className="grid grid-cols-2 gap-px rounded-[14px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
          {figures.map((f) => (
            <Link key={f.label} href="/money?list=paid#settled" aria-label={`${said(f.by)} ${f.label}, from ${plural(f.n, "job")}`} className={`bg-surface grid gap-0.5 px-3.5 py-3 min-w-0 transition-colors hover:bg-[color:var(--tint-brand)] ${figures.length === 1 ? "col-span-2" : ""}`}>
              <span className="flex gap-x-2 flex-wrap items-baseline">{Object.entries(f.by).filter(([, v]) => v !== 0n).map(([c, v], i) => <Money key={c} minor={v} currency={c} size={i === 0 ? 18 : 13} weight={800} exact tone={f.tone} />)}</span>
              <span className="text-[12px] text-ink-2 first-letter:uppercase">{f.label} · {plural(f.n, "job")}</span>
            </Link>
          ))}
        </div>
      )}
      {drawn && (
        <>
          <Bars months={months} currency={lead} />
          {/* the key as two chips on tints of the bars' colours (no coloured square before a word, 2026-12-03) */}
          <span aria-hidden className="flex gap-1.5"><span className={`${CHIP} text-verified-deep`} style={{ background: `color-mix(in srgb, ${IN} 16%, var(--color-surface))` }}>In</span><span className={`${CHIP} text-ink-2`} style={{ background: `color-mix(in srgb, ${OUT} 18%, var(--color-surface))` }}>Out</span></span>
        </>
      )}
    </section>
  );
}
