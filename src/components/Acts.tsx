/* ─── ROUND 19 · S1 · WHAT YOU CAN DO HERE ───────────────────────────────────

   The panel that turns a page you can only watch into one you can act from.
   **The computation is `lib/acts.ts` and it is not repeated here** — this file
   is the composition and nothing else.

   ── THE COMPOSITION · refero `330d9bf7` (Runey, a project), opened ──────────

   > **One control on the task list, not one per row.** `notes/studio-
   > references.md` ① took that rule for round eighteen and round eighteen only
   > spent it on reading. **It is the rule that keeps this from becoming the row
   > of buttons `BRIEF-19` S1 forbids:** the SCREEN's act is the one that closes
   > something, and each job's own act is quiet, on its row, as a door.

   ── THE EMPTY STATE · refero `56b931e7` (Navan, approvals), opened ──────────

   ⛔ **TAKEN: a single card in the content column where the list would be.**
   ⛔ **REFUSED: its copy.** *"There are no requests for approval. When a
   traveler requests approval it will show up here."* **That is a sentence about
   the software.** `BRIEF-19` S1 asks for the opposite and it is the harder
   half: **name who it is waiting on.**                                       */
import Link from "next/link";
import { takeJob } from "@/server/acts/takeJob";
import { deliverJob } from "@/server/acts/deliverJob";
import { tickJob } from "@/server/acts/tickJob";
import { returnJob } from "@/server/acts/returnJob";
import { rescopeJob } from "@/server/acts/rescopeJob";
import { ActBtn } from "./ActBtn";
import { Label, H, Panel, StateMark } from "./prim";
import { Avatar } from "./Picture";
import { type Act, actsOn, waitingOn, isLive } from "@/lib/acts";
import { ME } from "@/lib/seed";
import { until } from "@/lib/fmt";
import { withFrom } from "@/lib/from";
import type { Brick } from "@/lib/types";

/* ⛔ `primary` — WHETHER THIS PANEL CARRIES THE ACT, OR ONLY WHAT IT APPLIES TO.
   `npm run job` found the reason and it is round sixteen's rule: **the primary
   action sits with the fact that motivates it.** On both surfaces the HERO
   already had a control, and both were for a person with no relationship to
   the work — *take one of the four holding it up*, *take one of the N that are
   open*. **A member who HOLDS a job in this project came here to tick it, and
   that act was sitting below a dependency graph.** So the hero takes the first
   act and this panel drops it, rather than the two shouting at each other
   above one fold. */
/* ⛔ ROUND 23 · G6 · THE FIVE ACTS THIS PANEL OFFERS NOW PERFORM THE FIVE ACTS
   `src/server/acts/` HOLDS. *Round 19 built the panel and every control on it
   rendered "nothing has moved yet"; `G3` built the statements; this is the
   wire between them.*
   ⚑ **ONE ACT IS ONE JOB, so a control over four jobs is four acts from one
   press** — the panel already lists the jobs it applies to, precisely because
   "an act on a set whose members you cannot inspect is the *on your behalf*
   move `S1` forbids", and the confirmation says how many landed.
   ⛔ **AND IT PRESSES `moves`, NEVER `bricks`.** *Two of the five labels are
   singular — "Take ONE of the 3 that are open" — and the first wiring of this
   file took all three from one press.* `lib/acts.ts` carries which is which
   and why; the rule is round fifteen's and it is not restated here. */
const PERFORM: Record<Act["id"], (code: string) => Promise<{ ok: boolean; says: string }>> = {
  tick: tickJob, declare: deliverJob, handback: returnJob, take: takeJob, rescope: rescopeJob,
};

export async function performAct(id: Act["id"], codes: string[]): Promise<{ ok: boolean; says: string }> {
  "use server";
  const done: string[] = [];
  for (const code of codes) {
    const out = await PERFORM[id](code);
    if (!out.ok) {
      return { ok: false, says: `${out.says}${done.length ? ` ${done.length} of ${codes.length} went through first.` : ""}` };
    }
    done.push(code);
  }
  return { ok: true, says: done.length === 1 ? `Done — ${done[0]}.` : `Done — ${done.length} jobs: ${done.slice(0, 3).join(" · ")}${done.length > 3 ? " …" : ""}.` };
}

