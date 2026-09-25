import { pageMeta } from "@/lib/surfaces";
import { roomsFor } from "@/lib/db/rooms";
import { handleOf, viewer } from "@/lib/db/session";
import { PLAIN } from "@/lib/surfaces";
import { CALLS } from "@/lib/content";
import { Shell } from "@/components/Shell";
import { SpringNum } from "@/components/draw";
import { Icon } from "@/components/icons";
import { Label, Panel, Btn } from "@/components/prim";
import { Outside } from "@/components/Outside";
import { services, outsideMessages, dailyBrief, contactsOnPantara } from "@/lib/outside";
import { InboxView, type ThreadLite, type RequestLite } from "@/components/InboxView";
import { openPairs } from "@/lib/pair";
import { THREADS, REQUESTS } from "@/lib/content";
import { MEMBER_BY_HANDLE, MEMBERS, MEMBERSHIPS, BLOCK_BY_ID } from "@/lib/seed";
import { hydrate } from "@/lib/db/members";
import { mutuals } from "@/lib/network";
import { SURFACE_HUE } from "@/lib/palette";
import { ago } from "@/lib/fmt";

export const metadata = pageMeta("inbox");

export const dynamic = "force-dynamic";

const CONTACT_LABEL: Record<string, string> = {
  anyone: "Anybody on Pantara can write to you.",
  mutuals: "Only people you and they have both worked with.",
  society: "Only people inside a room you are both in.",
  nobody: "Nobody. Nothing reaches this inbox unsolicited.",
};
const INTRO_LABEL: Record<string, string> = {
  anyone: "Anybody may offer to introduce you, at your stated price.",
  mutuals: "Only somebody you have worked with may introduce you.",
  nobody: "Nobody may introduce you.",
};

type SP = Record<string, string | string[] | undefined>;

