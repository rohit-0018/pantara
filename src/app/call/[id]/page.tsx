import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Label, H, Panel, Btn, Refusal, MemberName, StateMark } from "@/components/prim";
import { TwoClocks } from "@/components/TwoClocks";
import { ClerkDoor } from "@/components/ClerkDoor";
import { CallRoom } from "@/components/CallRoom";
import { JoinCall } from "@/components/JoinCall";
import { CALLS, CLERK_PRICE } from "@/lib/content";
import { BRICK_BY_CODE, MEMBER_BY_HANDLE, ME, VENTURES, SOCIETIES } from "@/lib/seed";
import { isOperator } from "@/lib/house";
import { SURFACE_HUE } from "@/lib/palette";
import { dateLong, TZ, totalGbp } from "@/lib/fmt";
import { NOW } from "@/lib/taxonomy";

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
  const mine = call.requester === ME || call.recipient === ME;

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

  const them = call.requester === ME ? call.recipient : call.requester;
  const theirName = MEMBER_BY_HANDLE[them]?.name ?? them;
  const myTz = TZ[MEMBER_BY_HANDLE[ME]?.jurisdiction] ?? TZ.GB;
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
                <Label tone={hue.deep}>{call.state === "done" ? "This call happened" : call.state === "live" ? "Happening now" : "A call"}</Label>
                <H level={2}>About {call.subjectKind === "brick" ? "a job" : call.subjectKind === "venture" ? "a venture" : "a room"}</H>
                <Link href={about} className="hoverable" style={{ display: "inline-flex", alignItems: "center", gap: 9, padding: "8px 12px", borderRadius: "var(--r-xs)", background: "var(--color-surface)" }}>
                  <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{call.subject}</span>
                  {/* ⛔ a venture and a society have names too — it printed the
                      id twice, "pellucid pellucid", because only a brick was
                      looked up. */}
                  <span style={{ fontSize: 13, fontWeight: 650 }}>{subjectName}</span>
                  <span aria-hidden style={{ color: "var(--color-ink-3)" }}>→</span>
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
              <div style={{ display: "grid", gap: 10, justifyItems: "end" }}>
                <TwoClocks at={call.start} a={myTz} b={theirTz} />
                <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>{minutes} minutes</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <StateMark state={call.state === "done" ? "settled" : call.state === "declined" || call.state === "cancelled" ? "returned" : "held"} showMeaning />
              <Btn href="/workroom" tone="ghost">Every call</Btn>
            </div>
          </div>
        </Panel>

        {(live || upcoming) && (
          upcoming && !live ? (
            <JoinCall
              participants={[{ handle: ME, name: MEMBER_BY_HANDLE[ME]?.name ?? ME }, { handle: them, name: theirName }]}
              subject={call.subject} subjectKind={call.subjectKind}
              brickTitle={brick?.title} brickCode={brick?.code}
              brickPrice={brick ? totalGbp(brick.consideration) : undefined} />
          ) : (
          <CallRoom
            participants={[{ handle: ME, name: MEMBER_BY_HANDLE[ME]?.name ?? ME }, { handle: them, name: theirName }]}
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
            theyAgreed={!!call.clerk.agreed[them]}
            initial={call.clerk.on}
            paid={isOperator()} />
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
                {call.state === "done"
                  ? "Nothing. The Clerk was not on this call, so nothing was written to the record from it — which is the honest state, not a gap."
                  : "Nothing yet. What is settled here is written to the job above, and it appears in this list."}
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
