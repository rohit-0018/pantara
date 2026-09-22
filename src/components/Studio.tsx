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
import { StudioWhen } from "./StudioWhen";
import { Acts } from "./Acts";
import { withFrom } from "@/lib/from";
import { MEMBER_BY_HANDLE, SETTLEMENTS, ME } from "@/lib/seed";
import { THREADS } from "@/lib/content";
import { standingOf } from "@/lib/standing";
import { NOW, DAY } from "@/lib/taxonomy";
import { money, until } from "@/lib/fmt";
import type { Brick, Block } from "@/lib/types";

const gbp = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };
const day = (t: number) => new Date(t).toISOString().slice(0, 10);

export function Studio({ block, bricks }: { block: Block; bricks: Brick[] }) {
  /* ⛔ ROUND 19 · S2 · EVERY DOOR THIS COMPOSITION OPENS CARRIES THE WAY BACK.
     Driven before: of the eighteen content doors out of `/block/BL-0104`, eight
     could not be returned from in one press — including `/inbox?open=th-blk-…`,
     the room that exists BECAUSE this work exists. `lib/from.ts` says why the
     return is a path and not a name. */
  const home = `/block/${block.id}`;
  const out = (href: string) => withFrom(href, home);
  const codes = new Set(bricks.map((b) => b.code));
  const rows = SETTLEMENTS.filter((r) => codes.has(r.brick));

  /* ⛔ S11 · THREE FIGURES, NOT ONE CUT THREE WAYS. Held is money that has left
     an issuer and not reached a holder; released is money that has arrived;
     outstanding is money nobody has moved yet. They answer three different
     questions and a single "total" answers none of them. */
  const held = rows.filter((r) => r.kind === "hold").reduce((t, r) => t + r.gbp, 0)
    - rows.filter((r) => r.kind === "release" || r.kind === "refund").reduce((t, r) => t + r.gbp, 0);
  const released = rows.filter((r) => r.kind === "release").reduce((t, r) => t + r.gbp, 0);
  const whole = bricks.reduce((t, b) => t + b.consideration.reduce((u, p) => u + p.gbp, 0), 0);
  const outstanding = Math.max(0, whole - released - Math.max(0, held));

  /* ⛔ S10 · WHEN IT LANDS, AND IT IS COMPUTED RATHER THAN PROMISED. The whole
     finishes when its LAST open job does — so the expected finish is the
     furthest deadline still standing, and a project whose last job is already
     late says so instead of quoting a date that has passed. */
  const openBricks = bricks.filter((b) => !["settled", "verified", "expired", "returned"].includes(b.state));
  const finish = openBricks.length ? Math.max(...openBricks.map((b) => b.deadline)) : null;
  const late = openBricks.filter((b) => b.deadline < NOW);
  const soonest = [...openBricks].sort((a, z) => a.deadline - z.deadline);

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
      <Acts bricks={bricks} what="project" primary={false} home={home} />

      {/* ── what it is worth, and it is three answers ─────────────────── */}
      <section style={{ display: "grid", gap: 16 }}>
        <H level={2} sub="Held has left the issuer and not arrived. Released has arrived. Outstanding is money nobody has moved yet.">
          Where the money is
        </H>
        <div className="st-figs">
          {[
            { k: "Held", v: Math.max(0, held), note: "locked against criteria nobody has met yet", href: "/money/held" },
            { k: "Released", v: released, note: `paid out across ${bricks.length} jobs`, href: "/money" },
            { k: "Outstanding", v: outstanding, note: "agreed, not yet locked or paid", href: "/money/owed" },
          ].map((f) => (
            <Link key={f.k} href={out(f.href)} className="st-fig">
              <Label>{f.k}</Label>
              <b className="fig">{gbp(f.v)}</b>
              <i>{f.note}</i>
            </Link>
          ))}
        </div>
      </section>

      {/* ── when it lands ────────────────────────────────────────────── */}
      <section style={{ display: "grid", gap: 16 }}>
        <H level={2} sub={finish
          ? `The whole finishes when its last open job does. ${openBricks.length} are still open.`
          : "Every job in it has closed."}>
          When it lands
        </H>
        <Panel>
          <div style={{ display: "grid", gap: 13 }}>
            {finish ? (
              <span className="st-finish">
                <b className="fig">{day(finish)}</b>
                <i>expected finish — the furthest deadline still standing</i>
                {late.length > 0 && (
                  /* ⛔ AND A PROJECT WHOSE JOBS ARE ALREADY LATE DOES NOT GET TO
                     QUOTE A CLEAN DATE. `walk` and `job` both fail a figure that
                     states a thing the rows underneath contradict. */
                  <em>{late.length} of them {late.length === 1 ? "is" : "are"} already past</em>
                )}
              </span>
            ) : (
              <span className="st-finish"><b className="fig">Closed</b><i>nothing in it is still running</i></span>
            )}
            {/* ⛔ S16 · THE ONE MOVEMENT THE STUDIO EARNS, and it is on the
                only thing here a reader has to keep their place in.
                `components/StudioWhen.tsx` carries the source and what was
                refused from it. */}
            <StudioWhen rows={soonest.slice(0, 6).map((b) => {
              const u = until(b.deadline);
              return { code: b.code, title: b.title, state: b.state, day: day(b.deadline), days: u.days, overdue: u.overdue };
            })} />
          </div>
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
                  <Avatar handle={p.handle} size={34} />
                  <span>
                    <b>{m?.name ?? p.handle}{p.handle === ME ? " · you" : ""}</b>
                    <i>{Math.round(st.score)} standing · {p.done} of {p.bricks.length} closed · {gbp(p.gbp)}</i>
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
