/* ─── ROUND 20 · W8 · ONE SHAPE, AND IT SAYS WHEN IT IS NOBODY ───────────────

   **The measurement is `lib/stalled.ts` `holdingUp`.** One mark: the thing with
   the most work queued behind it.

   ⛔ **THE DISTINCTION THE ROW EXISTS FOR IS *A SLOW PERSON* VERSUS *AN EMPTY
   SEAT*, and the record says the second is the common case: 22 of 35 stones
   have nobody holding the job at all.** *A roster of named people would point
   at the wrong thing twenty-two times in thirty-five and blame teammates for a
   hiring gap.*

   ⚑ **AND THE HALF THE GANTT CANNOT DRAW: work behind this job that is OUTSIDE
   the project.** *A project owner cannot otherwise see that his own late job is
   holding up a business he has never heard of.*                              */
import Link from "next/link";
import { H, Panel, DomainMark } from "./prim";
import { Avatar } from "./Picture";
import { money } from "@/lib/fmt";
import { withFrom } from "@/lib/from";
import { MEMBER_BY_HANDLE, BLOCK_BY_ID } from "@/lib/seed";
import type { Stone } from "@/lib/stalled";

const gbp = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

export function Holding({ stones, home }: { stones: Stone[]; home: string }) {
  const s = stones[0];
  if (!s) return null;
  const out = (h: string) => withFrom(h, home);
  const who = s.holder ? MEMBER_BY_HANDLE[s.holder] : null;

  return (
    <section style={{ display: "grid", gap: 16 }} id="holding">
      <H level={2} sub={s.empty
        ? "Nobody is holding it. This is not somebody being slow — it is a seat that was never filled."
        : `${who?.name ?? s.holder} is holding it, and everything below waits on that one job.`}>
        What is holding this up
      </H>
      <Panel>
        <div className="hd">
          <Link href={out(`/brick/${s.brick.code}`)} className="hd-top">
            {/* ⛔ AN EMPTY SEAT IS NOT A PERSON AND IS NOT DRAWN AS ONE. */}
            {s.empty
              ? <span aria-hidden className="hd-seat" />
              : <Avatar handle={s.holder!} size={32} />}
            <span>
              <b>{s.brick.title}</b>
              <i>{s.empty ? "nobody has taken it" : `${who?.name ?? s.holder} · ${s.brick.state}`}</i>
            </span>
            <span className="fig hd-gbp">{gbp(s.gbp)}<em>waiting behind it</em></span>
          </Link>

          <span className="hd-behind">
            {s.behind.slice(0, 5).map((b) => {
              const elsewhere = b.block !== s.brick.block;
              return (
                <Link key={b.code} href={out(`/brick/${b.code}`)} className="hd-row" data-out={elsewhere ? "" : undefined}>
                  <DomainMark id={b.domain} size={16} />
                  <span>{b.title}</span>
                  {/* ⛔ THE HALF EVERY PROJECT-SCOPED VIEW HIDES. */}
                  {elsewhere && (
                    <i>{b.block ? `in ${BLOCK_BY_ID[b.block]?.name ?? b.block}` : "a job on its own"}</i>
                  )}
                </Link>
              );
            })}
          </span>

          {s.outside.length > 0 && (
            <p className="hd-say">
              {/* ⛔ A SOLO BRICK IS OUTSIDE THIS PROJECT AND IS NOT ANOTHER
                  PROJECT. The first draft said "in another project" under a
                  row reading "in no project" — the surface contradicting
                  itself in two lines, on the one sentence the row exists for. */}
              <b className="fig">{s.outside.length}</b> of {s.behind.length}{" "}
              {s.behind.length === 1 ? "job" : "jobs"} behind it {s.outside.length === 1 ? "is" : "are"}{" "}
              {s.otherProjects > 0 && (
                <>in {s.otherProjects === 1 ? "another project" : `${s.otherProjects} other projects`}</>
              )}
              {s.otherProjects > 0 && s.solo > 0 && <>, and </>}
              {s.solo > 0 && <>on {s.solo === 1 ? "its own, in no project" : "their own, in no project"}</>}
              {" "}— work this one is holding up outside its own frame.
            </p>
          )}
        </div>
      </Panel>
    </section>
  );
}