export function Acts({ bricks, what, primary = true, home, me }: { bricks: Brick[]; what: "project" | "venture"; primary?: boolean; home?: string; me?: string }) {
  /* ⛔ ROUND 19 · S2 · the jobs and the people this panel opens carry the way
     back to the surface that opened them. */
  const out = (href: string) => (home ? withFrom(href, home) : href);
  /* ⛔ AND WHOSE ACTS THEY ARE COMES FROM THE CALLER, WHICH COMES FROM THE
     SESSION. `actsOn` defaults to `ME` — the protagonist — so every member saw
     the protagonist's controls, which is the third surface in this round to
     have done it. */
  const acts = actsOn(bricks, me);
  const waits = waitingOn(bricks);
  const live = bricks.filter(isLive).length;
  const [first, ...rest] = acts;

  return (
    <section style={{ display: "grid", gap: 16 }} id="acts">
      <H level={2} sub={first
        ? (primary
            ? `Every one of these is an act ${first.bricks.length === 1 ? "this job's own page" : "each job's own page"} offers. Taken from here instead.`
            : `${first.label} — the control is at the top of this page. ${first.bricks.length === 1 ? "This is the job" : `These are the ${first.bricks.length} jobs`} it applies to.`)
        : `Nothing in ${what === "project" ? "this project" : "this venture"} is waiting on you.`}>
        What you can do here
      </H>

      {first ? (
        <Panel>
          <div style={{ display: "grid", gap: 14 }}>
            {/* ⛔ THE SCREEN'S ACT, AND THE COUNT LIVES IN ITS LABEL. `SCREENS.md`
                already binds this on the block page: a project with one job open
                and a project with nine are different propositions and the button
                should not hide which. */}
            {/* ⛔ NOT `full`. The brick page passes `full` because it sits in a
                narrow column; this panel is the page's width, and a brand bar
                850px wide with six words floating in the middle of it is the
                same fault round eighteen found on the Studio's deadline rows.
                It sizes to its label. */}
            {primary && (
              <span className="ac-go">
                <ActBtn kind="decides" tone="brand"
                  label={first.label} ask={first.ask} done={first.done}
                  act={performAct.bind(null, first.id, first.moves.map((b) => b.code))} />
              </span>
            )}

            {/* ⛔ AND THE JOBS IT APPLIES TO, AS DOORS. A member about to tick
                four jobs at once should be able to open any of them first —
                an act on a set whose members you cannot inspect is exactly the
                "on your behalf" move S1 forbids. */}
            <span className="ac-on">
              {first.bricks.slice(0, 6).map((b) => {
                const u = until(b.deadline);
                return (
                  <Link key={b.code} href={out(`/brick/${b.code}`)} className="ac-job">
                    <StateMark state={b.state as never} size="sm" />
                    <span className="ac-job-t">{b.title}</span>
                    <span className="fig ac-job-d" data-over={u.overdue ? "" : undefined}>
                      {u.overdue ? `${Math.abs(u.days)}d over` : `${u.days}d left`}
                    </span>
                  </Link>
                );
              })}
              {first.bricks.length > 6 && (
                <i className="ac-more">and {first.bricks.length - 6} more, all of them on the list above</i>
              )}
            </span>

            {/* ⛔ EVERY OTHER ACT, QUIET. They are real and they are not what a
                reader came here to do — the one that CLOSES something outranks
                the one that starts something, whatever the counts are. */}
            {rest.length > 0 && (
              <span className="ac-rest">
                {rest.map((a) => (
                  <ActBtn key={a.id} kind="decides" size="sm"
                    label={a.label} ask={a.ask} done={a.done}
                    act={performAct.bind(null, a.id, a.moves.map((b) => b.code))} />
                ))}
              </span>
            )}
          </div>
        </Panel>
      ) : (
        /* ⛔ NOT "NOTHING TO SHOW". WHO. */
        <Panel>
          <div style={{ display: "grid", gap: 13 }}>
            {/* ⛔ THE LABEL ONLY WHEN THERE IS SOMEBODY. A heading reading
                "Who it is waiting on" above a sentence saying nobody is the
                Navan fault wearing a better word. */}
            {waits.length > 0 && <Label>Who it is waiting on</Label>}
            {waits.length ? (
              <span className="ac-waits">
                {waits.map((w) => (
                  <Link key={w.handle} href={out(`/record/${w.handle}`)} className="ac-wait">
                    <Avatar handle={w.handle} size={30} />
                    <span>
                      <b>{w.name}{w.handle === ME ? " · you" : ""}</b>
                      <i><b className="fig">{w.n}</b> {w.n === 1 ? "job" : "jobs"} — {w.why}</i>
                    </span>
                  </Link>
                ))}
              </span>
            ) : (
              <p className="ac-none">
                {live === 0
                  ? "Every job in it has closed. There is nothing left to wait for."
                  : `${live} ${live === 1 ? "job is" : "jobs are"} still open and none of them is waiting on a person — each is waiting on a job before it. The order above says which.`}
              </p>
            )}
          </div>
        </Panel>
      )}
    </section>
  );
}
