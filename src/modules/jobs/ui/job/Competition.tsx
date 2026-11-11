// A competition on its job page (0081): how it works in three steps, the count of entries, an entrant's own entry, and for the poster every
// entry with "Pick as winner" once the prize is paid in.
import Link from "next/link";
import { ActForm } from "@/ui/ActForm";
import { Field, Input, Textarea } from "@/ui/prim";
import { fmt } from "@/core/money";
import { fmtDate, type Fmt } from "@/core/when";
import { enterAction, withdrawEntryAction, pickWinnerAction } from "@/app/_actions/jobs";
import type { Entries } from "../../competition-queries";

export { CompetitionMark } from "../CompetitionMark";

type Gate = { ok: true } | { ok: false; why: string };

export function Competition({ job, e, funded, open, closed, gate, canEnter, tz }: {
  job: { id: string; code: string; price: bigint; currency: string; deadline: Date | null; state: string };
  e: Entries; funded: boolean; open: boolean; closed: boolean; gate: () => Gate; canEnter: Gate | null; tz: Fmt;
}) {
  const prize = fmt(job.price, job.currency);
  const steps = [
    ["Prize held", funded ? `${prize}, paid in and held by Pantara` : `${prize}, not paid in yet`],
    ["Entries", job.deadline ? `${open ? "Open until" : "Closed"} ${fmtDate(job.deadline, tz)}` : "Open"],
    ["Winner", job.state === "open" ? "Picked by the poster" : "Picked: the prize goes to them when they confirm"],
  ];
  return (
    <section id="entries" aria-labelledby="entries-h" className="grid gap-4 scroll-mt-20">
      <div className="flex items-baseline justify-between gap-3 flex-wrap">
        <h2 id="entries-h" className="font-display font-[800] text-[24px] tracking-[-0.02em]">Competition</h2>
        <span className="text-[13px] text-ink-3 tabular-nums">{e.count} {e.count === 1 ? "entry" : "entries"}</span>
      </div>
      <ol className="grid sm:grid-cols-3 gap-2">{steps.map(([t, d], i) => (
        <li key={t} className="rounded-[16px] bg-surface p-3.5 grid gap-1"><span className="text-[11px] uppercase tracking-[0.14em] font-bold text-ink-3">{i + 1} · {t}</span><span className="text-[13.5px] font-semibold leading-[1.3]">{d}</span></li>
      ))}</ol>
      <p className="text-[13px] text-ink-2 leading-[1.45]">Send your work as an entry before the deadline. The poster reads every entry and picks one; the winner confirms and receives the whole prize. Pantara&apos;s fee was paid on top by the poster, as on any job. Nobody else sees your entry.</p>

      {e.poster ? (
        e.entries.length === 0 ? <p className="rounded-[16px] bg-sunk p-4 text-[13.5px] text-ink-2">No entries yet. {open ? "They arrive here as companies send them; you are told each time." : "Nobody entered before the deadline, so it closes and the prize comes back to you."}</p> : (
          <ul className="grid gap-2.5">{e.entries.map((x) => (
            <li key={x.id} className={`rounded-[18px] p-4 grid gap-2 ${x.state === "won" ? "bg-gold-lit" : "bg-surface"}`}>
              <div className="flex items-baseline justify-between gap-3 flex-wrap"><Link href={`/record/${x.handle}`} className="font-semibold underline-offset-2 hover:underline">{x.name}</Link><span className="text-[12px] text-ink-3">{x.person_name ? `${x.person_name} · ` : ""}{fmtDate(x.updated_at, tz)}{x.state === "won" ? " · winner" : ""}</span></div>
              <p className="text-[14px] leading-[1.5] whitespace-pre-wrap break-words">{x.body}</p>
              {x.link && <a href={x.link} target="_blank" rel="noopener noreferrer nofollow" className="text-[13px] underline break-all">{x.link}</a>}
              {job.state === "open" && x.state === "in" && (funded
                ? <ActForm gate={gate()} action={pickWinnerAction} submit="Pick as winner" tone="brand" follow={false} confirm={`Pick ${x.name} as the winner? The other entries close, your side is confirmed, and ${prize} goes to them when they confirm.`} className="[&>div]:mt-0"><input type="hidden" name="jobId" value={job.id} /><input type="hidden" name="entryId" value={x.id} /></ActForm>
                : <p className="text-[12.5px] text-ink-3">Pay the prize in on <Link className="underline" href="/money#fund">Money</Link> to pick a winner.</p>)}
            </li>
          ))}</ul>
        )
      ) : (
        <div className="grid gap-3">
          {e.mine && <div className="rounded-[18px] bg-surface p-4 grid gap-2">
            <span className="text-[11px] uppercase tracking-[0.14em] font-bold text-ink-3">Your entry · {e.mine.state === "won" ? "won" : e.mine.state === "withdrawn" ? "withdrawn" : `sent ${fmtDate(e.mine.updated_at, tz)}`}</span>
            <p className="text-[14px] leading-[1.5] whitespace-pre-wrap break-words">{e.mine.body}</p>
            {e.mine.link && <a href={e.mine.link} target="_blank" rel="noopener noreferrer nofollow" className="text-[13px] underline break-all">{e.mine.link}</a>}
            {open && e.mine.state === "in" && <ActForm gate={gate()} action={withdrawEntryAction} submit="Withdraw my entry" tone="line" follow={false} confirm="Withdraw your entry? You can enter again before the deadline." className="[&>div]:mt-0"><input type="hidden" name="entryId" value={e.mine.id} /></ActForm>}
          </div>}
          {open && canEnter && (canEnter.ok ? (
            <ActForm gate={gate()} action={enterAction} submit={e.mine?.state === "in" ? "Update my entry" : "Send my entry"} tone="brand" follow={false} className="grid gap-3 rounded-[18px] bg-surface p-4">
              <input type="hidden" name="jobId" value={job.id} />
              <Field label={e.mine?.state === "in" ? "Change your entry" : "Your entry"} hint="What you made, and how it meets what counts as done. 20 to 4,000 characters."><Textarea name="body" required minLength={20} maxLength={4000} rows={5} defaultValue={e.mine?.state === "in" ? e.mine.body : undefined} /></Field>
              <Field label="A link to the work" hint="Optional: a repository, a file, a page. http or https."><Input name="link" type="url" maxLength={300} placeholder="https://" defaultValue={e.mine?.state === "in" ? e.mine.link ?? undefined : undefined} /></Field>
            </ActForm>
          ) : <p className="rounded-[16px] bg-sunk p-4 text-[13.5px] text-ink-2">{canEnter.why}</p>)}
          {closed && !e.mine && <p className="text-[13px] text-ink-3">Entries are closed.</p>}
        </div>
      )}
    </section>
  );
}
