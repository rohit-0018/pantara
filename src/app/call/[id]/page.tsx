import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Label, H, Panel, Btn, Refusal, MemberName, StateMark } from "@/components/prim";
import { TwoClocks } from "@/components/TwoClocks";
import { ClerkDoor } from "@/components/ClerkDoor";
import { CallRoom } from "@/components/CallRoom";
import { JoinCall } from "@/components/JoinCall";
import { CALLS, CLERK_PRICE } from "@/lib/content";
import { BRICK_BY_CODE, MEMBER_BY_HANDLE, VENTURES, SOCIETIES } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { isOperator } from "@/lib/house";
import { SURFACE_HUE } from "@/lib/palette";
import { dateLong, TZ, totalGbp, until } from "@/lib/fmt";
import { NOW } from "@/lib/taxonomy";
import { Countdown } from "@/components/Countdown";
import { roomMeta } from "@/lib/surfaces";

/* ⛔ ROUND 20 · W1 · this room had no name — `lib/surfaces.ts` `roomMeta`. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = CALLS.find((x) => x.id === id);
  /* ⛔ THE SUBJECT IS AN ID AND A TAB IS FOR A PERSON. `A call about pellucid`
     is a society's key, not its name — resolve it by kind or say nothing. */
  const about = !c ? null
    : c.subjectKind === "brick" ? BRICK_BY_CODE[c.subject]?.title
    : c.subjectKind === "society" ? SOCIETIES.find((x) => x.id === c.subject)?.name
    : c.subjectKind === "venture" ? VENTURES.find((x) => x.id === c.subject)?.name
    : null;
  return roomMeta(about ? `A call about ${about}` : c ? "A call" : null, "workroom");
}


export const dynamic = "force-dynamic";

/* ─── ROUND ELEVEN · N2 · A CALL HAS A PAGE ───────────────────────────────────

   ⛔ WHAT `FOUND-NOT-FIXED.md` 2 RECORDS: **a call is the only first-class
   object in Pantara with no page.** There was no `/call/[id]`. A call could
   not be linked to, returned to, or be the destination of the Inbox's own
   call-request row — *"which means the Inbox has a card whose natural target
   does not exist, and `Book a call` writes a row nobody can open."*

   ⚑ AND IT IS LOAD-BEARING FOR TWO LATER BRIEFS: it is the missing half of
   the Inbox's request, and `BRIEF-10`'s Swipe chain ends in a call.

   ⛔ A CALL IS PRIVATE, AND THAT IS THE FIRST THING THIS PAGE DOES. Every
   other object in this product is public unless a room closes it; a call is
   two people and a subject. A viewer who is neither party gets a refusal that
   says so and names nothing about it — not the subject, not the other party,
   not the time. **A refusal that leaks what it is refusing is not one.**    */
