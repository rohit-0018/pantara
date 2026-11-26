// The timeline in sequence (Kirill, 2026-11-22): what closed, what is in hand now, what comes next, as one line of steps; every event
// the project's jobs went through stays one fold away.
import Link from "next/link";
import { fmtDate, fmtDateTime, type Fmt } from "@/core/when";
import type { ProjectView } from "../../project-queries";
import { sequence, type Beat } from "../../glance";
import { card, cardHead, cardTitle } from "./card";
import { Reveal } from "@/ui/motion";

const GROUP: Record<Beat["kind"], string> = { done: "Done", now: "Now", next: "Next" };

function Mark({ b }: { b: Beat }) {
  if (b.kind === "done") return <span aria-hidden className="relative z-[1] grid place-items-center size-[18px] rounded-full bg-verified"><svg width="10" height="10" viewBox="0 0 12 12"><path d="m2.5 6.2 2.3 2.3 4.7-4.9" fill="none" stroke="#1b1420" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>;
  if (b.kind === "now") return <span aria-hidden className="relative z-[1] grid place-items-center size-[18px] rounded-full bg-surface border-2 border-brand"><span className="size-2 rounded-full bg-brand" /></span>;
  return <span aria-hidden className={`relative z-[1] size-[18px] rounded-full bg-surface border-2 ${b.word === "Waiting" ? "border-dashed border-ink-3" : "border-ink-3"}`} />;
}

export function Sequence({ p, tz }: { p: ProjectView; tz: Fmt }) {
  const beats = sequence(p.jobs);
  const left = beats.filter((b) => b.kind !== "done").length;
  if (beats.length === 0) return null; // nothing on it, nothing drawn (client call 2026-11-24, 41:38)
  return (
    <section aria-labelledby="pt-h" className={card} style={{ "--delay": "180ms" } as React.CSSProperties}>
      <div className={cardHead}>
        <h2 id="pt-h" className={cardTitle}>Timeline</h2>
        <span className="text-[12px] text-ink-3">{beats.length - left} done · {left} to go</span>
      </div>
      {/* the rail runs down and each step's mark pops in turn once the card is on screen (ui/motion) */}
        <Reveal><ol className="grid max-h-[336px] overflow-y-auto overscroll-contain [scrollbar-width:thin] pr-1 [mask-image:linear-gradient(to_bottom,#000_calc(100%-20px),transparent)]">
          {beats.map((b, i) => {
            const first = i === 0 || beats[i - 1]!.kind !== b.kind, last = i === beats.length - 1;
            return (
              <li key={b.code} className="grid grid-cols-[18px_minmax(0,1fr)] gap-x-3">
                {first && <span className={`col-start-2 text-[12px] font-semibold pb-1 ${i ?"pt-2":""} ${b.kind ==="now"?"text-brand-ink":"text-ink-3"}`}>{GROUP[b.kind]}</span>}
                <span className="relative row-span-1 col-start-1 flex justify-center pt-0.5">
                  {!last && <span aria-hidden className={`grow-y absolute top-[18px] bottom-[-2px] w-[2px] rounded-full ${b.kind === "done" ? "bg-verified" : "bg-line"}`} style={{ transformOrigin: "center top", "--i": Math.min(i, 10) + 1 } as React.CSSProperties} />}
                  <span className="pop relative z-[1] grid" style={{ "--i": Math.min(i, 10) * 2 } as React.CSSProperties}><Mark b={b} /></span>
                </span>
                <span className="grid gap-0.5 pb-3 min-w-0">
                  <Link href={`/jobs/${b.code}`} className="text-[13px] font-semibold text-ink leading-[1.3] truncate hover:underline">{b.title}</Link>
                  <span className="text-[11.5px] text-ink-3 flex gap-1.5 flex-wrap"><span className="font-mono">{b.code}</span><span>· {b.word}{b.at ? `${b.kind === "next" ? ", due" : ""} ${fmtDate(b.at, tz)}` : ""}</span></span>
                </span>
              </li>
            );
          })}
        </ol></Reveal>
      {p.timeline.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer text-[12.5px] font-semibold text-ink-2 hover:text-ink w-fit">Every event ({p.timeline.length})</summary>
          <ol className="mt-2 grid gap-1.5 text-[12px] max-h-56 overflow-y-auto [scrollbar-width:thin]">
            {p.timeline.map((t, i) => <li key={i} className="flex gap-2 flex-wrap items-baseline"><span className="font-mono text-ink-2">{t.code}</span><span className="text-ink">{t.what}</span><span className="text-ink-3">{fmtDateTime(t.at, tz)}</span></li>)}
          </ol>
        </details>
      )}
    </section>
  );
}
