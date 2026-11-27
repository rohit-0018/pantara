// Bricks you sell (client call 2026-11-26, 40:14: "I run a plumbing company, I have a corporate profile and I sell plumbing bricks. You need
// to be able to overview all of that inside a project"): the project's bricks the reader's own company holds, each with what it pays and
// where it stands. Listing a brick your company sells into a project has no act yet, so its button says Coming soon.
import Link from "next/link";
import { fmt } from "@/core/money";
import type { ProjectView } from "../../project-queries";
import { jobState } from "../brick/BrickCard";
import { Soon } from "../Soon";
import { card, cardHead, cardTitle } from "./card";

export function Sells({ p }: { p: Pick<ProjectView, "jobs"> }) {
  const mine = p.jobs.filter((j) => j.mine);
  return (
    <section aria-labelledby="psell-h" className={card} style={{ "--delay": "210ms" } as React.CSSProperties}>
      <div className={cardHead}>
        <h2 id="psell-h" className={cardTitle}>Bricks you sell</h2>
        {mine.length > 0 && <span className="text-[12px] text-ink-3 tabular-nums">{mine.length}</span>}
      </div>
      {mine.length ? (
        <ul className="grid gap-2.5">
          {mine.map((j) => {
            const st = jobState(j);
            return (
              <li key={j.id} className="flex items-start gap-2.5 min-w-0 text-[13px]">
                <span aria-hidden className="mt-[5px] inline-block w-[3px] h-[11px] rounded-[2px] shrink-0" style={{ background: j.hue_solid }} />
                <Link href={`/jobs/${j.code}`} title={j.title} className="min-w-0 flex-1 font-semibold text-ink leading-[1.35] line-clamp-2 break-words hover:underline">{j.title}</Link>
                <span className="shrink-0 grid justify-items-end gap-0.5">
                  <span className="font-semibold text-ink tabular-nums whitespace-nowrap">{fmt(j.price, j.currency)}</span>
                  <span className={`text-[11.5px] font-semibold whitespace-nowrap ${st.ink}`}>{st.word}</span>
                </span>
              </li>
            );
          })}
        </ul>
      ) : <p className="text-[12.5px] text-ink-3">Nothing you sell is in it yet.</p>}
      <span><Soon label="Add a brick you sell" icon={<span aria-hidden className="text-[15px] leading-none">+</span>} /></span>
    </section>
  );
}
