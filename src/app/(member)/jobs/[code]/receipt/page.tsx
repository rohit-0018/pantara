import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { viewer } from "@/core/session";
import { fmt } from "@/core/money";
import { fmtDate } from "@/core/when";
import { receiptOf } from "@/modules/jobs/receipt-queries";

export const metadata: Metadata = { title: "Receipt" };

// A receipt for a finished job (Checklist 50, Part 5 item 67): what was asked, who did it, who checked it and which checks passed, what
// was paid and when, and the result measured afterwards. Whoever may see the job sees it.
export default async function JobReceipt({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const actor = await viewer();
  if (!actor) redirect(`/enter?to=/jobs/${code}/receipt`);
  const r = await receiptOf(code, actor);
  if (!r) notFound();
  const when = (d: Date | null) => (d ? fmtDate(d, actor.settings) : "Not yet");
  const row = "grid gap-1 rounded-[14px] border border-line bg-surface p-4";
  return (
    <div className="grid gap-4 pt-2 max-w-[760px]">
      <Link href={`/jobs/${r.code}`} className="text-[13px] text-ink-2 hover:underline justify-self-start">← The job</Link>
      <header className="grid gap-1">
        <span className="text-[12px] font-semibold text-ink-3">Receipt · {r.code}</span>
        <h1 className="font-display font-[800] text-[28px] leading-[1.05] tracking-[-0.03em] text-ink [overflow-wrap:anywhere]">{r.title}</h1>
        <p className="text-[13px] text-ink-2">Posted {when(r.postedAt)} · finished {when(r.finishedAt)}</p>
      </header>
      <section className={row} aria-label="What was asked">
        <h2 className="text-[14px] font-semibold">What was asked</h2>
        {r.asked.scope && <p className="text-[13px] text-ink-2 whitespace-pre-line">{r.asked.scope}</p>}
      </section>
      <section className={row} aria-label="Who did it">
        <h2 className="text-[14px] font-semibold">Who did it</h2>
        <p className="text-[13px] text-ink-2">{r.doneBy ? (r.doneBy.handle ? <Link href={`/record/${r.doneBy.handle}`} className="underline underline-offset-2">{r.doneBy.name}</Link> : r.doneBy.name) : "Not recorded"}</p>
      </section>
      <section className={row} aria-label="Who checked it">
        <h2 className="text-[14px] font-semibold">Who checked it, and which checks passed</h2>
        <ul className="grid gap-1 text-[13px]">{r.checks.map((c, i) => <li key={i} className="flex gap-2"><span aria-hidden>{c.passed ? "✓" : "·"}</span><span className="text-ink-2">{c.text}{c.by.length > 0 && <span className="text-ink-3"> · ticked by {c.by.join(" and ")}</span>}</span></li>)}</ul>
        {r.confirmedBy && <p className="text-[12.5px] text-ink-3">Confirmed by {r.confirmedBy.name} on {when(r.confirmedBy.at)}.</p>}
      </section>
      <section className={row} aria-label="What was paid">
        <h2 className="text-[14px] font-semibold">What was paid, and when</h2>
        <p className="text-[13px] text-ink-2">{r.paid ? `${fmt(r.paid.minor, r.paid.currency)} · ${r.paid.at ? `paid ${when(r.paid.at)}` : r.paid.held ? "held, not paid out yet" : "no payment recorded"}` : "No payment recorded"}</p>
      </section>
      <section className={row} aria-label="Result">
        <h2 className="text-[14px] font-semibold">The result, measured afterwards</h2>
        <p className="text-[13px] text-ink-2">{r.measured ? (r.measured.href ? <Link href={r.measured.href} className="underline underline-offset-2">{r.measured.says}</Link> : r.measured.says) : "Nothing measured for this kind of work yet."}</p>
      </section>
    </div>
  );
}
