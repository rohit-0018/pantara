// "Money in and out" on Money (Kirill, call of 2026-11-26: "what data is displayed, how it's displayed in bars ... clean data display"):
// what was paid to you and by you, month by month, as bars in one currency, and under them the payments themselves, newest first. Drawn from
// the board's list of paid holds (the newest MONEY_LIST); when the company has more than that, the chart says it reads those only.
import { Reveal } from "@/ui/motion";
import Link from "next/link";
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { Money } from "@/ui/proto";
import { Faced } from "@/ui/FaceName";
import type { MoneyBoard } from "../../money-queries";
import type { HoldRow } from "../../queries";
import { paidPick } from "../HoldList";
import { plural } from "./tones";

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

function Bars({ months, currency }: { months: Month[]; currency: string }) {
  const h = barHeights(months);
  return (
    <Reveal><div role="img" aria-label={`Paid to you and by you, by month: ${months.map((m) => `${m.label} in ${fmt(m.inn, currency)}, out ${fmt(m.out, currency)}`).join("; ")}`} className="grid gap-2 min-w-0">
      <div aria-hidden className="grid gap-2 sm:gap-4 items-end h-[150px] border-b border-line" style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}>
        {months.map((m, i) => (
          <div key={m.key} className="flex items-end justify-center gap-1 h-full min-w-0" title={`${m.label}: in ${fmt(m.inn, currency)}, out ${fmt(m.out, currency)}`}>
            <span className="grow-y w-full max-w-[22px] rounded-t-[5px]" style={{ height: `${h[i]!.inn}%`, background: IN, "--delay": `${i * 50}ms`, "--i": i * 2 } as React.CSSProperties} />
            <span className="grow-y w-full max-w-[22px] rounded-t-[5px]" style={{ height: `${h[i]!.out}%`, background: OUT, "--delay": `${i * 50 + 25}ms`, "--i": i * 2 + 1 } as React.CSSProperties} />
          </div>
        ))}
      </div>
      <div aria-hidden className="grid gap-2 sm:gap-4 text-center text-[12px] text-ink-3" style={{ gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))` }}>
        {months.map((m) => <span key={m.key} className="truncate">{m.label}</span>)}
      </div>
    </div></Reveal>
  );
}

type Paid = { key: string; at: Date; title: string; href: string; who: React.ReactNode; sign: "in" | "out" | "back"; amount: bigint; currency: string; invoice?: string };

const said = (by: Record<string, bigint>) => Object.entries(by).filter(([, v]) => v !== 0n).map(([c, v]) => fmt(v, c)).join(" and ");

export function InOut({ d, tz }: { d: MoneyBoard; tz: Fmt | string }) {
  const paid = [...d.received, ...d.paidOut];
  const lead = d.lead?.currency ?? paid[0]?.currency ?? "GBP";
  const months = monthsOf(paid, lead, tz);
  const drawn = months.some((m) => m.inn > 0n || m.out > 0n);
  const capped = d.n.paid > d.holds.filter((h) => h.state === "released" || h.state === "split").length;
  const invoice = Object.fromEntries(d.invoices.filter((i) => i.kind === "work").map((i) => [i.code, i.number]));
  const rows: Paid[] = [
    ...paid.map((h): Paid => ({ key: h.id, at: new Date(h.released_at ?? h.created_at), title: h.title, href: `/jobs/${h.code}`, sign: h.iAmPayer ? "out" : "in", amount: paidPick(h), currency: h.currency, invoice: invoice[h.code],
      who: h.iAmPayer ? <>to {h.payee_name ? <Faced face={h.payee_face}>{h.payee_name}</Faced> : "the holder"}</> : <>from <Faced face={h.payer_face}>{h.payer_name}</Faced></> })),
    ...d.refunds.filter((h) => h.iAmPayer && !h.refundPending).map((h): Paid => ({ key: h.id, at: new Date(h.released_at ?? h.created_at), title: h.title, href: `/jobs/${h.code}`, sign: "back", amount: h.amount, currency: h.currency, who: "returned to you" })),
    ...d.payouts.filter((p) => p.state === "settled").map((p): Paid => ({ key: p.id, at: new Date(p.created_at), title: `Payout to ${p.label}`, href: "/money?tab=payouts#tabs", sign: "out", amount: p.amount, currency: p.currency, who: "to your bank" })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());
  const figures = [
    { label: "paid to you", by: d.direction.received, n: d.n.received, color: IN },
    { label: "paid by you", by: d.direction.paidOut, n: d.n.paidOut, color: OUT },
  ].filter((f) => said(f.by));
  return (
    <section id="history" aria-labelledby="history-h" className="grid gap-4 scroll-mt-20 min-w-0">
      <div className="flex items-end justify-between gap-x-6 gap-y-3 flex-wrap">
        <div className="grid gap-1.5 min-w-0">
          <h2 id="history-h" className="font-display font-[800] text-[24px] md:text-[28px] tracking-[-0.03em] leading-none">Money in and out</h2>
          {!rows.length && <p className="text-[13.5px] text-ink-2">Nothing has been paid yet.</p>}
        </div>
        {figures.length > 0 && (
          <span className="flex gap-x-6 gap-y-2 flex-wrap">
            {figures.map((f) => (
              <Link key={f.label} href="/money?list=paid#settled" aria-label={`${said(f.by)} ${f.label}, from ${plural(f.n, "job")}`} className="grid gap-0.5 rounded-[12px] -mx-2 px-2 py-1 hover:bg-sunk">
                <span className="flex gap-x-2 flex-wrap items-baseline">{Object.entries(f.by).filter(([, v]) => v !== 0n).map(([c, v], i) => <Money key={c} minor={v} currency={c} size={i === 0 ? 22 : 14} weight={800} exact />)}</span>
                <span className="text-[12.5px] text-ink-2"><span className="font-semibold" style={{ color: f.color === IN ? "var(--color-verified-deep)" : "var(--color-ink-2)" }}>{f.label}</span> · {plural(f.n, "job")}</span>
              </Link>
            ))}
          </span>
        )}
      </div>
      {drawn && (
        <div className="grid gap-3 rounded-[18px] bg-surface border border-line p-4 md:p-5 min-w-0">
          <div className="flex items-center justify-between gap-3 flex-wrap text-[12.5px] text-ink-2">
            <span>{capped ? `By month, from your last ${plural(d.holds.filter((h) => h.state === "released" || h.state === "split").length, "payment")}` : "By month"}, in {lead}</span>
            {/* the key as two chips on tints of the bars' colours (no coloured square before a word, 2026-12-03) */}
            <span aria-hidden className="inline-flex gap-1.5 font-semibold"><span className="inline-flex items-center h-6 px-2.5 rounded-full text-verified-deep" style={{ background: `color-mix(in srgb, ${IN} 16%, var(--color-surface))` }}>In</span><span className="inline-flex items-center h-6 px-2.5 rounded-full text-ink-2" style={{ background: `color-mix(in srgb, ${OUT} 18%, var(--color-surface))` }}>Out</span></span>
          </div>
          <Bars months={months} currency={lead} />
        </div>
      )}
      {rows.length > 0 && (
        <ul className="grid gap-px rounded-[18px] overflow-hidden bg-line shadow-[0_0_0_1px_var(--color-line)]">
          {rows.slice(0, LIST).map((r) => (
            <li key={r.key} className="bg-surface min-w-0">
              <Link href={r.href} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 md:px-5 py-3.5 min-w-0 transition-colors hover:bg-[color:var(--tint-brand)] motion-reduce:transition-none">
                <span className="grid gap-0.5 min-w-0">
                  <span className="text-[12.5px] text-ink-3">{fmtDate(r.at, tz)}{r.invoice ? ` · invoice ${r.invoice}` : ""}</span>
                  <span className="text-[14.5px] font-semibold text-ink truncate">{r.title}</span>
                  <span className="text-[12.5px] text-ink-2 truncate">{r.who}</span>
                </span>
                <span className="text-right shrink-0" style={{ color: r.sign === "out" ? "var(--color-ink-2)" : "var(--color-verified-deep)" }}>
                  <span className="text-[15px] font-bold">{r.sign === "out" ? "−" : "+"}</span><Money minor={r.amount} currency={r.currency} size={17} weight={800} exact tone="currentColor" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {(rows.length > LIST || d.n.paid > LIST) && <Link href="/money?list=paid#settled" className="justify-self-start text-[13.5px] font-semibold underline underline-offset-2">See every payment</Link>}
    </section>
  );
}
