import Link from "next/link";
import { wasSeeded } from "@/lib/joined";
import { ActBtn } from "@/components/ActBtn";
import { declareARegistration } from "@/server/acts/declareARegistration";
import { declared, confirmed, NOT_CONFIRMED, YOUR_OWN } from "@/lib/registrations";
import { notFound } from "next/navigation";
import { PLAIN } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Room, Shelf } from "@/components/Room";
import { Follow, KeyLine } from "@/components/Follow";
import { SetPicture, Avatar } from "@/components/Picture";
import { followersOf, isFollowing, keyInfoFor } from "@/lib/social";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, Money, Fig, DomainMark, StateMark } from "@/components/prim";
import { Dial, SpringNum, Columns, StackBar, Area, Reveal, Stagger, StaggerItem } from "@/components/draw";
import { Wall } from "@/components/Wall";
import { Halves } from "@/components/Halves";
import { Prior } from "@/components/Prior";
import { CompanyTree } from "@/components/CompanyTree";
import { companyOf, seatsOf, fieldsOf, openWorkOf, treeOf } from "@/lib/company";
import { Attachments } from "@/components/Attachments";
import { attachmentsOn, mayOpen } from "@/lib/attach";
import { lifeProfile } from "@/lib/life";
import { Credential } from "@/components/Credential";
import { BRICKS, MEMBER_BY_HANDLE, APPROVALS, MEMBERSHIPS, SOCIETIES } from "@/lib/seed";
import { countersigned, standingOf, standingSeries, settledTo, domainsWorked, earnedFace } from "@/lib/standing";
import { Ledger } from "@/components/Ledger";
import { Countersigned } from "@/components/Countersigned";
import { SharedJob } from "@/components/SharedJob";
import { mutuals, route, neighbours, other } from "@/lib/network";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { SURFACE_HUE, DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { ringFor } from "@/lib/rings";
import { date, ago, totalGbp, compact , money } from "@/lib/fmt";
import { namedIn, type NamedIn } from "@/lib/db/mentions";
import { hydrateProjects } from "@/lib/db/projects";
import { hydrateStanding } from "@/lib/db/standing";
import { hydrate } from "@/lib/db/members";
import { JOINED } from "@/lib/joined";
import { youAre, viewer } from "@/lib/db/session";
import { Arrived } from "@/components/Arrived";
import { TrustScore } from "@/components/Trust";
import { trustOf } from "@/lib/trust";
import { ProfileEdit } from "@/components/ProfileEdit";
import type { DomainId } from "@/lib/types";
import { myBlocks, blockRecordOf } from "@/lib/blocks";
import { defaultAcceptance, designatedCount } from "@/lib/accept";
import { roomMeta } from "@/lib/surfaces";
import { past } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

/* ⛔ ROUND 20 · W1 · THIS ROOM HAD NO NAME. Driven before: every dynamic route
   in the tree served `<title>Pantara</title>`, so four open projects were four
   identical browser tabs and the member with the most work in the record is in
   seventeen. `lib/surfaces.ts`'s `roomMeta` puts what it IS first and where it
   lives second — a tab strip of seventeen "Pantara · …" truncates to seventeen
   copies of one word. */
export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const h = decodeURIComponent(handle);
  /* ⛔ ROUND 26 · K4 · the tab title said "My Record" on the protagonist's
     record, in every member's browser. */
  return roomMeta(MEMBER_BY_HANDLE[h]?.name, "record", h === (await youAre()) ? "My Record" : "A record");
}


export const dynamic = "force-dynamic";

/* ⛔ ROUND 38 · N2 · THREE WALLS ON A MEMBER'S OWN RECORD — the projects at
   six, the voices at six and the accepted deliveries at eight. *A record that
   grows is a record whose older half becomes unreachable.* */
