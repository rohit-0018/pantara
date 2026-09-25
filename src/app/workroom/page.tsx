import * as React from "react";
import Link from "next/link";
import { ActBtn } from "@/components/ActBtn";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Room, Shelf } from "@/components/Room";
import { Doorway } from "@/components/Doorway";
import { TwoClocks } from "@/components/TwoClocks";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, Money, DomainMark, StateMark } from "@/components/prim";
import { CallRoom } from "@/components/CallRoom";
import { ClerkDoor } from "@/components/ClerkDoor";
import { isOperator } from "@/lib/house";
import { SpringNum, Deplete, StackBar } from "@/components/draw";
import { CALLS, CALL_NOTES , CLERK_PRICE } from "@/lib/content";
import { BRICKS, BRICK_BY_CODE, MEMBER_BY_HANDLE, VENTURES, SOCIETIES } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { NOW, DAY } from "@/lib/taxonomy";
import { SURFACE_HUE, DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { date, dateLong, clock, TZ, totalGbp, until, ago } from "@/lib/fmt";
import { Countdown } from "@/components/Countdown";
import { Calendars } from "@/components/Calendars";
/* ⛔ ALIASED, BECAUSE THIS PAGE ALREADY HAS A `past` — its list of calls that
   have been held. *The import shadowed it and the type checker caught it as
   "Type 'Call[]' has no call signatures", which is the same fault the other way
   round.* */
import { past as rungFor } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

export const metadata = pageMeta("workroom");

export const dynamic = "force-dynamic";

const RELATIONS = [
  "a room you are both in", "an invitation between you", "a message in either direction",
  "jobs you both hold in one venture", "a standing offer to hand something on",
];

/* ⛔ ROUND 38 · N2 · THE LISTS ON THIS PAGE ENDED AT A NUMBER SOMEBODY TYPED.
   *Each gets its own rung, with its own total.* */
export default async function Workroom(
  { searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> },
) {
  const sp = await searchParams;
  const hue = SURFACE_HUE.workroom;
  /* ⛔ ROUND 26 · K3 · WHOSE DIARY THIS IS. *Every call, every deadline, every
     clerk mark and the time zone the clock is drawn in were the protagonist's —
     so the Workroom showed each member somebody else's day, down to "Call with
     …" naming two people neither of whom is the reader.* */
  await hydrate();
  const you = await youAre();
  const mine = CALLS.filter((c) => c.requester === you || c.recipient === you);
  const upcoming = mine.filter((c) => c.start > NOW && ["accepted", "requested", "proposed"].includes(c.state)).sort((a, z) => a.start - z.start);
  const pending = mine.filter((c) => c.state === "requested" || c.state === "proposed");
  const past = mine.filter((c) => c.state === "done").sort((a, z) => z.start - a.start);
  /* how long the oldest unanswered request has been outstanding — the fact the
     three door-counts cannot carry, and the one a person actually acts on */
  /* a `Call` carries no asked-at, so the age of the request is measured from the
     time it proposes — which is the only date on the row and the one the reader
     is looking at. A request for next Tuesday that nobody has answered is
     "waiting on an answer" whether it was sent yesterday or last month, and the
     figure says which by counting from the proposed slot. */
  const oldestPending = pending.length
    ? Math.max(...pending.map((c) => Math.abs(Math.floor((NOW - c.start) / DAY))))
    : null;
  /* ⛔ ROUND 14 · S2 · THE INSTANT THE LONGEST WAIT STARTED, not how many days
     it rounds to. `/workroom` measured ZERO on scroll and at rest, and the one
     thing on it that is genuinely moving is that somebody has not answered you
     — the same finding as `/trust`'s report queue, on the same day, for the
     same reason: a queue a human works is where elapsed time IS the subject.
     The server still renders the rounded figure, so the page is right before
     any script runs. */
  const oldestPendingAt = pending.length
    ? Math.min(...pending.map((c) => c.start))
    : null;

  /* One list in time order: accepted calls and job deadlines interleaved. */
  const deadlines = BRICKS.filter((b) => b.holder === you && ["held", "delivered"].includes(b.state) && b.deadline > NOW - 3 * DAY)
    .map((b) => ({ kind: "deadline" as const, at: b.deadline, brick: b }));
  const callItems = upcoming.filter((c) => c.state === "accepted").map((c) => ({ kind: "call" as const, at: c.start, call: c }));
  /* ⛔ ROUND 38 · N2 · the diary's rung sits with the diary. */
  const dayRows = [...deadlines, ...callItems].sort((a, z) => a.at - z.at);
  const open_diary = rungFor(sp.diary, 12, dayRows.length);
  const diary = dayRows.slice(0, open_diary.cap);
  const next = diary[0];

  const liveCall = upcoming[0] ?? mine[0];
  const liveBrick = liveCall?.subjectKind === "brick" ? BRICK_BY_CODE[liveCall.subject] : undefined;
  /* ⛔ ROUND 26 · K3 · optional, because a member who joined at the door has
     no jurisdiction on their row and the protagonist always did. */
  const myTz = TZ[MEMBER_BY_HANDLE[you]?.jurisdiction] ?? TZ.GB;

  const notes = CALL_NOTES.filter((n) => mine.some((c) => c.id === n.call));
  /* ⛔ ROUND 17 · §Q1 · THIS COUNTED THE CALLS WHERE BOTH SIDES SAID YES.
     Nobody is asked now, so the honest figure is how many were WRITTEN DOWN —
     and the panel says who turned each on rather than who agreed to it. */
  const written = mine.filter((c) => c.clerk.on).length;
  const byMe = mine.filter((c) => c.clerk.by === you).length;

  /* ⛔ ROUND 38 · N2 · a rung per list, each with its own total */
  const open_pending = rungFor(sp['pending'], 3, (pending).length);
  const open_notes = rungFor(sp['notes'], 6, (notes).length);
  return (
    <Shell title="The Workroom" hue={hue} wide>
      <div style={{ display: "grid", gap: 30, paddingTop: 6 }}>

        <Doorway
          shape="state"
          eyebrow="The Workroom"
          icon="workroom"
          hue={hue}
          job="Nothing gets retyped"
          fact="Every call points at a job, a venture or a room. What you settle is written to it."
          /* ⛔ §J1 · THE NEXT CALL, AND THE DOOR INTO IT. `Join` existed on
             the call row below the fold; the one thing a person opens this
             surface to do is get into the call that is next. */
          actions={<Btn href="#upcoming" tone="brand">Open the next call</Btn>}
          /* ⛔ ROUND THREE N1 · THE DOORWAY PRINTED THE SAME THREE FIGURES
              TWICE, 278px APART, IN TWO SHAPES. `state` and `ways` were filled
              from the same three arrays: `4` at 108px (y 284), `3`/`4` at 30px
              (y 468), then `4`/`3`/`4` at 14px (y 562). SIX NUMERALS, THREE
              FACTS — and a reader's first question is why it is telling them 4
              twice.
              The `ways` below are doors and they carry their own counts, which
              is what a door is for. The `state` says the things the doors cannot:
              how much of your week this is, and how long the answers have been
              outstanding. */
          state={[
            { figure: String(upcoming.length + pending.length + past.length), label: "calls on your record" },
            /* `upcoming` is every call still ahead of you, not a seven-day window —
               the label says what the filter does */
            { figure: String(upcoming.length), label: "still to happen" },
            { figure: oldestPending === null ? "—" : `${oldestPending}d`, /* ⛔ SIX WORDS TO THREE. With the live clock under it the label was the
                 third statement of one fact: "23d" · "the oldest answer you are
                 waiting on" · "23d 05:44:51 waiting". */
              label: oldestPending === null ? "nothing waiting on an answer" : "oldest answer waiting",
              note: oldestPendingAt !== null
                ? <Countdown at={oldestPendingAt} overdue verb="waiting" fallback={`${oldestPending}d waiting`} />
                : undefined },
          ]}
          ways={[
            { href: "#upcoming", name: "Coming up", icon: "clock", figure: String(upcoming.length), label: "on the calendar" },
            { href: "#pending", name: "Waiting on an answer", icon: "request", figure: String(pending.length), label: "proposed, unaccepted", accent: "var(--color-delivered)" },
            { href: "#past", name: "What was decided", icon: "history", figure: String(past.length), label: "held and written down", accent: "var(--color-verified)" },
          ]}
          aside={<div style={{ width: "100%", textAlign: "left" }}>
            {next && (
              <div style={{ padding: 20, borderRadius: "var(--r-card)", background: "var(--color-surface)", display: "flex", justifyContent: "space-between", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
                <div style={{ display: "grid", gap: 5, minWidth: 0 }}>
                  <Label tone={hue.solid}>Next thing to happen</Label>
                  {next.kind === "call" ? (
                    <>
                      <span style={{ fontSize: 17.5, fontWeight: 700, letterSpacing: "-0.024em" }}>
                        Call with {MEMBER_BY_HANDLE[next.call.requester === you ? next.call.recipient : next.call.requester]?.name}
                      </span>
                      <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
                        About {next.call.subjectKind} {next.call.subject} · {dateLong(next.at)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span style={{ fontSize: 17.5, fontWeight: 700, letterSpacing: "-0.024em" }}>{next.brick.title} is due</span>
                      <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{dateLong(next.at)}</span>
                    </>
                  )}
                </div>
                <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                  {/* ⛔ 9V · `deadline` is passed rather than the caller's own
                      zone being handed in twice. A deadline is not a meeting:
                      it has one time, and it is yours. */}
                  <TwoClocks at={next.at} a={myTz} deadline={next.kind !== "call"}
                    b={next.kind === "call" ? (TZ[MEMBER_BY_HANDLE[next.call.requester === you ? next.call.recipient : next.call.requester]?.jurisdiction] ?? TZ.US) : myTz} />
                  {next.kind === "call" ? <Btn tone="brand">Join</Btn> : <Btn href={`/brick/${next.brick.code}`}>Open the job</Btn>}
                </div>
              </div>
            )}

            {/* I2 · the choice is made HERE, at the door, before the call opens. */}
            {next?.kind === "call" && (
              <div style={{ marginTop: 14 }}>
                <ClerkDoor
                  callId={next.call.id}
                  minutes={Math.max(1, Math.round((next.call.end - next.call.start) / 60_000))}
                  perCall={CLERK_PRICE.perCall}
                  perMinute={CLERK_PRICE.perMinute}
                  them={MEMBER_BY_HANDLE[next.call.requester === you ? next.call.recipient : next.call.requester]?.name.split(" ")[0] ?? "them"}
                  startedBy={next.call.clerk.by}
                  initial={next.call.clerk.on}
                  paid={isOperator(you)}
                />
              </div>
            )}
          </div>}
        />

        {liveCall && (
          <section id="live" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
            <H level={2} >In the room</H>
            <CallRoom
              participants={[
                { handle: you, name: MEMBER_BY_HANDLE[you]?.name ?? you },
                { handle: liveCall.requester === you ? liveCall.recipient : liveCall.requester, name: MEMBER_BY_HANDLE[liveCall.requester === you ? liveCall.recipient : liveCall.requester]?.name ?? "" },
              ]}
              subject={liveCall.subject} subjectKind={liveCall.subjectKind}
              brickTitle={liveBrick?.title} brickCode={liveBrick?.code}
              brickPrice={liveBrick ? totalGbp(liveBrick.consideration) : undefined}
            />
          </section>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.25fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="wr-grid">
          <section id="upcoming" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
            <H level={2} >The diary</H>
            <div style={{ display: "grid", gap: 10 }}>
              {diary.map((d, i) => {
                const days = Math.round((d.at - NOW) / DAY);
                const band = days <= 1 ? "Today or tomorrow" : days <= 7 ? "This week" : "Later";
                const prevBand = i === 0 ? null : (() => { const pd = Math.round((diary[i - 1].at - NOW) / DAY); return pd <= 1 ? "Today or tomorrow" : pd <= 7 ? "This week" : "Later"; })();
                return (
                  <React.Fragment key={d.kind === "call" ? d.call.id : d.brick.code}>
                    {band !== prevBand && <Label style={{ marginTop: i ? 10 : 0 }}>{band}</Label>}
                    {/* ⛔ ROUND THREE N7 · KEYBOARD USERS GOT TWELVE ROWS OF
                        NOTHING, AND SO DID EVERYBODY ELSE. The full tab order was
                        twenty stops and not one of them was a diary item — and
                        with `cursor: auto` and no handler a mouse user had
                        nothing to click either. The largest section of the tab
                        was unreachable by any means.
                        ⛔ AND N6 IS WHY IT MATTERS: eleven of the twelve items
                        are JOB DEADLINES drawn from `BRICKS.filter(holder ===
                        ME)`, which is what /work is for. If the Workroom is
                        going to show another tab's content it can at least be a
                        door into it — a deadline row opens the job, a call row
                        opens what the call is about. Both destinations already
                        exist; the row simply was not one. */}
                    {/* ⛔ ROUND ELEVEN · N2 · A CALL ROW OPENS THE CALL.
                        Round three made this row a door and had to send it to
                        what the call was ABOUT, because **a call had no page**
                        — `FOUND-NOT-FIXED.md` 2: *"a call is the only
                        first-class object in Pantara with no page."* It has
                        one now, and the row points at the object it names
                        rather than at the object that object points at. The
                        subject is still one click further, on the call's own
                        page, where it belongs. */}
                    <Link
                      href={d.kind === "call"
                        ? `/call/${d.call.id}`
                        : `/brick/${d.brick.code}`}
                      className="wr-row"
                      style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 14, alignItems: "center", padding: "14px 18px", borderRadius: "var(--r-sm)", background: "var(--color-surface)" }}>
                      {/* ⛔ ROUND 14 · S3 · THE 40px FIELD SQUARE RESTATED THE
                          TWO LETTERS ON THE LINE UNDER IT. A deadline row reads
                          "Deadline · SC-0122", and beside it sat a coloured box
                          saying "SC" — ten of them down the diary. Identical
                          finding to `/venture`'s wall this morning, and the
                          same answer: the hue is the signature and it moves
                          onto the code, where it does two jobs. A CALL row
                          keeps a mark, because "CALL" is not repeated anywhere
                          on the line and the two kinds have to be told apart at
                          a glance. */}
                      {d.kind === "call" ? (
                        <span style={{
                          width: 40, height: 40, borderRadius: "var(--r-xs)", display: "grid", placeItems: "center",
                          background: hue.room, color: hue.deep, fontSize: 11.5, fontWeight: 700,
                        }} className="fig">CALL</span>
                      ) : (
                        <span aria-hidden style={{
                          width: 3, height: 40, borderRadius: "var(--r-pill)", justifySelf: "center",
                          background: DOMAIN_HUE[d.brick.domain].solid,
                        }} />
                      )}
                      <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
                        <span style={{ fontSize: 13, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {d.kind === "call"
                            ? `Call with ${MEMBER_BY_HANDLE[d.call.requester === you ? d.call.recipient : d.call.requester]?.name}`
                            : d.brick.title}
                        </span>
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                          {d.kind === "call"
                            ? `About ${d.call.subjectKind} ${d.call.subject}`
                            : <>Deadline · <span style={{ fontWeight: 700, color: DOMAIN_HUE[d.brick.domain].deep }}>{d.brick.code}</span></>}
                        </span>
                      </span>
                      <span style={{ display: "grid", gap: 3, justifyItems: "end" }}>
                        <span style={{ fontSize: 13, fontWeight: 650 }}>{date(d.at)}</span>
                        {/* ⛔ [R2 B19] · AN OVERDUE DEADLINE READ "now". A date
                            that has gone is not a date that is here, and this is
                            a list a person scans for what is late. */}
                        <span style={{ fontSize: 11.5, fontWeight: days < 0 ? 700 : 400, color: days < 0 ? "var(--color-held-deep)" : "var(--color-ink-3)" }}>
                          {days < 0 ? `${Math.abs(days)}d over` : days === 0 ? "today" : `in ${days}d`}
                        </span>
                      </span>
                    </Link>
                    {/* I2 · every upcoming call carries its door. The choice is
                        made here, before the call, never inside it. */}
                    {d.kind === "call" && d.at >= NOW && (
                      <ClerkDoor
                        callId={d.call.id}
                        minutes={Math.max(1, Math.round((d.call.end - d.call.start) / 60_000))}
                        perCall={CLERK_PRICE.perCall}
                        perMinute={CLERK_PRICE.perMinute}
                        them={MEMBER_BY_HANDLE[d.call.requester === you ? d.call.recipient : d.call.requester]?.name.split(" ")[0] ?? "them"}
                        startedBy={d.call.clerk.by}
                        initial={d.call.clerk.on}
                        paid={isOperator(you)}
                      />
                    )}
                  </React.Fragment>
                );
              })}
              <PastEnd shown={Math.min(open_diary.cap, dayRows.length)} total={dayRows.length}
                what="entries in the diary" past={open_diary} param="diary" href={`/workroom`} />
            </div>
          </section>

          <div style={{ display: "grid", gap: 16 }}>
            {pending.length > 0 && (
              <div id="pending" style={{ scrollMarginTop: 76 }}>
              <Panel>
                <div style={{ display: "grid", gap: 14 }}>
                  <Label>Waiting on an answer</Label>
                  {pending.slice(0, open_pending.cap).map((c) => {
                    const them = c.requester === you ? c.recipient : c.requester;
                    const theirTz = TZ[MEMBER_BY_HANDLE[them]?.jurisdiction] ?? TZ.US;
                    const iAsked = c.requester === you;
                    return (
                      <div key={c.id} style={{ display: "grid", gap: 10, padding: 16, borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                          <MemberName handle={them} size={13} squareSize={22} />
                          <Chip hue={c.state === "proposed" ? STATE_HUE.delivered : STATE_HUE.open}>{c.state}</Chip>
                        </div>
                        <TwoClocks at={c.start} a={myTz} b={theirTz} />
                        <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                          Allowed because of {c.relation}.
                        </span>
                        {!iAsked ? (
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                            <ActBtn label="Accept" records="the call" tone="brand" kind="decides" ask="It goes in both calendars and the room opens at that time." done="Accepted — it is in both calendars" />
                            <ActBtn label="Propose another time" records="the call, for them to accept or refuse" kind="asks" placeholder="Which time suits you?" done="Proposed — the request stays open until they answer" />
                            <ActBtn label="Decline" records="the call" kind="decides" ask="They see that you declined. Nothing is written against either record." done="Declined" />
                          </div>
                        ) : (
                          /* ⛔ ROUND THREE N9 · THREE IDENTICAL CARDS, EACH ENDING
                             IN A SENTENCE ABOUT A CONTROL THAT IS NOT THERE. All
                             three pending requests take this branch, so the
                             section rendered "Proposing a new time leaves the
                             request open." three times under three identical
                             shells with ZERO buttons in it. On the rendered
                             screen that is a bug, not a state.
                             The person who asked has two real things they can do
                             and one real thing they need to know: how long it has
                             been sitting, and that only the other side can move
                             it. */
                          <div style={{ display: "grid", gap: 9 }}>
                            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                              You asked. Only {MEMBER_BY_HANDLE[them]?.name?.split(" ")[0] ?? "they"} can
                              accept, decline or propose another time — nothing here moves until they do.
                            </span>
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                              <ActBtn label="Ask again" records="the request" kind="asks"
                                placeholder="Anything to add?" done="Asked again — it is on the request" />
                              <ActBtn label="Withdraw it" records="the request" kind="decides"
                                ask="The request disappears from both sides. Nothing is written against either record."
                                done="Withdrawn" />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <PastEnd shown={Math.min(open_pending.cap, (pending).length)} total={(pending).length}
                    what="waiting on a person" past={open_pending} param="pending" href={`/workroom`} />
                </div>
              </Panel>
              </div>
            )}

            <Panel hue={SURFACE_HUE.analyst}>
              <div style={{ display: "grid", gap: 12 }}>
                <Label tone={SURFACE_HUE.analyst.deep}>Ask for a call in a sentence</Label>
                {/* ─── ⛔ ROUND 40 · N1 · THIS CARD NAMED A MAN HE HAS NEVER HEARD OF ──

                    ⛔ **DRIVEN 2026-09-25 ON A BRAND-NEW ACCOUNT:** *the panel
                    parsed a sentence into a card reading* **Who: Ravi
                    Subramanian · When: Thu 17 Sep, 09:00 · About: PR-0143**
                    *— a seeded member and a job code the reader has no
                    connection to — under a live* **"Confirm and ask them"**.
                    **Nothing on it was his and the control looked ready to
                    send.**

                    ⛑ **THE TEACHING SURVIVES AND THE BORROWED ROW DOES NOT.**
                    *The shape of the sentence is the product explaining itself,
                    which is legitimate; the parsed card was another member's
                    record presented as this member's business.*
                    ⛒ **AND WHERE THERE IS NOTHING, IT SAYS SO AND OFFERS THE
                    ONE THING THAT WOULD START IT** — *`N1`'s END for the four
                    surfaces he did not rule on.* **The way in is not a control
                    invented for this panel: the five ways in are listed
                    directly below and they all begin with work.** */}
                <div style={{ padding: "13px 16px", borderRadius: "var(--r-sm)", background: "var(--color-surface)", fontSize: 13, lineHeight: 1.5 }}>
                  “@pantara set up 30 minutes with them on Thursday morning about that job”
                </div>
                {mine.length === 0 ? (
                  <div style={{ display: "grid", gap: 9, padding: 16, borderRadius: "var(--r-sm)", background: "var(--color-surface)" }}>
                    <Label>Nothing to parse yet</Label>
                    <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                      There is nobody the record puts you next to yet, so there is nobody to ask. Take a job
                      or issue one, and the person on the other side of it becomes somebody you can call.
                    </span>
                    <div style={{ display: "flex", gap: 8, marginTop: 2 }}>
                      <Btn href="/market/open" tone="brand" size="sm">Find work</Btn>
                    </div>
                  </div>
                ) : (
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                    It comes back as an editable card — who, when, how long and what it is about — and
                    nothing is sent until you confirm it. The other party still has to approve.
                  </span>
                )}
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Who you are allowed to call</Label>
                <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  You can only call somebody the record already puts you next to. There are exactly five ways in:
                </span>
                <div style={{ display: "grid", gap: 6 }}>
                  {RELATIONS.map((r) => (
                    <span key={r} style={{ display: "flex", gap: 9, alignItems: "center", fontSize: 13 }}>
                      <span style={{ width: 3, height: 10, borderRadius: 2, background: hue.solid }} />{r}
                    </span>
                  ))}
                </div>
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                  A refusal names all five.
                </span>
              </div>
            </Panel>
          </div>
        </div>

        <section id="past" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
          <H level={2} >What came out of the calls</H>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }}>
            {notes.slice(0, open_notes.cap).map((n) => (
              <Panel key={n.id} hue={n.kind === "summary" ? SURFACE_HUE.analyst : n.kind === "transcript" ? { room: "var(--color-sunk)" } : undefined}>
                <div style={{ display: "grid", gap: 9 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                    <Chip>{n.kind}</Chip>
                    <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{date(n.at)}</span>
                  </div>
                  <span style={{ fontSize: 13, lineHeight: 1.5 }}>{n.body}</span>
                  <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                    Attached to {n.subjectKind} {n.subject}
                  </span>
                </div>
              </Panel>
            ))}
            <PastEnd shown={Math.min(open_notes.cap, (notes).length)} total={(notes).length}
              what="notes" past={open_notes} param="notes" href={`/workroom`} />
          </div>
        </section>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <Panel>
            <div style={{ display: "grid", gap: 10 }}>
              <Label>Written down, and who started it</Label>
              <StackBar height={14} showLegend parts={[
                { label: "you started", value: byMe, hue: "var(--color-verified)" },
                { label: "they started", value: Math.max(0, written - byMe), hue: "var(--color-delivered)" },
                { label: "nothing written", value: Math.max(0, mine.length - written), hue: "var(--color-sunk)" },
              ]} />
              {/* ⛔ §Q1 · "Transcribed on consent from both parties" IS RETRACTED.
                  Nobody is asked. The bar answers the question that replaces it —
                  whose instruction wrote this down — and the sentence says what
                  the other side gets instead of a request. */}
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                One person starts it and the other is told, in the room, for as long as it runs. Nobody
                is asked, and anybody can leave.
              </span>
            </div>
          </Panel>
          {/* ⛔ §M8 · EXTERNAL CALENDARS, READ AND WRITTEN. This was three chips
              reading Google, Microsoft and Apple over the objective's own
              sentence — "Busy time is imported; an accepted call is written
              back" — with, as the manifest admitted, no integration behind it.
              `lib/ical.ts` holds why it is a file and not three OAuth buttons. */}
          <Panel>
            <Calendars now={NOW} slots={upcoming.map((c) => ({
              id: c.id, start: c.start, end: c.end, state: c.state,
              who: MEMBER_BY_HANDLE[c.requester === you ? c.recipient : c.requester]?.name ?? "them",
            }))} />
          </Panel>
          <Panel hue={SURFACE_HUE.premium}>
            <div style={{ display: "grid", gap: 10 }}>
              <Label tone={SURFACE_HUE.premium.deep}>Where the paywall sits</Label>
              <span style={{ fontSize: 13, lineHeight: 1.5 }}>
                Diary, scheduling and calls are free. Transcripts, summaries and preparation are paid.
              </span>
              <Btn size="sm" href="/premium">See the plans</Btn>
            </div>
          </Panel>
        </div>
      </div>
      <style>{`@media (max-width: 1040px) { .wr-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </Shell>
  );
}

/* ⛔ 9V · `TwoClocks` moved to its own file and became the tab's signature.
   The version that lived here drew whatever it was handed — which is why a
   DEADLINE, having no counterparty, rendered "11:00 Paris  11:00 Paris". */

/* ⛔ §J3 · `v` TAKES A NODE, SO THE ONE ROW NAMING A JOB CAN OPEN IT. The
   Scribe's worked example parsed a sentence into "About · PR-0143" and that
   was the last unlinked job code in the product — on a card whose whole point
   is that the thing it parsed is REAL. */
function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13 }}>
      <span style={{ color: "var(--color-ink-3)" }}>{k}</span>
      <span style={{ fontWeight: 600 }}>{v}</span>
    </div>
  );
}

function Fig({ v, l, hue }: { v: number; l: string; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 3 }}>
      <SpringNum value={v} size={32} weight={800} display tone={hue} />
      <span style={{ fontSize: 11.5, color: "var(--room-ink-2)", maxWidth: "14ch", lineHeight: 1.3 }}>{l}</span>
    </div>
  );
}