export default async function Inbox({ searchParams }: { searchParams: Promise<SP> }) {
  /* ⛔ ROUND 26 · K3 · WHOSE CONSENT THESE FIGURES DESCRIBE. *Every one of them
     — who may contact you, who may introduce you, which rooms you are in — was
     read off the protagonist's consent rows, so the panel told each member how
     reachable somebody else is.* */
  await hydrate();
  const who = await viewer();
  const you = handleOf(who);
  const me = MEMBER_BY_HANDLE[you];
  /* how many people the consent rows actually let through, counted rather than
     described — the panel used to say the layer did not read them */
  const active = MEMBERS.filter((x) => !x.removed && x.handle !== you);
  const myRoomIds = MEMBERSHIPS.filter((x) => x.handle === you).map((x) => x.society);
  const reachable =
    me?.consent.contactable === "anyone" ? active.length
    : me?.consent.contactable === "mutuals" ? active.filter((x) => mutuals(you, x.handle).length > 0).length
    : me?.consent.contactable === "society" ? new Set(MEMBERSHIPS.filter((x) => myRoomIds.includes(x.society) && x.handle !== you).map((x) => x.handle)).size
    : 0;
  const introducers =
    me?.consent.mayIntroduce === "anyone" ? active.length
    : me?.consent.mayIntroduce === "mutuals" ? active.filter((x) => mutuals(you, x.handle).length > 0).length
    : 0;
  const sp = await searchParams;
  /* ⛔ ROUND 19 · S2 · the cast was the whole bug. `open` carried a thread id
     from the Studio and this line TYPED it as one of three tab names, so the
     value arrived intact and the component had no branch for it. */
  const openOn = (Array.isArray(sp.open) ? sp.open[0] : sp.open) as string | undefined;
  const hue = SURFACE_HUE.inbox;

  /* ─── ROUND 23 · G4 · THE ROOMS THIS MEMBER IS ACTUALLY IN ────────────────
     ⛔ **`content.ts:667` IS `const parties = [ME, otherHandle]`** — the 27
     rooms are ONE member's, generated once at module load. *So two signed-in
     members were looking at the same room, and "B sees what A sent" passed
     because they shared a surface rather than because anything was addressed to
     anybody.* **`room_members` decides now, and a member with no row sees
     nothing of it.**
     ⚑ **It falls back to the record rather than failing** — the ruling `D3`
     took for the Wire and `E1` took for the door. */
  let rooms = THREADS;
  try {
    const mine = await roomsFor(you);
    if (mine.length) rooms = mine;
  } catch { /* the record stands */ }

  /* ─── ROUND 26 · K3 · ⛔ THE READ LEAK, AND IT IS THE ONE THE BRIEF NAMED ──
     > # ⛔ **THIS LINE WAS `t.members.includes(you) || t.kind === "society"`, AND THE SECOND HALF IS NOT A FILTER — IT IS A HOLE.**
     > *`G4` guarded the WRITE path with a `where exists` against `room_members`
     > and left the READ path a predicate over a list. **Any member could read
     > every society room's whole history by opening their Inbox**, and the
     > privacy test never saw it because it only ever drove a two-person direct
     > room.*
     ⛔ **A ROOM IS A MEMBERSHIP, NOT A KIND.** *A society room is visible when
     you are in the society, which is exactly what its own door already says:
     "Scoped to a society you belong to. Nobody outside it can see these."*
     ⚑ **`myRoomIds` IS THE READER'S, computed sixty lines up from the same
     `MEMBERSHIPS` rows the Societies tab counts** — so the two surfaces cannot
     disagree about which rooms you are through. */
  const threads: ThreadLite[] = rooms
    .filter((t) => t.members.includes(you)
      || (t.kind === "society" && !!t.society && myRoomIds.includes(t.society)))
    .map((t) => {
      const last = t.messages[t.messages.length - 1];
      return {
        id: t.id, kind: t.kind, title: t.title, members: t.members,
        unread: !!last && (t.readUpTo[you] ?? 0) < last.at,
        lastAt: last?.at ?? 0, agoLabel: last ? ago(last.at) : "", preview: last?.body.slice(0, 90) ?? "",
        society: t.society, venture: t.venture, block: t.block, blockName: t.block ? BLOCK_BY_ID[t.block]?.name : undefined,
        messages: t.messages.map((m) => ({ id: m.id, author: m.author, body: m.body, at: m.at, brick: m.brick, analyst: m.analyst, tombstone: m.tombstone })),
      };
    })
    .sort((a, z) => z.lastAt - a.lastAt);

  /* ⛔ ROUND 26 · K3 · AND THE SAME FAULT ONE LIST DOWN. *Every row in
     `REQUESTS` carries `to: ME` — `content.ts:777` writes it — and this read
     every open one. So "waiting on you" was a count of things waiting on
     somebody else, and the headline dated the oldest of them.* */
  const requests: RequestLite[] = REQUESTS.filter((r) => r.state === "open" && r.to === you)
    .map((r) => ({ id: r.id, kind: r.kind, from: r.from, subject: r.subject, body: r.body, brick: r.brick, society: r.society }));

  const unread = threads.filter((t) => t.unread).length;
  const derived = threads.filter((t) => t.kind === "venture").length;
  /* the one figure the topbar does not carry: how long the oldest unanswered
     thing has been waiting — the question the headline asks */
  const openReqs = REQUESTS.filter((r) => r.state === "open" && r.to === you);
  /* ⛔ ROUND 26 · K3 · read once, because three props asked for it. */
  const mail = outsideMessages(you);
  const brief = dailyBrief(you);
  const oldest = openReqs.length ? ago(Math.min(...openReqs.map((r) => r.at))) : null;

  return (
    <Shell title="The Inbox" sub={`${unread} unread`} hue={hue} wide>
      {/* ⛔ ROUND 22 · E5 · WHOSE LIFE THIS IS. The record is generated
          around one protagonist — `D4` named that boundary and it has not
          moved — so a member who is not them reads somebody else's figures
          here. Saying so is the only honest thing this round can do, and the
          sentence names what puts their own rows on it. */}
      {/* ⛔ ROUND 40 · N2 · THE BANNER IS GONE BECAUSE ITS CAUSE IS.
          > **HIS RULING, 2026-09-25: "Remove the borrowed content instead"** —
          > *he was offered a better disclaimer and took the cause.*
          ⛔ **IT PRINTED A FICTIONAL PERSON'S NAME TO HIS FACE** — *"Part of
          this home is Ines Okonkwo-Barreto's record, not yours"* — *and round 22
          chose a real-sounding name deliberately, in order to be honest; that
          reasoning was put to him and he ruled against it.*
          ⛑ **N1 REMOVED WHAT IT DESCRIBED, SO KEEPING IT WOULD BE THE PRODUCT
          APOLOGISING FOR SOMETHING NO LONGER TRUE** — which is `BRIEF-40`'s own
          trap: the same fault in reverse. */}
      <div style={{ display: "grid", gap: 26, paddingTop: 6 }}>
        {/* D3 · the conversation is the subject, so it is what you land on. This
            surface does NOT get the full-height doorway the others do: a place
            you come to answer something should open on the thing to answer, not
            on a statement about itself. One compact line carries the purpose and
            the counts, and the rooms start immediately under it. */}
        <div style={{
          display: "flex", alignItems: "flex-end", justifyContent: "space-between",
          gap: 20, flexWrap: "wrap", padding: "2px 2px 4px",
        }}>
          <div style={{ display: "grid", gap: 6 }}>
            {/* ⛔ ROUND THREE N8 · THE IDENTITY WAS STATED TWICE ON ONE FOLD.
                The topbar says "You are in The Inbox · 20 unread" and 55px
                below it this eyebrow said "THE INBOX" again. The mark stays —
                it is the surface's colour and a reader learns the twelve hues
                from marks like it — and the word goes, because the word is
                already on the screen. What takes its place is the one figure
                the topbar does NOT carry: how long the oldest unanswered thing
                has been waiting, which is the question the headline asks. */}
            <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
              <span style={{ width: 24, height: 24, borderRadius: "var(--r-xs)", background: hue.solid, color: "#fff", display: "grid", placeItems: "center" }}>
                <Icon name="inbox" size={14} />
              </span>
              {oldest && (
                <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                  Oldest has waited <span className="fig" style={{ color: "var(--color-ink-2)" }}>{oldest}</span>
                </span>
              )}
            </span>
            <h1 className="display" style={{ fontSize: "clamp(24px, 3.2vw, 44px)" }}>What needs an answer</h1>
            {/* ⛔ ROUND ELEVEN · FB3 · six of eighteen tabs put no sentence
                about their own purpose on the first screen. The first thing
                this one said was a MESSAGE BODY. ⚑ `surfaces.ts`'s `plain`,
                the same line the browser tab and the switcher carry. */}
            <p style={{ fontSize: 13, color: "var(--color-ink-2)", margin: 0, maxWidth: "52ch", lineHeight: 1.5 }}>{PLAIN("inbox")}</p>
            {/* ⛔ ROUND 16 · §J1 · THE INBOX'S PRIMARY WAS A ROW'S ACT. `Cut a
                job from this` sat in the brand fill inside one open thread, and
                five `Accept` buttons sat in it on five request cards — so the
                surface whose heading is "What needs an answer" had eight loud
                controls and no answer to which one to press. Refero rule ②:
                on a list the row's act is quiet and the SCREEN keeps one of its
                own. Rule ①: it sits with the fact that motivates it, which on
                this door is how long the oldest thing has waited. */}
            {openReqs.length > 0 && (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", paddingTop: 4 }}>
                <Btn href="#requests" tone="brand" size="lg">
                  Answer it{oldest ? ` — waited ${oldest}` : ""}
                </Btn>
              </div>
            )}
          </div>
          <div style={{ display: "flex", gap: "clamp(17.5px, 3vw, 32px)", flexWrap: "wrap" }}>
            {[
              { v: requests.length, l: "waiting on you" },
              { v: unread, l: "unread" },
              { v: derived, l: "conversations that built themselves" },
            ].map((x) => (
              <span key={x.l} style={{ display: "grid", gap: 1 }}>
                <SpringNum value={x.v} size={24} weight={800} />
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{x.l}</span>
              </span>
            ))}
          </div>
        </div>

        {/* ⛔ ROUND 26 · K3 · THE THIRD TAB IS A CONNECTED ACCOUNT, AND NOBODY
            WHO JOINED AT THE DOOR HAS ONE. *`InboxView` already renders the
            chip only when `outside` is passed — `{outside && …}` — so the
            honest answer needs no new branch on the surface: it is `undefined`,
            and the tab is not there.* */}
        <InboxView
          outside={brief ? <Outside services={services(you)} messages={mail} brief={brief} contacts={contactsOnPantara(you)} /> : undefined}
          outsideUnread={mail.filter((m) => m.unread).length}
          loops={Object.fromEntries(openPairs(you).map((x) => [x.handle, x.n]))}
          calls={CALLS.filter((c) => c.requester === you || c.recipient === you)
            .map((c) => ({ id: c.id, requester: c.requester, recipient: c.recipient, start: c.start }))}
          threads={threads} requests={requests} me={you} open={openOn} />

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              {/* ⛔ §T5 · this was the last "Not built" admission in the product:
                  "Your contact rules sit on your record. The messaging layer does
                  not read them yet." They sit on the record, so it reads them. */}
              <Label>Who may reach you</Label>
              <div style={{ display: "grid", gap: 9 }}>
                {[
                  { k: "Direct messages", v: CONTACT_LABEL[me.consent.contactable], n: reachable },
                  { k: "Introductions", v: INTRO_LABEL[me.consent.mayIntroduce], n: introducers },
                ].map((r) => (
                  <div key={r.k} style={{ display: "grid", gap: 3 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "baseline" }}>
                      <span style={{ fontSize: 13, fontWeight: 650 }}>{r.k}</span>
                      <span className="fig" style={{ fontSize: 13, fontWeight: 750 }}>{r.n}</span>
                    </div>
                    <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>{r.v}</span>
                  </div>
                ))}
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45, paddingTop: 6, borderTop: "1px solid var(--color-line-2)" }}>
                  Read from the consent rows on your record, which is also where you change them. A message
                  from outside these rules never reaches this inbox.
                </span>
                <Btn href={`/life/${you}`} size="sm">Change who may reach you</Btn>
              </div>
            </div>
          </Panel>
          <Panel>
            <div style={{ display: "grid", gap: 9 }}>
              <Label>The contract room</Label>
              <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                On acceptance a room opens with the job, the thread, the document and the Clerk.
              </span>
              <Btn size="sm" href="/clerk">Open the Clerk</Btn>
            </div>
          </Panel>
        </div>
      </div>
    </Shell>
  );
}

