/* ─── ROUND 18 · §③ · THE STUDIO ─────────────────────────────────────────────

   **His words:** *"like Higgsfield has a studio where you can see the entire
   movie production — manage and see the project, the profiles of who is working
   on what, how the business you are building is being built, deadlines, maps,
   plans, expected finish times."*

   ⛔ **AND `BRIEF-18`'s OWN CONSTRAINT IS THE MOST IMPORTANT LINE IN IT:
   `/block/[id]` ALREADY EXISTS AND BECOMES THE WORKSPACE.** *The fix for five
   doors and twenty-three rooms is not a twenty-fourth room.* Every piece is
   already modelled; this is a composition job.

   ⚑ DRIVEN BEFORE A LINE WAS WRITTEN. The block page already carries *The
   order* (the dependency graph), *The steps* (what can begin today), *What it
   carries*, *When the money arrives*, *Where it belongs* and *Your part in it*.
   **What it did NOT carry: who holds each job, when the whole thing lands,
   what the money has actually done, and the room.** Those four are this file.

   ── THE ORDER IS RUNEY'S · `notes/studio-references.md` ① ───────────────────

   > **Runey · a project** — refero `330d9bf7-5a97-4a60-b10d-188b6a3fcc14`,
   > opened. *What it is · what it is worth · when it happens · who is doing
   > what.* A row of figures where **each is a DIFFERENT KIND of money, not five
   > slices of one number**, then the time, then the people.

   ⛔ WHAT IS REFUSED FROM IT: `Expenses`. This product has no such concept, and
   a fifth card added to make a row of five is a figure invented to fill a grid
   — which is the one thing `house.ts`'s opening comment forbids.

   ── AND THE PEOPLE ARE ON THE WORK · `notes/studio-references.md` ③ ─────────

   ⛔ **S9 SAYS *each holder with their record, REACHABLE FROM THE BRICK THEY
   HOLD*, and that is the whole design decision.** A roster beside a task list
   makes a reader join two lists by eye. Here the person IS the row: their name,
   what they hold, what it is worth and where their record is. */
import Link from "next/link";
import { Avatar } from "./Picture";
import { Label, H, Panel, Btn, DomainMark } from "./prim";
import { Gantt } from "./Gantt";
import { ganttFor } from "@/lib/gantt";
import { Acts } from "./Acts";
import { StalledJobs } from "./Stalled";
import { stalledIn, holdingUp, owesElsewhere } from "@/lib/stalled";
import { Holding } from "./Holding";
import { AskHere } from "./AskHere";
import { withFrom } from "@/lib/from";
import { MEMBER_BY_HANDLE } from "@/lib/seed";
import { projectMoney } from "@/lib/money";
import { THREADS } from "@/lib/content";
import { standingOf } from "@/lib/standing";
import { NOW, DAY } from "@/lib/taxonomy";
import { money } from "@/lib/fmt";
import type { Brick, Block } from "@/lib/types";

const gbp = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };
const day = (t: number) => new Date(t).toISOString().slice(0, 10);