export default async function CallPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const call = CALLS.find((c) => c.id === id);
  if (!call) notFound();

  const hue = SURFACE_HUE.workroom;
  /* ⛔ ROUND 26 · K3 · THE REFUSAL BELOW WAS ALREADY WRITTEN AND WAS TESTING
     THE WRONG PERSON. *"A viewer who is neither party gets a refusal that says
     so" — tested against the protagonist, so every member read HER calls and
     not one could open their own.* **The guard is the same line; it is now
     about the reader.** */
  await hydrate();
  const you = await youAre();
  const mine = call.requester === you || call.recipient === you;

  if (!mine) {
    return (
      <Shell title="A call" sub="not yours" hue={hue}>
        <div style={{ paddingTop: 6 }}>
          <Refusal label="This call is not yours to read">
            A call is two people and a subject. You are neither of them, so this page will not say who they
            are, what it is about or when it happens — a refusal that names what it is refusing is not a
            refusal. If it concerns work you hold, it will appear on that job&rsquo;s own page.
          </Refusal>
        </div>
      </Shell>
    );
  }

  const them = call.requester === you ? call.recipient : call.requester;
  const theirName = MEMBER_BY_HANDLE[them]?.name ?? them;
  const myTz = TZ[MEMBER_BY_HANDLE[you]?.jurisdiction] ?? TZ.GB;
  const theirTz = TZ[MEMBER_BY_HANDLE[them]?.jurisdiction] ?? TZ.US;
  const minutes = Math.max(1, Math.round((call.end - call.start) / 60_000));
  const brick = call.subjectKind === "brick" ? BRICK_BY_CODE[call.subject] : undefined;
  const subjectName = call.subjectKind === "brick" ? (brick?.title ?? call.subject)
    : call.subjectKind === "venture" ? (VENTURES.find((v) => v.id === call.subject)?.name ?? call.subject)
    : (SOCIETIES.find((x) => x.id === call.subject)?.name ?? call.subject);
  const upcoming = call.start >= NOW && ["accepted", "proposed", "requested", "live"].includes(call.state);
  const live = call.state === "live";

  /* what this call is about, as a real destination — the whole reason the
     object exists is that it points at a row */
  const about = call.subjectKind === "brick" ? `/brick/${call.subject}`
    : call.subjectKind === "venture" ? `/venture/${call.subject}`
    : `/society/${call.subject}`;

  return (
    <Shell title={`Call with ${theirName.split(" ")[0]}`} sub={dateLong(call.start)} hue={hue} wide>
      <div style={{ display: "grid", gap: 24, paddingTop: 6 }}>

        <Panel hue={hue}>
          <div style={{ display: "grid", gap: 16 }}>
            <div style={{ display: "flex", gap: 16, justifyContent: "space-between", flexWrap: "wrap", alignItems: "flex-start" }}>
              <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
                {/* ⛔ ROUND 13 · F3 · THE HEADING SAID "About a job" AND THE JOB
                    WAS NAMED IN A BORDERED LINK EIGHTEEN PIXELS UNDER IT. Three
                    words of category above the thing itself. The subject IS the
                    heading, and the link under it is the code — which is the
                    part a heading cannot carry and the part somebody types. */}
                <Label tone={hue.deep}>{call.state === "done" ? "This call happened" : call.state === "live" ? "Happening now" : "A call"}</Label>
                <H level={2}>{subjectName}</H>
                <Link href={about} className="fig" style={{ fontSize: 11.5, fontWeight: 700, color: hue.deep }}>
                  {call.subject} →
                </Link>
                {/* ⛔ THE PRECONDITION IS ON THE PAGE. This product does not let
                    anybody call anybody: five relations permit it, and the one
                    that permitted THIS is a column the record already holds. */}
                <span style={{ fontSize: 13, color: "var(--room-ink-2)" }}>
                  Permitted by {call.relation} · requested by{" "}
                  <MemberName handle={call.requester} size={13} squareSize={18} />
                </span>
              </div>

              {/* ⛔ 9V's TWO CLOCKS, and this is the page they were built for:
                  a call is the one object here that happens at one instant in
                  two places. */}
              {/* ⛔ ROUND 13 · §④ · THE CALL'S OWN CLOCK RUNS. The two dials do
                  NOT — `TwoClocks` refuses a sweep on purpose and its comment
                  says why: "a clock that spins up to its time is a clock that
                  is wrong for the length of the spin". They show the INSTANT
                  the call happens, in two places, and that instant is fixed.
                  What is not fixed is how far away it is, and that was a page
                  with no answer to the one question anybody has about a call
                  that has not happened yet. `components/Countdown.tsx`. */}
              <div style={{ display: "grid", gap: 10, justifyItems: "end" }}>
                <TwoClocks at={call.start} a={myTz} b={theirTz} />
                {/* ⛔ AND ONLY WHEN IT HAS NOT HAPPENED YET. A running
                    seconds counter on a call that finished last week reads
                    "4d 02:11:09 over", which is noise with a decimal point:
                    nobody has that question. The one question about a call that
                    has not happened is how long until it does, and the page had
                    no answer to it at all. A record says when; a fixture
                    counts down. */}
                <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>
                  {minutes} minutes
                  {call.start > NOW && <>{" · "}<Countdown at={call.start} overdue={false} fallback={until(call.start).label} /></>}
                </span>
              </div>
            </div>

            {/* ⛔ ROUND 13 · THE STATE PILL IS GONE AND IT WAS ALSO WRONG.
                It mapped a CALL's state onto a BRICK's vocabulary — a call that
                happened rendered as "Settled · Both ticked, and paid", which is
                a sentence about money on a page about a conversation. And the
                eyebrow four lines above it already reads "This call happened".
                A third statement of the same fact, in the wrong nouns. */}
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <Btn href="/workroom" tone="ghost">Every call</Btn>
            </div>
          </div>
        </Panel>

        {(live || upcoming) && (
          upcoming && !live ? (
            <JoinCall
              participants={[{ handle: you, name: MEMBER_BY_HANDLE[you]?.name ?? you }, { handle: them, name: theirName }]}
              subject={call.subject} subjectKind={call.subjectKind}
              brickTitle={brick?.title} brickCode={brick?.code}
              brickPrice={brick ? totalGbp(brick.consideration) : undefined} />
          ) : (
          <CallRoom
            participants={[{ handle: you, name: MEMBER_BY_HANDLE[you]?.name ?? you }, { handle: them, name: theirName }]}
            subject={call.subject} subjectKind={call.subjectKind}
            brickTitle={brick?.title} brickCode={brick?.code}
            brickPrice={brick ? totalGbp(brick.consideration) : undefined} />
          )
        )}

        {upcoming && !live && (
          <ClerkDoor
            callId={call.id} minutes={minutes}
            perCall={CLERK_PRICE.perCall} perMinute={CLERK_PRICE.perMinute}
            them={theirName.split(" ")[0]}
            startedBy={call.clerk.by}
            initial={call.clerk.on}
            paid={isOperator(you)} />
        )}

        {/* ⛔ WHAT WAS SETTLED, IF ANYTHING. The Workroom's headline is
            "nothing gets retyped" and this is where that is either true or
            visibly not: a call with no notes says so rather than leaving a
            blank where a record should be. */}
        <section style={{ display: "grid", gap: 12 }}>
          <H level={3}>What this call wrote</H>
          {call.notes.length === 0 ? (
            <Panel>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                {/* ⛔ ROUND 13 · VOICE.md §⑤② · "which is the honest state, not a
                    gap" is the definitional negation, and an empty state is
                    supposed to say what fills it and who fills it — not defend
                    itself. It says what to do instead. */}
                {call.state === "done"
                  ? "Nothing. The Clerk was not on this call. Turn it on before the next one and it writes as you go."
                  : "Nothing yet. What you settle here is written to the job above."}
              </span>
            </Panel>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {call.notes.map((n) => (
                <Panel key={n.id}>
                  <div style={{ display: "grid", gap: 6 }}>
                    <span style={{ fontSize: 13, lineHeight: 1.5 }}>{n.body}</span>
                    <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)", display: "inline-flex", gap: 7, alignItems: "center" }}>
                      {n.kind} · <MemberName handle={n.author} size={11.5} squareSize={16} noLink /> · {dateLong(n.at)}
                    </span>
                  </div>
                </Panel>
              ))}
            </div>
          )}
        </section>
      </div>
    </Shell>
  );
}