export default async function Record(
  { params, searchParams }: { params: Promise<{ handle: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> },
) {
  const sp = await searchParams;
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  /* ⛔ ROUND 28 · L3 · THE STANDING EVENTS A MEMBER CAUSED. *Step ⑤: without
     it an act writes a row and every figure on this page is unchanged.* */
  await hydrateStanding();
  /* ⛔ ROUND 36 · N3 · AND A MEMBER'S OWN PROJECTS COUNT. *`blocksOwnedBy`
     filters `BLOCKS` by owner and `blockAllowance` counts that — and the only
     `BLOCKS.push` in the product was `seed.ts`, so a member's own project could
     never count toward the limit they meet on this page, in either direction.* */
  await hydrateProjects();
  const you = await youAre();

  const { handle } = await params;
  /* ─── ROUND 22 · E2 · THE RESOLVER, BEFORE ANY MEMBER IS READ ─────────────
     ⛔ **`MEMBER_BY_HANDLE` IS BUILT AT MODULE LOAD FROM THE GENERATED RECORD**
     and is read at 205 call sites across 70 files — every one of them
     synchronous. `hydrate()` tops that same map up from the members table, so
     a member who joined at the door resolves here and in all 205 without one
     of those files being edited. *`lib/db/members.ts` carries why.* */
  await hydrate();
  const m = MEMBER_BY_HANDLE[handle];
  if (!m) notFound();
  /* ⛔ A MEMBER WHO WALKED IN GETS THE PAGE THAT SAYS SO. The wall, the standing
     band and the repeat discount are a formula run over nothing until somebody
     ticks something — `ROUND-3 §6`, on `/record/greta`, and it was right. */
  if (JOINED.has(handle)) {
    const who = await viewer();
    /* ⛔ ROUND 25 · J3 · AND WHAT NAMES THEM, WHICH THIS BRANCH DID NOT CARRY.
       *Driven: a member joined at the door, somebody named them in a post, the
       Wire told them — and their own record said nothing.* **`D6` built "Named
       in" on the generated branch only**, which was invisible while every
       member was seeded and is the first thing a real member would look for.
       ⚑ *It is the same read: `namedIn(handle)`, public posts only, and the
       visibility rule is `lib/db/mentions.ts`'s and is not restated here.* */
    let theirs: NamedIn[] = [];
    try { theirs = await namedIn(handle); } catch { theirs = []; }
    return <Arrived m={m} isYou={who?.handle === handle} named={theirs} />;
  }
  const isMe = handle === you;
  const followers = followersOf(handle);
  const s = standingOf(handle);
  const settled = settledTo(handle);
  const face = earnedFace(s.delivered);
  const shared = isMe ? [] : mutuals(you, handle);
  const rec = blockRecordOf(handle);
  const path = isMe ? null : route(you, handle);
  const rooms = MEMBERSHIPS.filter((x) => x.handle === handle).map((x) => SOCIETIES.find((y) => y.id === x.society)!).filter(Boolean);
  const myRooms = MEMBERSHIPS.filter((x) => x.handle === you).map((x) => x.society);
  const hiddenRooms = rooms.filter((r) => r.hideMembers && !myRooms.includes(r.id)).length;
  const domains = domainsWorked(handle) as DomainId[];
  const verified = BRICKS.filter((b) => b.holder === handle && (b.state === "verified" || b.state === "settled"));
  const life = lifeProfile(handle);
  /* §AJ1 · a company is a different account and gets a different page */
  const co = companyOf(handle);
  const seats = co ? seatsOf(handle) : [];
  const coFields = co ? fieldsOf(handle) : [];
  const openWork = co ? openWorkOf(handle) : [];
  const tree = co ? treeOf(handle) : null;
  /* §AK1–3 · what this member has attached to their WORK half, with the one
     function in `lib/attach.ts` deciding each row for this reader */
  const attach = attachmentsOn("member", handle, "work").map((a) => ({ a, ...mayOpen(a, you) }));
  /* What they have ACCEPTED from other people. Under the new model this is the
     other half of somebody's record: not only what they delivered, but what they
     signed off — and a signature carries weight because it closes a job. */
  const accepted = APPROVALS.filter((v) => v.by === "issuer" && v.handle === handle);

  /* ⛔ ROUND THREE §4 · THE COUNTERPARTIES' OWN WORDS WERE COMPUTED, DISCARDED,
     AND RENDERED NOWHERE. `Approval.note` is what the person who ticked actually
     wrote, and `grep -rn "counterparty === handle" src/` returned exactly ONE
     line in the whole codebase — `standing.ts:105`, which maps to `.handle`,
     drops `.note`, drops `.at`, drops `.brick`, and takes `.size`. So 58 people
     wrote 143 sentences about Kasper's work and the record rendered the number
     58.

     And the page already showed the notes THIS member wrote about OTHER people
     — the subject's own words about strangers, and none of the strangers' words
     about the subject — on the one tab whose entire claim is that only your
     counterparties can write it.

     Grouped by who wrote them, because the same client accepting nine jobs is a
     different fact from nine clients accepting one each, and that distinction is
     the thing standing is built on (the 1/k weighting three panels down says so
     out loud). One filter, and it is the strongest thing this record can show. */
  const saidByOthers = APPROVALS.filter((v) => v.by === "issuer" && v.counterparty === handle);
  const voices = [...new Map(
    saidByOthers.map((v) => [v.handle, saidByOthers.filter((x) => x.handle === v.handle)]),
  ).values()]
    .sort((a, z) => z.length - a.length || z[0].at - a[0].at)
    .map((rows) => ({
      who: rows[0].handle,
      n: rows.length,
      /* their newest sentence — the one that still stands */
      latest: [...rows].sort((a, z) => z.at - a.at)[0],
      first: [...rows].sort((a, z) => a.at - z.at)[0],
    }));
  /* ─── ROUND 21 · D6 · WHAT NAMES THIS MEMBER ──────────────────────────────
     ⛔ **THE REFERENCE READ FROM THE OTHER END, WHICH IS WHAT MAKES IT ONE.**
     A post naming this person stores their id; this is the same row entered
     backwards, and it is §⑦'s second demonstration: *open the named person's
     record and find the mention.*
     ⚑ **AND IT FALLS BACK TO NOTHING RATHER THAN FAILING** — the same ruling
     `D3` took for the Wire. A record that 500s because a migration has not run
     would make the database a liability before it is an asset. */
  let named: NamedIn[] = [];
  try { named = await namedIn(handle); } catch { named = []; }

  /* ⛔ ROUND 38 · N2 · EACH LIST GETS ITS OWN RUNG — three different questions
     about one member, and opening one is not asking to open the others. */
  const openBlocks = past(sp.blocks, 6, rec.blocks.length);
  const openVoices = past(sp.voices, 6, voices.length);
  const openAccepted = past(sp.accepted, 8, accepted.length);

  const hue = SURFACE_HUE.record;
  /* T17 · the mark, read from the one place it is computed */
  const ring = ringFor(handle);

  const series = (() => {
    const pts: number[] = []; let a = 2, b = 2;
    for (const e of [...s.events].sort((x, y) => x.at - y.at)) {
      if (e.kind === "completion") a += e.weight; else b += e.weight;
      pts.push(Math.round((a / (a + b)) * 100));
    }
    return pts;
  })();

  const visible = isMe || m.consent.recordVisibility === "open"
    || (m.consent.recordVisibility === "mutuals" && shared.length > 0)
    || (m.consent.recordVisibility === "society" && rooms.some((r) => myRooms.includes(r.id)));

  return (
    <Shell title={isMe ? "My Record" : m.name} sub={`@${handle}`} hue={hue} wide>
      {/* ⛔ ROUND 10 · §AO1 · AIR, AND IT IS HALF THE ANSWER TO HIS COMPLAINT.
          "Too much information on one page" is partly a count of things and
          partly how hard they are pressed together — and on a page nearly five
          thousand pixels long, raising the band gap costs nothing but makes the
          sections read as sections. 30 to 40. */}
      <div style={{ display: "grid", gap: 40, paddingTop: 6 }}>

        {/* ⛔ ROUND 10 · §AI1 + §AO1 · THE SPLIT, AND IT IS THE FIRST THING ON
            THE PAGE. Driven before this round: /record/kasper is 6,713px and
            the words "Pantara Life" appeared on it NOWHERE — the only route to
            the other half was a 13px button reading "Open it". Both halves are
            named here, above everything, and the closed one grows into the page
            it opens. `components/Halves.tsx`.

            ⛔ §AJ1 · AND A COMPANY HAS NO SECOND HALF. Before this round an
            organisation got the person's page in full, Pantara Life card and
            all — a firm with a personal profile offering to be matched on
            common interests. Two halves is the shape of a PERSON. A company
            gets the facts row instead, which is the shape of a company and the
            thing §AJ3 asks refero for. */}
        {co ? (
          /* ⛔ THE STAGE IS NOT A BADGE HERE AND IT CANNOT BE. The facts row
             said "Startup" or "Established" — and two hundred pixels below it
             the hero prints the STANDING band, whose three values are New,
             Established and Proven. The same word, two meanings, on one screen.
             The stage still decides where the tree sits, which is the only job
             it ever had; what a reader sees is the founding line, which is the
             member's own sentence and says which it is anyway. */
          <div className="co-facts">
            {/* "in their words" under a line on somebody's own profile is a
                hedge on a page that is entirely their words. */}
            <span><b>{co.founded}</b><i>founded</i></span>
            <span><b>{seats.length}</b><i>{seats.length === 1 ? "person seated" : "people seated"}</i></span>
            {/* ⛔ the key line below prints "7 fields" for the ORGANISATION's
                own confirmed work. This is the fields of everybody SEATED, which
                is a different and larger number, and two figures called "fields"
                on one screen is the fault this round keeps finding. Named for
                what makes it different. */}
            <span><b>{coFields.length}</b><i>fields between them</i></span>
            {/* ⛔ and the jobs-in-hand cell is GONE, because §AJ2 gave it a
                section of its own with the five jobs in it. A figure in a facts
                row that is also a heading further down is the fault this round
                has removed twenty times. */}
          </div>
        ) : (
          <Halves handle={handle} here="work" name={m.name}
            workFigure={String(verified.length)} workLabel="confirmed deliveries"
            lifeFigure={String(life ? life.wants.length + life.offers.length : 0)}
            lifeLabel="open to" />
        )}

        <Room tone="hue" hue={hue} style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 34, alignItems: "center" }} className="rec-hero">
            <div style={{ display: "grid", gap: 18, minWidth: 0 }}>
              <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
                <Avatar handle={handle} size={64} title />
                <div style={{ display: "grid", gap: 6, minWidth: 0 }}>
                  <h1 className="display" style={{ fontSize: "clamp(24px, 3.8vw, 44px)", color: face ? face.ink : undefined }}>{m.name}</h1>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <span className="fig" style={{ fontSize: 13, color: "var(--room-ink-2)" }}>@{handle}</span>
                    {/* ⛔ ROUND 14 · S3 · BRIEF-13 CUT SEVEN CHIPS TO TWO AND
                        THE RULE IT CUT THEM BY DISQUALIFIES BOTH SURVIVORS. Its
                        test was: a fact nobody disputes does not need a badge,
                        a CLAIM somebody could be lying about does. The band and
                        the face are neither — they are COMPUTED from the rows
                        below, so nobody can lie about them and nobody has to
                        take them on trust. The face is doubly redundant: it is
                        already the colour of the name eight pixels above, which
                        is the whole mechanism of a face. The credential keeps
                        its chip, because a regulator's number is exactly the
                        thing a stranger has to decide whether to believe. */}
                    <span style={{ fontSize: 13, fontWeight: 650, color: face ? face.ink : hue.deep }}>
                      {s.band === "proven" ? "Proven" : s.band === "established" ? "Established" : "New"}
                      {face && <span style={{ fontWeight: 400, color: "var(--room-ink-2)" }}> · {face.name}</span>}
                    </span>
                    {m.removed && <Chip tone="solid">Removed {date(m.removed.at)}</Chip>}
                    {m.restricted && <Chip hue={STATE_HUE.disputed}>Restricted</Chip>}
                  </div>
                </div>
              </div>
              {/* ─── ⛔ ROUND 40 · N5 · A RECORD THE PLATFORM WROTE SAYS SO ──────

                  > # ⛔ **HIS RULING, 2026-09-25, VERBATIM: "Say plainly it was seeded"** — *the record shows the account is example data.*

                  ⛔ **DRIVEN THE SAME DAY: an invented member's record runs
                  several thousand visible characters and says NOTHING about what
                  it is.** *Probes for "written by the platform", "invented",
                  "generated", "seeded" and "while it is being built" all returned
                  false on `ines`, `pieter` and `lucia` — while the identical
                  probe on a real member's own record returned true, so the
                  search was alive and the empty result is the finding.*

                  ⛑ **THIS IS THE ONE PLACE IN THE ROUND WHERE A PLAIN STATEMENT
                  IS THE FIX RATHER THAN AN EXCUSE.** *`N1` and `N2` removed
                  borrowed content because it was not the reader's; here the
                  content genuinely is not a real person's, and saying so is the
                  honest answer.* ⛒ **AND THE INVENTED MEMBERS STAY** — his
                  ruling is that they remain while it is being built; this row is
                  about those records SAYING what they are.

                  ⚑ **IT DOES NOT REUSE `SEEDED_SHORT`.** *`N2` took that
                  constant off seven route patterns because he called its wording
                  jargon, and the brief says it cannot be this row's answer
                  either.* **These are his own words: seeded, example data, while
                  it is being built.** ⛔ *And it is above the bio rather than in
                  a footer, because the bio is the first thing a reader believes.*/}
              {wasSeeded(handle) && (
                <div data-seeded="true" style={{
                  display: "grid", gap: 5, padding: "13px 15px", borderRadius: "var(--r-sm)",
                  background: "var(--color-sunk)", maxWidth: "56ch",
                }}>
                  <b style={{ fontSize: 13, fontWeight: 700 }}>Pantara wrote this account</b>
                  <span style={{ fontSize: 12.5, color: "var(--room-ink-2)", lineHeight: 1.5 }}>
                    There is no person behind it and no address to prove. It is example data, here
                    while the platform is being built, and everything on this page was seeded with it.
                  </span>
                </div>
              )}
              <p style={{ fontSize: 15, color: "var(--room-ink-2)", lineHeight: 1.5, maxWidth: "52ch" }}>{m.bio}</p>
              {/* ⛔ ROUND 13 · F3 · SEVEN CHIPS BECAME ONE LINE AND ONE CHIP.
                  Person · Paris · Joined 02 Aug 25 · Identity checked · FCA
                  913442 were five pill-shaped bordered objects in a row, plus
                  the band chip and the face chip above them — seven boxes in
                  the first 300px of the tab, and five of the seven carry a fact
                  nobody disputes. A fact does not need a badge. What DOES need
                  one is the claim somebody could be lying about, so the
                  credential keeps its chip and the rest are a sentence.
                  ⛔ AND `s.bandReason` IS DELETED OUTRIGHT: it read "32
                  deliveries accepted by 24 different counterparties" directly
                  above a panel headed "Who accepted it" that draws those exact
                  two numbers as a run-length chart and prints them again in
                  its own caption. Three statements of one fact inside 400px. */}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", fontSize: 13, color: "var(--room-ink-2)" }}>
                {/* the interpuncts are TEXT: `aria-hidden` keeps them from a
                    screen reader and not from `innerText`, so four of them are
                    four more tokens in every word count of this tab. Rules. */}
                <span>{m.kind === "person" ? "Person" : "Organisation"}</span>
                <span style={{ paddingLeft: 9, borderLeft: "1px solid var(--color-line)" }}>{m.location}</span>
                <span style={{ paddingLeft: 9, borderLeft: "1px solid var(--color-line)" }}>Joined {date(m.joinedAt)}</span>
                {m.identityVerified && <span style={{ paddingLeft: 9, borderLeft: "1px solid var(--color-line)" }}>Identity checked</span>}
                {/* ─── ⛔ ROUND 39 · N2 · A CLAIM KEEPS ITS SLOT AND IS MARKED ──

                    > **HIS RULING, 2026-09-25:** *"a declared number gets
                    > recorded but opens nothing until confirmed"* —
                    > ***"somebody else must confirm it."***

                    REFERENCE · **DoorDash "Profile badges"**
                    `refero.design/pages/d7c5c752-9d6b-4b2f-b811-44205818b867`
                    *(image opened 2026-09-25 · Empty State · Achievements)* —
                    **two cards of identical shape; the unearned one is rendered
                    entirely at a reduced weight, mark, title and every
                    criterion, and it still occupies its slot.**
                    ⛑ **SO THIS IS NOT HIDDEN AND NOT MOVED.** *It was a chip in
                    the LE hue, which is this product's word for "licensed
                    work" — the one colour it must not wear while nobody has
                    checked it.* **It keeps the chip and loses the hue.**
                    ⚑ *And the criteria stay legible: the line beneath says what
                    would confirm it, once, because every claim here has the
                    same answer.* */}
                {declared(m).map((c) => (
                  <Chip key={c.number} hue={c.confirmedAt !== null ? DOMAIN_HUE.LE : undefined}>{c.number}</Chip>
                ))}
              </div>
              {declared(m).length > 0 && confirmed(m).length === 0 && (
                <span style={{ fontSize: 12.5, color: "var(--room-ink-3)", lineHeight: 1.5 }}>
                  <b style={{ fontWeight: 700 }}>{NOT_CONFIRMED.mark}</b> · {isMe ? YOUR_OWN.says : NOT_CONFIRMED.says} {NOT_CONFIRMED.clears}
                </span>
              )}
              {/* ⛔ ROUND 39 · N2 · AND THE ACT, ON YOUR OWN RECORD, BESIDE THE
                  FACT THAT MOTIVATES IT. *`ROUND-16`'s first ordering rule.*
                  ⛑ **UNTIL THIS COMMIT THERE WAS NO WAY TO DO THIS AT ALL**, and
                  the take-refusal on a licensed field told members to do it:
                  "A registered credential on your profile." *The product's own
                  instruction pointed at something no member in it could do.*
                  ⚑ **`kind="asks"` because it needs a line first**, and the
                  `done` text is the second half of his ruling rather than a
                  congratulation — it is recorded, and it opens nothing. */}
              {isMe && (
                <div style={{ display: "flex" }}>
                  <ActBtn label={declared(m).length ? "Declare another registration" : "Declare a registration"} kind="asks" size="sm"
                    act={declareARegistration}
                    ask="The registration number as the register issued it — “SRA 123456”. It is kept on your record and shown as your own claim. It opens nothing until somebody other than you has checked it against the register."
                    placeholder="Registration number"
                    done="On your record — and nobody has checked it yet" />
                </div>
              )}
              {/* ⛔ ROUND 16 · §J1 · A RECORD YOU CANNOT WRITE STILL HAS ONE ACT,
                  AND IT IS THE ONLY ONE THIS PRODUCT GIVES ITS OWNER: choosing
                  which of it a stranger sees. `Credential.tsx` has been eight
                  hundred pixels down this page since round seven with nothing
                  above the fold pointing at it, so the surface read as having
                  no action at all — on the tab whose whole argument is that the
                  history is not yours to edit. It is not an edit. It is a
                  disclosure, and it is the record's primary. */}
              {isMe && (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", paddingTop: 2 }}>
                  <Btn href="#credential" tone="brand">Make a credential from this</Btn>
                </div>
              )}
              {/* ⛔ ROUND ELEVEN · FB3 · THE FIRST SENTENCE ON THIS TAB WAS THE
                  MEMBER'S OWN BIO — which says what THEY do, never what the
                  PLACE is. On your own record that gap is the whole point of
                  the tab: **"Your history. You cannot write a word of it."**
                  ⚑ It is shown only on your own, because on somebody else's
                  the sentence about who may write it is theirs, not yours. */}
              {isMe && (
                <span style={{ fontSize: 13, fontWeight: 650, color: "var(--room-ink)" }}>{PLAIN("record")}</span>
              )}
              {isMe
                ? <SetPicture handle={handle} />
                : <Follow handle={handle} me={you} initial={isFollowing(you, handle)}
                    count={followers.length} followers={followers} />}
            </div>

            {/* ⛔ 9V V-F3 · THE LEDGER. The dial drew the posterior's MEAN and
                its interval and said "the wide arc is the credible interval" —
                while the log those two numbers are computed from sat on disk
                undrawn. The dial is still the dial; the log under it is the
                evidence, and scrubbing it moves the dial to what the record
                said at that point. At rest the selected step is the last one,
                so the figure is the figure it has always been. */}
            <div style={{ display: "grid", justifyItems: "center", gap: 12, minWidth: 0 }}>
              <Ledger steps={standingSeries(handle)} tone={hue.solid} label="standing"
                sub={`${s.lo}–${s.hi} at 90%`} empty={s.delivered === 0} scrollTarget="#rec-wall" />
            </div>
          </div>
        </Room>

        {/* ─── ⛔ ROUND 28 · L4 · THE TRUST SCORE, AND IT IS PUBLIC ─────────────
            > **His brief: "The trust score is available to everyone… design it
            > from scratch."** *The study, the refero base and the three gaming
            > vectors are in `notes/bell-and-score.md`; `lib/trust.ts` is the
            > arithmetic; `components/Trust.tsx` is the sheet.*

            ⛔ **IT SITS HERE AND NOT IN THE HERO, AND THAT IS A DECISION.** *The
            hero already carries the Ledger — the posterior being EARNED over its
            own event log — and putting a second composite figure beside it would
            be two numbers about the same member eighteen pixels apart, which is
            the fault round 13 removed twenty times.* **The trust figure is the
            first thing under the hero, full width, where a stranger scrolling
            reaches it before anything else on the page.**

            ⚑ *`/trust` is NOT touched: it is 519 lines of reports, disputes,
            blocked pairs and sanctions with its own `SCREENS.md` row. The row's
            own words — "the trust score is a COMPONENT on `/record/[handle]`".* */}
        <TrustScore t={trustOf(handle)} name={m.name} isYou={isMe} />

        {/* ⛔ ROUND ELEVEN · N3 · R1 · THE COUNTERSIGNATURE INDEX, DIRECTLY
            UNDER THE SENTENCE IT EXPLAINS. The band line above reads "32
            deliveries accepted by 24 different counterparties" — two numbers
            a reader has to divide in their head to learn whether this is a
            market record or a retainer.
            ⚑ **ROUND 28 · L4 · AND IT CARRIES `id="accepted"`,** which is where
            the trust figure's delivery component points. *One list, pointed at,
            rather than a second copy inside a disclosure.* */}
        <section id="accepted" style={{ display: "grid", gap: 12, scrollMarginTop: 76 }}>
          <H level={3}>Who accepted it</H>
          <Panel>
            <Countersigned data={countersigned(handle)}
              names={Object.fromEntries(countersigned(handle).runs.map((r) =>
                [r.handle, MEMBER_BY_HANDLE[r.handle]?.name ?? r.handle]))} />
          </Panel>
        </section>

        {/* ── Key info. The figures somebody actually looks for. ──────────── */}
        <section id="key" style={{ display: "grid", gap: 10, scrollMarginTop: 76 }}>
          <KeyLine figures={keyInfoFor(handle)} />
        </section>

        {/* §AE2 · THE WORKSHOP, FROM YOUR OWN RECORD.
            "The same thing reachable from your profile, not only from the tab."
            Your record is where you arrive to look at yourself; the two things
            you can do about what it says are to make more work and to change
            what is designated to you. Both are one reach from here. */}
        {isMe && (
          <section style={{ display: "grid", gap: 12 }}>
            <div style={{
              display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px,1fr))", gap: 2,
              borderRadius: "var(--r-card)", overflow: "hidden",
            }}>
              <Link href="/make" className="hoverable" style={{
                background: SURFACE_HUE.make.room, color: SURFACE_HUE.make.deep,
                padding: "20px 22px", display: "grid", gap: 6, alignContent: "start",
              }}>
                <Label tone={SURFACE_HUE.make.deep}>Make</Label>
                <span style={{ fontSize: 17.5, fontWeight: 650, letterSpacing: "-0.02em" }}>Put work up</span>
                <span style={{ fontSize: 13, lineHeight: 1.45, opacity: 0.82 }}>
                  One brick, or a whole project with the order between its jobs written down.
                  Priced from what the same type has settled at.
                </span>
                <span style={{ fontSize: 13, fontWeight: 650, paddingTop: 4 }}>
                  {myBlocks(you).owned.length
                    ? `${myBlocks(you).owned.length} ${myBlocks(you).owned.length === 1 ? "block" : "blocks"} running →`
                    : "Nothing up yet →"}
                </span>
              </Link>
              <Link href="/make?t=accept" className="hoverable" style={{
                background: "var(--color-sunk)", color: "var(--color-ink)",
                padding: "20px 22px", display: "grid", gap: 6, alignContent: "start",
              }}>
                <Label>Designated work</Label>
                <span style={{ fontSize: 17.5, fontWeight: 650, letterSpacing: "-0.02em" }}>What you will accept</span>
                <span style={{ fontSize: 13, lineHeight: 1.45, color: "var(--color-ink-2)" }}>
                  Fields, sizes, what you take as payment and when you need it. Set once, and jobs arrive
                  designated to you instead of found by searching.
                </span>
                <span style={{ fontSize: 13, fontWeight: 650, paddingTop: 4 }}>
                  {designatedCount(defaultAcceptance(you))} open jobs match it now →
                </span>
              </Link>
            </div>
          </section>
        )}

        {m.removed && (
          <Panel hue={STATE_HUE.disputed}>
            <div style={{ display: "grid", gap: 7 }}>
              <Label tone="var(--color-disputed-deep)">This member was removed</Label>
              <span style={{ fontSize: 13, lineHeight: 1.5 }}>{m.removed.reason} Their confirmed rows stay in place and stay marked, because deleting them would rewrite the record of everybody who dealt with them.</span>
            </div>
          </Panel>
        )}

        {/* ⛔ ROUND THREE T17 · THE MARK LANDED ON NEITHER WALL. `MANIFEST.tsv:61`
            and `manifest.ts` both say a reciprocal-verification pair gets "a mark
            on both walls", and the detector that finds them lived inside
            `src/app/trust/page.tsx`, exported nowhere. Driven: `/record/junia`
            had ZERO occurrences of it, and `/record/roland` had two — both his
            removal reason string, not the detector's mark. So the rule was
            enforced on one route and claimed on two, which is a rule the product
            does not have.
            It is the whole point of the mark that it lands where a person
            reading this member's work will see it, and it names the other half
            of the pair, because a ring is a fact about two people. */}
        {ring && (
          <Panel hue={STATE_HUE.delivered}>
            <div style={{ display: "grid", gap: 7 }}>
              <Label tone="var(--color-delivered-deep)">Flagged for reciprocal verification</Label>
              <span style={{ fontSize: 13, lineHeight: 1.5 }}>
                {m.name.split(" ")[0]} and <MemberName handle={ring.with} size={13} squareSize={20} /> have
                confirmed each other {ring.ticks} times, and that pair is most of what either of them has
                ever confirmed. The mark is on both walls. It does not remove anything and it decides
                nothing about the work — it says that these confirmations rest on one relationship.
              </span>
              <Btn href="/trust#restricted" size="sm">How this is measured</Btn>
            </div>
          </Panel>
        )}

        {!visible ? (
          <Panel><Refusal label="Not readable by you">
            {m.name} set their record to {m.consent.recordVisibility}. The rows exist and are not hidden from the
            people who clear that — consent is a condition on the read, not a deletion.
          </Refusal></Panel>
        ) : (
          <>
            {/* What the key line above cannot carry: money, and what went wrong. */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
              {/* ⛔ Gold solid on white was 2.60:1 against a 3:1 floor, and it
                  could not be fixed at all until `--color-d-cp-deep` existed. */}
              <Stat v={settled.gbp} l="settled to them" prefix="£" compact hue="var(--color-d-cp-deep)" />
              {/* solid fills, deep writes — a 30px figure is still text, and
                  the domain solid measured 2.95:1 on white against a floor of 3 */}
              <Stat v={s.acceptedBy} l="different people accepted their work" hue={hue.deep} />
              <Stat v={s.failed} l="failed or handed back" hue="var(--color-disputed-deep)" />
            </div>

            {/* §AG4 · A FINISHED PROJECT IS A DIFFERENT ACHIEVEMENT.
                Standing counts confirmed deliveries and should keep counting
                only those — it is the one number nobody can inflate. But work
                delivered inside something that had to hold together is a
                different record from the same count of unrelated jobs, and
                until blocks existed this could not be said at all. It sits
                BESIDE standing rather than inside it. */}
            {rec.carried > 0 && (
              <section style={{ display: "grid", gap: 14 }}>
                <H level={2} sub={rec.landed
                  ? `${rec.landed} of ${rec.carried} finished entirely. Somebody else's ordering survived contact with them.`
                  : `None of the ${rec.carried} have closed yet. Their part of each is confirmed; the project is not.`}>
                  Work inside projects
                </H>
                <Panel>
                  <div style={{ display: "grid", gap: 16 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px,1fr))", gap: 2, borderRadius: "var(--r-sm)", overflow: "hidden" }}>
                      {[
                        { k: "Carried", v: rec.carried, note: "projects they closed a job inside" },
                        { k: "Landed", v: rec.landed, note: "of those, finished entirely" },
                        { k: "Held", v: rec.owned, note: "projects they ran themselves, closed" },
                      ].map((x) => (
                        <div key={x.k} style={{ background: "var(--color-sunk)", padding: "14px 16px", display: "grid", gap: 3 }}>
                          <Label>{x.k}</Label>
                          <SpringNum value={x.v} size={24} display />
                          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.35 }}>{x.note}</span>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: "grid", gap: 8 }}>
                      {rec.blocks.slice(0, openBlocks.cap).map((x) => (
                        <Link key={x.block.id} href={`/block/${x.block.id}`} className="hoverable" style={{
                          display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 14, alignItems: "center",
                          padding: "11px 14px", borderRadius: "var(--r-sm)", background: "var(--color-surface)",
                        }}>
                          <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                            <span style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.block.name}</span>
                            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                              <span className="fig">{x.mine}</span> of {x.total} closed by them
                            </span>
                          </span>
                          <span style={{
                            fontSize: 11.5, fontWeight: 650, padding: "3px 9px", borderRadius: "var(--r-pill)", whiteSpace: "nowrap",
                            background: x.closed ? "var(--color-verified-room)" : "var(--color-open-room)",
                            /* a state SOLID on its own room is 4.14:1 at 11px —
                               the fill on the field it fills. `deep` writes. */
                            color: x.closed ? "var(--color-verified-deep)" : "var(--color-open-deep)",
                          }}>{x.closed ? "Finished" : "Still running"}</span>
                        </Link>
                      ))}
                      <PastEnd shown={Math.min(openBlocks.cap, rec.blocks.length)} total={rec.blocks.length}
                        what="projects on this record" past={openBlocks} param="blocks" href={`/record/${handle}`} />
                    </div>
                  </div>
                </Panel>
              </section>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.5fr) minmax(0,1fr)", gap: 32, alignItems: "start" }} className="rec-grid">
              <div style={{ display: "grid", gap: 26, minWidth: 0 }}>
                {/* ⛔ ROUND 13 · `id="rec-wall"` IS WHAT THE DIAL READS. The
                    Ledger 2,000px above scrubs its own history from this
                    section's scroll position — see `components/Ledger.tsx`. */}
                <section id="rec-wall" style={{ display: "grid", gap: 14 }}>
                  <H level={2} sub="Scroll it. The dial at the top winds back.">The wall</H>
                  <Wall handle={handle} sealed={!isMe} />
                </section>

                {/* ⛔ ROUND 10 · §AJ4 · THE COMPANY TREE, AND WHERE IT SITS IS
                    THE `stage` DECISION MADE VISIBLE. A STARTUP's argument is
                    the records of the people in it, because it has little of
                    its own — so the tree comes FIRST, above the wall. An
                    ESTABLISHED company's argument is what it has settled, so
                    the wall leads and the tree is the org behind it. One
                    component, two positions, and the position is the claim.
                    `lib/company.ts` carries the reasoning. */}
                {tree && co?.stage === "startup" && (
                  <section style={{ display: "grid", gap: 14 }}>
                    <H level={2} sub="Each one is a Pantara profile. The figure is what others confirmed.">Who is in it</H>
                    <CompanyTree root={tree} />
                  </section>
                )}

                {/* ⛔ ROUND 10 · §AK1–3 · ATTACHMENTS, AND THEY SIT BETWEEN THE
                    WALL AND THE EARLIER WORK ON PURPOSE. The page now carries
                    three kinds of claim in descending order of who stands
                    behind them: work another party CONFIRMED, then documents a
                    THIRD PARTY signed, then history the member wrote. A reader
                    coming down the page is walking down that ladder, and each
                    object looks less like the one above it because it is worth
                    less as evidence. */}
                {attach.length > 0 && (
                  <section style={{ display: "grid", gap: 14 }}>
                    <H level={2}>Attached</H>
                    <Attachments mine={isMe} rows={attach}
                      note={isMe
                        ? "Press who may open one to walk it: anyone, people you have worked with, your rooms, only you, or anyone over a bar."
                        : undefined} />
                  </section>
                )}

                {/* ⛔ ROUND 10 · §AI3 · AND THE PAST TRACK RECORD DIRECTLY
                    UNDER IT, ON PURPOSE. His clause is that a record nobody
                    verified cannot look like one somebody did — and the only
                    place that can be TESTED is with the two of them touching.
                    Above the wall it would read as a preamble; anywhere else
                    on the page and the comparison never happens. It renders at
                    all only when the member has written one: §AI3's words are
                    "added if the member wishes", and a heading over an empty
                    list is a feature asking to be filled in. */}
                {m.prior && m.prior.length > 0 && (
                  <section style={{ display: "grid", gap: 14 }}>
                    {/* the sub said "Before Pantara, in their own words" and
                        the block's own closing line says "Kasper's own account
                        of work before Pantara" — which has to stay, because it
                        is the line that carries "nobody here confirmed any of
                        it". Two of them is a heading arguing with its footer. */}
                    <H level={2}>Earlier work</H>
                    <Prior roles={m.prior} name={m.name.split(" ")[0]} />
                  </section>
                )}

                {/* ⛔ ROUND 10 · §AJ2 · WHAT A COMPANY ACCOUNT ACTUALLY GETS,
                    AND IT IS ONE THING RATHER THAN FIVE HALF-THINGS. The brief
                    says "a company profile gets more out of Pantara, tailored
                    to it — work out what that means per feature". Worked out:
                    the single thing a company has that no person can have is
                    work in SEVERAL PAIRS OF HANDS AT ONCE. A person's record is
                    what they finished, one job at a time. A firm's live
                    position is five jobs held by four people, and there is no
                    other object in this product that can show it — not the
                    market, which is per job; not a record, which is per person;
                    not a venture, which is per project.

                    So that is the company's extra, and every other "tailored"
                    feature follows from having it rather than from a badge: the
                    Analyst can read it, the market can scope to it, a room can
                    seat it. Building five thin versions of one idea is how a
                    round produces work nobody uses. */}
                {co && openWork.length > 0 && (
                  <section style={{ display: "grid", gap: 14 }}>
                    {/* the sub said "No individual record can show this",
                        which is the REASON for the feature and belongs in the
                        comment above, not on the screen. */}
                    <H level={2} sub="Held by the people seated here, right now.">In their hands</H>
                    <div style={{ display: "grid", gap: 0 }}>
                      {openWork.map((b) => {
                        const h = DOMAIN_HUE[b.domain];
                        return (
                          <Link key={b.code} href={`/brick/${b.code}`}>
                            <div className="hoverable" style={{
                              display: "grid", gridTemplateColumns: "minmax(0,1fr) auto auto",
                              gap: 14, alignItems: "center", padding: "13px 16px",
                              boxShadow: "inset 0 -1px 0 var(--color-line-2)",
                              borderLeft: `3px solid ${h.solid}`,
                            }}>
                              <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                                <span style={{ fontSize: 13, fontWeight: 650, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.title}</span>
                                <span className="fig" style={{ fontSize: 11.5, fontWeight: 650, color: h.deep }}>{b.code}</span>
                              </span>
                              <MemberName handle={b.holder ?? ""} size={11.5} squareSize={18} noLink />
                              <Money gbp={totalGbp(b.consideration)} size={13} />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </section>
                )}

                {tree && co?.stage === "established" && (
                  <section style={{ display: "grid", gap: 14 }}>
                    <H level={2} sub="Each one is a Pantara profile. The figure is what others confirmed.">Who is in it</H>
                    <CompanyTree root={tree} />
                  </section>
                )}

                {!isMe && (
                  <section style={{ display: "grid", gap: 14 }}>
                    <H level={2} >How you two are connected</H>
                    <Panel pad={false}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }}>
                        <div style={{ padding: 20, display: "grid", gap: 4 }}>
                          {/* ⛔ a domain SOLID as a 30px figure on white is
                              2.95:1 — under the 3.0 floor large text gets, on
                              two of the three figures in this panel. Solid
                              fills; deep writes, and it is the same hue. */}
                          <SpringNum value={shared.length} size={32} weight={800} display tone={hue.deep} />
                          <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>people you have both delivered for</span>
                        </div>
                        <div style={{ padding: 20, display: "grid", gap: 4 }}>
                          <SpringNum value={path ? path.length : 0} size={32} weight={800} display tone={path ? hue.deep : "var(--color-ink-3)"} />
                          <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{path ? (path.length === 1 ? "step — you have worked together" : "steps between you") : "no route through confirmed work"}</span>
                        </div>
                      </div>
                      {path && path.length > 0 ? (
                        <div style={{ padding: "6px 20px 20px", display: "grid", gap: 12 }}>
                          {path.map((st, i) => (
                            <div key={i} style={{ display: "grid", gap: 8, padding: "13px 15px", borderRadius: "var(--r-sm)", background: "var(--color-sunk)" }}>
                              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                                <MemberName handle={st.from} size={13} squareSize={20} />
                                <span style={{ color: "var(--color-ink-3)" }}>→</span>
                                <MemberName handle={st.to} size={13} squareSize={20} />
                              </div>
                              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                                {st.edge.bricks.slice(0, 3).map((bb) => (
                                  <Link key={bb.code} href={`/brick/${bb.code}`}>
                                    <span style={{ display: "inline-flex", gap: 7, alignItems: "center", padding: "4px 10px", borderRadius: "var(--r-pill)", background: "var(--color-surface)", fontSize: 11.5 }}>
                                      <span style={{ width: 3, height: 11, borderRadius: 2, background: DOMAIN_HUE[bb.domain].solid }} />
                                      <span className="fig" style={{ fontSize: 11.5 }}>{bb.code}</span>
                                      <Money gbp={bb.gbp} size={11.5} />
                                    </span>
                                  </Link>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ padding: "0 20px 20px" }}>
                          <Refusal label="No route">
                            No chain of confirmed work connects you. Nothing weaker is drawn.
                          </Refusal>
                        </div>
                      )}
                    </Panel>
                  </section>
                )}

                {/* ⛔ §4 · WHAT THEY SAID. The record's missing voice. */}
                {voices.length > 0 && (
                  <section style={{ display: "grid", gap: 14 }}>
                    <H level={2} sub={`${saidByOthers.length} acceptances from ${voices.length} ${voices.length === 1 ? "person" : "different people"}. Only somebody who bought the work can write one, and none of it can be edited afterwards.`}>
                      What the people who paid for it wrote
                    </H>
                    <div style={{ display: "grid", gap: 8 }}>
                      {voices.slice(0, openVoices.cap).map((v) => (
                        <div key={v.who} className="rc-voice">
                          <span className="rc-voice-who">
                            <MemberName handle={v.who} size={13} squareSize={26} />
                            <i className="fig">
                              {v.n} {v.n === 1 ? "acceptance" : "acceptances"}
                              {v.n > 1 && <> · {date(v.first.at)} to {date(v.latest.at)}</>}
                            </i>
                          </span>
                          {/* their own sentence, verbatim, with the job it is
                              about — a quotation with no job behind it is a
                              testimonial, and this product does not have those */}
                          <blockquote className="rc-voice-said">
                            “{v.latest.note}”
                            <Link href={`/brick/${v.latest.brick}`} className="fig">{v.latest.brick} · {date(v.latest.at)}</Link>
                          </blockquote>
                        </div>
                      ))}
                      <PastEnd shown={Math.min(openVoices.cap, voices.length)} total={voices.length}
                        what="people who have spoken for them" past={openVoices} param="voices" href={`/record/${handle}`} />
                    </div>
                    {/* ⛔ ROUND 10 · §AO1 · twenty-three words, and the second
                        half was a promise the six cards above already keep in
                        public: every one of them carries its brick code as a
                        link. A page he calls "a lot of small text all over the
                        place" cannot also spend a sentence describing its own
                        links. */}
                    {voices.length > 6 && (
                      <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>
                        The six who accepted the most, of {voices.length}.
                      </span>
                    )}
                  </section>
                )}

                {/* ⛔ §6c · a member with an EMPTY wall showing eight acceptance
                    rows reads as a rendering error rather than as an empty
                    record. It is the other direction and it only makes sense
                    beside the first one. */}
                {accepted.length > 0 && voices.length > 0 && (
                  <section style={{ display: "grid", gap: 14 }}>
                    <H level={2} sub="The other direction — what they wrote when they bought somebody's work.">
                      Work they accepted from other people
                    </H>
                    <div style={{ display: "grid", gap: 8 }}>
                      {/* ⛔ 9V V-F2 · A ROW HERE IS THE SAME OBJECT AS THE JOB'S
                          OWN PAGE, so it BECOMES it rather than being replaced
                          by it — `SharedJob` wraps `AnimateView` and was built
                          in §8.3b for exactly this, on `/work`. The record is
                          the other place in the product where you arrive at a
                          job from a list of jobs, and it was the one list that
                          did not carry the continuity. */}
                      {accepted.slice(0, openAccepted.cap).map((v) => (
                        <Link key={v.id} href={`/brick/${v.brick}`}>
                          <SharedJob code={v.brick}>
                          <div className="hoverable" style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 14, alignItems: "center", padding: "13px 16px", borderRadius: "var(--r-sm)", background: "var(--color-surface)" }}>
                            <Seal size={18} />
                            <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
                              <span style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{v.note}</span>
                              <MemberName handle={v.counterparty} size={11.5} squareSize={16} noLink />
                            </span>
                            <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{date(v.at)}</span>
                          </div>
                          </SharedJob>
                        </Link>
                      ))}
                      <PastEnd shown={Math.min(openAccepted.cap, accepted.length)} total={accepted.length}
                        what="accepted deliveries" past={openAccepted} param="accepted" href={`/record/${handle}`} />
                    </div>
                  </section>
                )}
              </div>

              <aside style={{ display: "grid", gap: 22, alignContent: "start" }}>
                {/* ⛔ ROUND 10 · §AO1 · "Standing over time" IS THE HERO'S OWN
                    SPARKLINE, DRAWN AGAIN AND WORSE. The Ledger at the top of
                    this page plots the identical `series` — with the credible
                    BAND around it, and it scrubs as you scroll the wall, which
                    is the one mechanism on the page that ties two objects
                    together. This panel was a plain `Area` of the same numbers
                    with a caption of its own, 1,300px below it.

                    Deleting the richer drawing would be absurd, so the poorer
                    one goes. That is the same call `BRIEF-14` made twenty
                    times, arriving on the page his complaint was actually
                    about: *"too much information on one page… all over the
                    place."* Two charts of one series is exactly that. */}

                {domains.length > 0 && (
                  <Panel>
                    <div style={{ display: "grid", gap: 14 }}>
                      <Label>Where the work sits</Label>
                      <Columns height={92} items={domains.map((d) => ({
                        label: d, value: verified.filter((b) => b.domain === d).length, hue: DOMAIN_HUE[d].solid,
                      })).sort((a, z) => z.value - a.value).slice(0, 8)} />
                    </div>
                  </Panel>
                )}

                {/* ⛔ ROUND THREE §6 · ON AN EMPTY RECORD THIS WAS A FORMULA RUN
                    OVER NOTHING: "The k-th job for the same client counts for
                    1/k. 0 confirmed jobs weigh 0.0 once repeats are discounted,
                    across 0 different clients." Two panels were the entire right
                    column of /record/greta, and the other was a card. A
                    calculation with no inputs is not an explanation of the
                    method, it is the method embarrassing itself. A refusal states
                    what is missing. */}
                <Panel>
                  <div style={{ display: "grid", gap: 9 }}>
                    <Label>The repeat discount</Label>
                    {s.delivered === 0 ? (
                      <Refusal label="Nothing to discount yet">
                        The k-th job for the same client counts for 1/k, so repeat clients raise a
                        standing less than new ones do. There are no confirmed deliveries here, so there
                        is no repeat pattern and no number to show.
                      </Refusal>
                    ) : (
                      <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                        The k-th job for the same client counts for 1/k. {s.delivered} confirmed jobs weigh{" "}
                        <strong style={{ fontWeight: 700 }}>{s.weightedDelivered.toFixed(1)}</strong> once repeats are discounted,
                        across {s.acceptedBy} different clients.
                      </span>
                    )}
                  </div>
                </Panel>

                {/* ⛔ §6b · AND AN EMPTY RECORD HAD NO ROUTE OUT. The wall drew a
                    grey glyph and one sentence, and /record/greta had ONE
                    animated element and 27 tab stops with nothing to do at the
                    end of them. Both of these routes already exist. */}
                {isMe && s.delivered === 0 && (
                  <Panel hue={SURFACE_HUE.market}>
                    <div style={{ display: "grid", gap: 10 }}>
                      <Label tone={SURFACE_HUE.market.deep}>Nothing confirmed yet</Label>
                      <span style={{ fontSize: 13, lineHeight: 1.5, color: "var(--room-ink-2)" }}>
                        A row appears here when the other party ticks. You cannot put one here yourself —
                        that is the whole point of it.
                      </span>
                      <span style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <Btn href="/market" size="sm" tone="solid">Find work</Btn>
                        <Btn href="/make?t=accept" size="sm">Say what you will accept</Btn>
                      </span>
                    </div>
                  </Panel>
                )}

                <span id="credential" style={{ display: "block", scrollMarginTop: 76 }} />
                <Credential handle={handle} isMe={isMe} />

                {rooms.length > 0 && (
                  <Panel>
                    <div style={{ display: "grid", gap: 10 }}>
                      <Label>Rooms</Label>
                      {/* ⛔ ROUND THREE §8 · TWO IDENTICAL DEAD CHIPS. On
                          /record/lucia the panel read "The Assurance Room ·
                          England & Wales Counsel · A room that hides its roster
                          · A room that hides its roster" — two visually
                          identical non-links side by side. A control that does
                          nothing, rendered twice, reads as a render bug rather
                          than as a refusal. The hidden ones collapse into one
                          line that carries the count, which is the only fact
                          they were ever going to give you. */}
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                        {rooms.filter((r) => !(r.hideMembers && !myRooms.includes(r.id))).map((r) => (
                          <Chip key={r.id} href={`/society/${r.id}`} hue={SURFACE_HUE.societies}>{r.name}</Chip>
                        ))}
                        {hiddenRooms > 0 && (
                          <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.4 }}>
                            {hiddenRooms === 1
                              ? "and one room that hides its roster, so it is not named here"
                              : `and ${hiddenRooms} rooms that hide their rosters, so they are not named here`}
                          </span>
                        )}
                      </div>
                    </div>
                  </Panel>
                )}

                {/* ⛔ ROUND 22 · E4 · YOURS TO CHANGE, ON YOUR OWN RECORD.
                    A member the seed invented has a life drawn above this; the
                    rows they may actually set are the same rows a member who
                    walked in gets, and they are the same component. */}
                {isMe && <ProfileEdit m={m} />}

                {/* ⛔ ROUND 21 · D6 · NAMED IN. Public posts only — a post
                    written into a room is readable by that room, and putting it
                    on a page a stranger can open would publish it. The rule is
                    in `lib/db/mentions.ts` and it is a visibility decision, not
                    a filter. */}
                {named.length > 0 && (
                  <Panel>
                    <div style={{ display: "grid", gap: 10 }}>
                      <Label>Named in</Label>
                      {named.map((n) => (
                        <Link key={n.post} href="/wire" className="row-hover"
                          style={{ display: "grid", gap: 4, paddingBottom: 8, borderBottom: "1px solid var(--color-line-2)" }}>
                          <span style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}>
                            <MemberName handle={n.author} size={11.5} />
                            <span className="fig" style={{ fontSize: 10, color: "var(--color-ink-3)" }}>{ago(n.at)}</span>
                          </span>
                          <span style={{ fontSize: 13, lineHeight: 1.45, color: "var(--color-ink-2)" }}>
                            {n.body.length > 120 ? `${n.body.slice(0, 120)}…` : n.body}
                          </span>
                        </Link>
                      ))}
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-3)", lineHeight: 1.45 }}>
                        Each one stores this member, not their name. Rename them and every line here follows.
                      </span>
                    </div>
                  </Panel>
                )}

                {/* ⛔ ROUND 10 · §AI1 · THIS PANEL IS WHAT THE COMPLAINT WAS
                    ABOUT AND `Halves` REPLACED IT. It was the ONLY route from
                    the record to Pantara Life: a panel 5,900px down the page,
                    headed "The personal card" — a name that appears nowhere
                    else in the product — with a 13px button reading "Open it".
                    His words: *"the navigation to the Pantara Life profile is
                    not clear."*

                    The half is named at the top of the page now, in its own
                    hue, with a figure on it. Keeping this as well would be two
                    doors to one room, and the reason the page is six and a half
                    screens long is that nothing on it was ever removed when
                    something better arrived.

                    ⚑ The one thing it said that the halves bar cannot — that an
                    unwritten card is a CHOICE and not a gap — moves onto the
                    Life page itself, which is where a reader who followed the
                    half will be standing when they need it. */}
              </aside>
            </div>
          </>
        )}
      </div>
      <style>{`
        @media (max-width: 1040px) { .rec-grid { grid-template-columns: minmax(0,1fr) !important; } .rec-hero { grid-template-columns: minmax(0,1fr) !important; } }
        @media (max-width: 760px) { .wall-row { grid-template-columns: auto minmax(0,1fr) auto !important; } .hide-md { display: none !important; } }
      `}</style>
    </Shell>
  );
}

function Stat({ v, l, prefix, compact, hue }: { v: number; l: string; prefix?: string; compact?: boolean; hue: string }) {
  return (
    <Panel>
      <div style={{ display: "grid", gap: 5 }}>
        <SpringNum value={v} prefix={prefix} compact={compact} size={32} weight={800} display tone={hue} />
        <span style={{ fontSize: 13, color: "var(--color-ink-3)", lineHeight: 1.35 }}>{l}</span>
      </div>
    </Panel>
  );
}