export function Studio({ block, bricks, me }: { block: Block; bricks: Brick[]; me?: string }) {
  /* ⛔ ROUND 19 · S2 · EVERY DOOR THIS COMPOSITION OPENS CARRIES THE WAY BACK.
     Driven before: of the eighteen content doors out of `/block/BL-0104`, eight
     could not be returned from in one press — including `/inbox?open=th-blk-…`,
     the room that exists BECAUSE this work exists. `lib/from.ts` says why the
     return is a path and not a name. */
  const home = `/block/${block.id}`;
  const out = (href: string) => withFrom(href, home);
  /* ⛔ ROUND 20 · W6 · THIS COMPONENT NO LONGER HAS ITS OWN OPINION ABOUT
     MONEY. It computed held/released/outstanding inline from the settlement
     rows while `blocks.ts` computed committed/upfront/deferred from the
     consideration — two models of one project's money in two files, which is
     the fault `lib/acts.ts` and `lib/atlas.ts` both name in their own headers.
     `lib/money.ts` `projectMoney` is the only answer now. */
  const m = projectMoney(bricks);

  /* ⛔ ROUND 20 · W4 · THE DEADLINE ARITHMETIC IS GONE WITH THE SECTION IT FED.
     Round eighteen's S10 computed the finish as the furthest `deadline` still
     standing, which was honest about its own source and wrong about the world:
     on `BL-0312` it served 2026-04-25 as an EXPECTED FINISH against a present
     of 2026-09-12. `lib/gantt.ts` projects from the chain and the pooled
     record instead, and it carries where its numbers came from. */
  /* ⛔ S9 · THE PEOPLE, AND EACH ONE IS THE WORK THEY HOLD. */
  const byHolder = new Map<string, Brick[]>();
  for (const b of bricks) if (b.holder) (byHolder.get(b.holder) ?? byHolder.set(b.holder, []).get(b.holder)!).push(b);
  const people = [...byHolder.entries()]
    .map(([handle, held2]) => ({
      handle, bricks: held2,
      gbp: held2.reduce((t, b) => t + b.consideration.reduce((u, p) => u + p.gbp, 0), 0),
      done: held2.filter((b) => ["settled", "verified"].includes(b.state)).length,
    }))
    .sort((a, z) => z.gbp - a.gbp);
  const unheld = bricks.filter((b) => !b.holder && b.state === "open");

  /* ⛔ S12 · THE ROOM IS ALREADY BUILT AND NOBODY CREATED IT. `content.ts` makes
     a thread per block whose members are computed from who holds the bricks —
     `th-blk-<id>`, `members: holders`. It exists because the work exists, and
     until now it was only reachable from the Inbox. */
  const room = THREADS.find((t) => t.block === block.id) ?? null;
  const lastMsg = room?.messages[room.messages.length - 1] ?? null;

  return (
    <>
      {/* ⛔ ROUND 19 · S1 · THE VERB, AND IT IS FIRST.
          Round eighteen built four sections of seeing and mounted no act at
          all. **A thing you can DO outranks every figure below it** — the
          ordering rule round sixteen decided, applied to a page that had no
          first tier to apply it to. `lib/acts.ts` carries the computation and
          the reason it is not written twice. */}
      {/* ⛔ ROUND 23 · G6 · THE FIVE ACTS THE STUDIO OFFERS PERFORM THE FIVE
          ACTS, AND THEY ARE THE VIEWER'S. *Round 18 built the reads — the most
          connected thing in the product — and its whole stack carried 0 onAct
          callbacks, 0 API routes and 0 server actions.* */}
      <Acts bricks={bricks} what="project" primary={false} home={home} me={me ?? ""} />

      {/* ⛔ ROUND 20 · W7 · DIRECTLY UNDER WHAT YOU CAN DO, because a job the
          market is refusing IS something you can do — and it is the one thing
          in the product that is not the project owner's fault and not their
          jobs' fault. `lib/stalled.ts` carries the measurement. */}
      <StalledJobs rows={stalledIn(bricks)} home={home} />

      {/* ⛔ ROUND 20 · W8 · ONE SHAPE, AND IT IS THE HALF THE GANTT BELOW
          physically cannot draw: 189 dependency edges, 146 with both ends in
          one project — the chart covers those. This is for work behind a job
          that is OUTSIDE the project, which is off the chart's frame by
          definition and 15 of 35 stones. */}
      <Holding stones={holdingUp(bricks)} home={home} />

      {/* ── what it is worth, and it is three answers ─────────────────── */}
      <section style={{ display: "grid", gap: 16 }}>
        {/* ⛔ ROUND 20 · W6 · §FOUR-Q. The three figures below carry their own
            one-line notes — "locked against criteria nobody has met yet",
            "paid out across N jobs", "agreed, not yet locked or paid" — so a
            sentence above them restating the same three definitions is the
            same fact twice on one screen. The heading says what the section
            is; the figures say what they are. */}
        <H level={2} sub={m.releases.length
          ? `${m.releases.length} ${m.releases.length === 1 ? "release" : "releases"} so far, each naming what let it go.`
          : "Nothing has been released out of this project yet."}>
          Where the money is
        </H>
        <div className="st-figs">
          {[
            { k: "Held", v: m.held, note: "locked against criteria nobody has met yet", href: "/money/held" },
            { k: "Released", v: m.released, note: `paid out across ${bricks.length} jobs`, href: "/money" },
            { k: "Outstanding", v: m.outstanding, note: "agreed, not yet locked or paid", href: "/money/owed" },
          ].map((f) => (
            <Link key={f.k} href={out(f.href)} className="st-fig">
              <Label>{f.k}</Label>
              {/* ⛔ ROUND 23 · G6 · W6's rule is now asserted rather than
                  asserted-about: these three sum to the committed total the
                  page prints above, and `npm run studio` reads all four off
                  the rendered markup. Driven across all 24 projects before the
                  attribute was added: the identity holds 24 of 24.
                  ⚑ `data-gbp`, never `data-figure` — the block page's own
                  comment on the total carries why. */}
              <b className="fig" data-gbp={f.v}>{gbp(f.v)}</b>
              <i>{f.note}</i>
            </Link>
          ))}
        </div>

        {/* ⛔ ROUND 20 · W6 · EVERY POUND THAT MOVED NAMES WHAT LET IT GO —
            AND SAYS HONESTLY WHEN THAT WAS THE WHOLE JOB. Driven across every
            project: 89 releases, of which **8 name an actual test** and 81
            read "the whole job was accepted". **Presenting all 89 as
            milestones would invent a milestone concept the record does not
            hold**, so the ones that name a test are marked and the rest say
            plainly what happened. */}
        {m.releases.length > 0 && (
          <span className="st-rel">
            {m.releases.slice(0, 5).map((r, i) => (
              <Link key={`${r.brick}-${i}`} href={`/brick/${r.brick}`} className="st-rel-row" data-test={r.test ? "" : undefined}>
                <b className="fig">{gbp(r.gbp)}</b>
                <span>{r.cause}</span>
                <i className="fig">{day(r.at)}</i>
              </Link>
            ))}
            {m.releases.length > 5 && (
              <i className="st-rel-more">
                and {m.releases.length - 5} more
                {m.tests > 0 && <> · {m.tests} of {m.releases.length} named a test rather than the whole job</>}
              </i>
            )}
          </span>
        )}
      </section>

      {/* ── when it lands, and what is waiting on what ──────────────── */}
      <section style={{ display: "grid", gap: 16 }}>
        {/* ⛔ ROUND 20 · W4 · THIS SECTION WAS *"When it lands"* AND IT IS THE
            GANTT NOW. `components/StudioWhen.tsx` is DELETED and so is the
            finish line above it. Two things were wrong with what was here and
            both were driven on the served page:

            ① THE FINISH WAS `Math.max(...openBricks.map(b => b.deadline))` —
            one line from the one field that cannot be trusted. On `BL-0312` it
            served **2026-04-25 · expected finish**, a date 140 days in the
            past against the product's own `NOW` of 2026-09-12.

            ② IT EXCLUDED `returned`. On `BL-0208` the returned `IN-0192`
            blocks `CP-0122`, which blocks `SC-0164`, which blocks `LE-0136` —
            **so the one job actually holding the project up did not appear in
            the list of what the project was waiting for.** The Gantt gives it a
            row, and the chain now projects `LE-0136` to 2027-01-10 instead of
            printing the deadline field's 2026-10-02, which was seventeen days
            BEFORE the job it waits on.

            ⚑ THE PAGE'S SECTION COUNT DOES NOT RISE. This replaces a section;
            it does not extend the page. */}
        <H level={2} sub="How long each job has run, where jobs like it usually finish, and which jobs cannot start because of which. The gaps are the dependencies.">
          When it lands
        </H>
        <Panel>
          <Gantt view={ganttFor(bricks)} home={`/block/${block.id}`} />
        </Panel>
      </section>

      {/* ── who is on it ─────────────────────────────────────────────── */}
      <section style={{ display: "grid", gap: 16 }}>
        <H level={2} sub={`${people.length} ${people.length === 1 ? "person holds" : "people hold"} work in this project${unheld.length ? `, and ${unheld.length} ${unheld.length === 1 ? "job is" : "jobs are"} open to anybody` : ""}.`}>
          Who is on it
        </H>
        <div className="st-people">
          {people.map((p) => {
            const m = MEMBER_BY_HANDLE[p.handle];
            const st = standingOf(p.handle);
            return (
              <div key={p.handle} className="st-person">
                <Link href={out(`/record/${p.handle}`)} className="st-who">
                  {/* ⛔ 32, NOT 34. `npm run type` holds every size prop to the nine
                      rungs unless the call structurally draws a box, and its
                      proximity window is what exempted this one — W10's
                      standing band, inserted right after it, pushed the `<svg`
                      out of that window. **A layout change silently removing an
                      exemption is exactly what the rung list exists to catch**,
                      and 32 is the right size beside a 116px band anyway. */}
                  <Avatar handle={p.handle} size={32} />
                  <span>
                    <b>{m?.name ?? p.handle}{p.handle === me ? " · you" : ""}</b>
                    {/* ⛔ ROUND 20 · W10 · CONFIDENCE IS A WIDTH, NOT A SCORE.
                        `standingOf` has always returned a 5–95% credible
                        interval and this line rendered `Math.round(st.score)`
                        and threw the rest away. Driven across the 56 project
                        holders: `ravi` is **95 [90–98], width 8** and
                        `vectorvale` is **60 [25–90], width 65** — a coin flip
                        spanning two thirds of the scale — and they printed as
                        two integers you could not tell apart.
                        ⚑ AND IT REMOVES A BORDERED SMALL OBJECT RATHER THAN
                        ADDING ONE: the score chip is a rule whose LENGTH is the
                        interval. A short dense span is a proven person; a long
                        faint one is a guess. */}
                    <span className="st-band" title={`${st.delivered} delivered, ${st.failed} failed · 5–95% credible interval`}>
                      <i style={{ left: `${st.lo}%`, width: `${Math.max(1.5, st.hi - st.lo)}%` }} />
                    </span>
                    <i>{Math.round(st.score)} standing, {st.lo}–{st.hi} · {p.done} of {p.bricks.length} closed · {gbp(p.gbp)}</i>
                    {/* ⛔ A COUNT AND AN AGE, NEVER THE JOB — `viewbar.ts` can
                        hide a job from this reader by track record, so naming
                        one would leak through a people list. Absent on 70% of
                        rows, with no empty state and no "0 overdue": the
                        absence is the data. */}
                    {(() => { const o = owesElsewhere(p.handle, block.id); return o ? (
                      <em className="st-owes">
                        Carrying {o.n === 1 ? "one job" : `${o.n} jobs`} <b className="fig">{o.days}d</b> past, elsewhere
                      </em>
                    ) : null; })()}
                  </span>
                </Link>
                {/* ⛔ S9 · THE WORK IS ON THE PERSON, NOT IN A SECOND LIST. A
                    roster beside a task list makes a reader join two lists by
                    eye; here the jobs somebody holds are under their name and
                    each one is its own door. */}
                <span className="st-holds">
                  {p.bricks.map((b) => (
                    <Link key={b.code} href={out(`/brick/${b.code}`)} className="st-hold">
                      <DomainMark id={b.domain} size={18} />
                      {b.title}
                    </Link>
                  ))}
                </span>
              </div>
            );
          })}
          {unheld.length > 0 && (
            <div className="st-person" data-open="">
              <span className="st-who">
                <span aria-hidden className="st-nobody" />
                <span>
                  <b>Nobody yet</b>
                  <i>{unheld.length} {unheld.length === 1 ? "job" : "jobs"} anybody who clears the bar can take</i>
                </span>
              </span>
              <span className="st-holds">
                {unheld.map((b) => (
                  <Link key={b.code} href={out(`/brick/${b.code}`)} className="st-hold">
                    <DomainMark id={b.domain} size={18} />
                    {b.title}
                  </Link>
                ))}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* ⛔ ROUND 24 · H4 · THE ANALYST, WHERE THE WORK IS. *It answered on its
          own tab and when tagged in a post, and a project — the one place a
          member is actually looking at work — had no way to ask.* **Scoped to
          the room this project sits in, or to what the asker can see when it
          sits in none**, and the answer says which. */}
      <AskHere
        asker={me ?? ""}
        scope={block.society ? { society: block.society } : { member: me ?? "" }}
        about={block.society ? "the work in this room" : "this project"} />

      {/* ── the room ─────────────────────────────────────────────────── */}
      {room && (
        <section style={{ display: "grid", gap: 16 }}>
          <H level={2} sub="Nobody created this room. It exists because the work does, and its members are whoever holds a job in it.">
            The room this work made
          </H>
          <Panel>
            <div style={{ display: "grid", gap: 12 }}>
              <span className="st-room-who">
                {room.members.slice(0, 8).map((h) => <Avatar key={h} handle={h} size={26} />)}
                <i>{room.members.length} {room.members.length === 1 ? "member" : "members"}, computed from who holds the bricks</i>
              </span>
              {lastMsg && (
                <p className="st-room-last">
                  <b>{MEMBER_BY_HANDLE[lastMsg.author]?.name?.split(" ")[0] ?? lastMsg.author}</b>{" "}
                  {lastMsg.body}
                  <i>{Math.max(1, Math.round((NOW - lastMsg.at) / DAY))}d ago</i>
                </p>
              )}
              <span className="st-room-go"><Btn href={out(`/inbox?open=${room.id}`)} size="sm">Open the room</Btn></span>
            </div>
          </Panel>
        </section>
      )}
    </>
  );
}
