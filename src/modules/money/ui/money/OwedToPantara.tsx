// "Owed to Pantara" on Money (Take-Rate §5.8; Capital Tab): Pantara's own invoices to the company, each with how to pay it and when. Red
// once one is overdue, because posting waits on it then.
import Link from "next/link";
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import type { Owed } from "../../owed";

export function OwedToPantara({ rows, tz, bank }: { rows: Owed[]; tz: Fmt; /** Pantara's account, as an operator set it under Platform */ bank?: string | null }) {
  if (!rows.length) return null;
  const late = rows.some((r) => r.overdue);
  return (
    <section id="owed" aria-labelledby="owed-h" className="rounded-[24px] bg-surface p-4 md:p-5 grid gap-2 scroll-mt-20"
      style={{ boxShadow: `inset 0 5px 0 ${late ? "var(--color-disputed)" : "var(--color-gold)"}, var(--lift-2)` }}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
        <h2 id="owed-h" className="font-display font-[800] text-[24px] tracking-[-0.03em]">Owed to Pantara · {rows.length}</h2>
        <span className="text-[12.5px] text-ink-2">{late ? "Posting is paused until the overdue one is paid." : "Pay each by bank transfer quoting its number; an operator confirms it."}</span>
      </div>
      <ul className="grid">
        {rows.map((r) => (
          <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 items-center py-3 border-t border-line-2 first:border-0">
            <span className="grid gap-0.5 min-w-0">
              <span className="text-[14.5px] font-semibold truncate">{r.kind === "raise" ? "Raise fee" : "Fee on work paid outside Pantara"} · <Link className="underline" href={`/jobs/${r.code}`}>{r.code}</Link></span>
              <span className="text-[12.5px] text-ink-2 truncate">{r.title}</span>
              <span className="text-[12.5px] text-ink-2">Quote <Link href={`/money/invoices/${r.number}`} className="font-mono font-semibold text-ink underline">{r.number}</Link>
                {r.due_at && <> · {r.overdue ? <b className="text-disputed-deep">overdue since {fmtDate(r.due_at, tz)}</b> : <>due {fmtDate(r.due_at, tz)}</>}</>}</span>
            </span>
            <b className="font-display font-[800] text-[22px] tabular-nums">{fmt(r.amount, r.currency)}</b>
          </li>
        ))}
      </ul>
      {bank && <div className="rounded-[14px] bg-sunk px-3 py-2.5 text-[12.5px] grid gap-0.5"><b className="font-semibold">Pay to</b><span className="whitespace-pre-wrap font-mono text-[12px]">{bank}</span></div>}
      <p className="text-[11.5px] text-ink-3 px-1">Pantara&apos;s fee is on every job however it is paid: when the price is paid outside Pantara, the fee is invoiced here. The worker keeps the whole price.</p>
    </section>
  );
}
