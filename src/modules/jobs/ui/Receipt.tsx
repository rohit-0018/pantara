// A finished brick's receipt (Checklist 50, Part 5 items 67-68): the five things it records, in the order the checklist says them. One
// view for a job on the Market, a piece Pantara AI made and the owner's own job done In-House. Server component.
import Link from "next/link";
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { DOER_WORDS, type Receipt } from "../receipt-queries";

export function ReceiptView({ r, tz, library }: { r: Receipt; tz: Fmt; /** what work like this did elsewhere, from the outcomes library */ library?: string | null }) {
  const when = (d: Date | null) => (d ? fmtDate(d, tz) : "Not yet");
  const row = "grid gap-1 rounded-[14px] border border-line bg-surface p-4";
  const p = r.paid, paid = p ? `${fmt(p.minor, p.currency)} · ${[p.says, p.at ? `paid ${when(p.at)}` : p.held ? "held, not paid out yet" : p.says ? null : "no payment recorded"].filter(Boolean).join("; ")}`
    : r.sidesOnly ? "Shown only to the two sides of the job."
    : r.credits ? `${r.credits.n} credit${r.credits.n === 1 ? "" : "s"} · spent ${when(r.credits.at)}` : r.noCharge ? "No charge" : "No payment recorded";
  return (
    <div className="grid gap-4 pt-2 max-w-[760px]">
      <Link href={r.back.href} className="text-[13px] text-ink-2 hover:underline justify-self-start">← {r.back.label}</Link>
      <header className="grid gap-2">
        <span className="text-[12px] font-semibold text-ink-3">Receipt · {r.code}</span>
        <h1 className="font-display font-[800] text-[28px] leading-[1.05] tracking-[-0.03em] text-ink [overflow-wrap:anywhere]">{r.title}</h1>
        <p className="text-[13px] text-ink-2">Started {when(r.postedAt)} · finished {when(r.finishedAt)}</p>
      </header>
      <section className={row} aria-label="What was asked">
        <h2 className="text-[14px] font-semibold">What was asked</h2>
        {r.asked.scope ? <p className="text-[13px] text-ink-2 whitespace-pre-line">{r.asked.scope}</p> : <p className="text-[13px] text-ink-2">{r.title}</p>}
      </section>
      <section className={row} aria-label="Who did it">
        <h2 className="text-[14px] font-semibold">Who did it</h2>
        <p className="text-[13px] text-ink-2">{r.doneBy ? (r.doneBy.handle ? <Link href={`/record/${r.doneBy.handle}`} className="underline underline-offset-2">{r.doneBy.name}</Link> : r.doneBy.name) : "Not recorded"}</p>
        {r.doneBy && <p className="text-[12.5px] text-ink-3">{DOER_WORDS[r.doneBy.kind]}</p>}
      </section>
      <section className={row} aria-label="Who checked it">
        <h2 className="text-[14px] font-semibold">Who checked it, and which checks passed</h2>
        <ul className="grid gap-1 text-[13px]">{r.checks.map((c, i) => <li key={i} className="flex gap-2"><span aria-hidden>{c.passed ? "✓" : "·"}</span><span className="text-ink-2">{c.text}{c.by.length > 0 && <span className="text-ink-3"> · ticked by {c.by.join(" and ")}</span>}</span></li>)}</ul>
        {r.checks.length === 0 && <p className="text-[13px] text-ink-2">No checks were set for it.</p>}
        {r.confirmedBy ? <p className="text-[12.5px] text-ink-3">Confirmed by {r.confirmedBy.name} on {when(r.confirmedBy.at)}.</p> : r.checkedBy && <p className="text-[12.5px] text-ink-3">Checked by {r.checkedBy}.</p>}
      </section>
      <section className={row} aria-label="What was paid">
        <h2 className="text-[14px] font-semibold">What was paid, and when</h2>
        <p className="text-[13px] text-ink-2">{paid}</p>
      </section>
      <section className={row} aria-label="Result">
        <h2 className="text-[14px] font-semibold">The result, measured afterwards</h2>
        <p className="text-[13px] text-ink-2">{r.sidesOnly ? "Shown only to the two sides of the job." : r.measured ? (r.measured.href ? <Link href={r.measured.href} className="underline underline-offset-2">{r.measured.says}</Link> : r.measured.says) : "Nothing is measured for this kind of work yet. Say how the plan's success is measured, with a number, and record it: the next receipt shows it before and after."}</p>
        {library && <p className="text-[12.5px] text-ink-3">{library}</p>}
      </section>
    </div>
  );
}
