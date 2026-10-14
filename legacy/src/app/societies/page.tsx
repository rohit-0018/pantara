import Link from "next/link";
import { ActBtn } from "@/components/ActBtn";
import { pageMeta } from "@/lib/surfaces";
import { Shell } from "@/components/Shell";
import { Room, Shelf, Tile } from "@/components/Room";
import { SocietyCard, type SocietyView } from "@/components/SocietyCard";
import { hash } from "@/lib/rng";
import type { Society } from "@/lib/types";
import { Doorway } from "@/components/Doorway";
import { TheDoors } from "@/components/TheDoors";
import { Label, H, Panel, Chip, Btn, Refusal, Empty, MemberName, Seal, Money } from "@/components/prim";
import { Probe } from "@/components/Probe";
import { SpringNum, StackBar, Columns } from "@/components/draw";
import { SOCIETIES, MEMBERSHIPS, APPLICATIONS, BRICKS, ACTIVE, MEMBER_BY_HANDLE } from "@/lib/seed";
import { youAre } from "@/lib/db/session";
import { hydrateStanding } from "@/lib/db/standing";
import { hydrate } from "@/lib/db/members";
import { hydrateSocieties } from "@/lib/db/societies";
import { OpenARoom } from "@/components/OpenARoom";
import { ADMIN_TRAIL } from "@/lib/content";
import { standingOf } from "@/lib/standing";
import { trustOf } from "@/lib/trust";
import { SURFACE_HUE, DOMAIN_HUE, inkOn } from "@/lib/palette";
import { CAPITAL_BAND_LABEL } from "@/lib/types";
import { DOMAIN_BY_ID, DOMAINS } from "@/lib/taxonomy";
import { date, totalGbp } from "@/lib/fmt";
import { past } from "@/lib/past";
import { PastEnd } from "@/components/PastEnd";

export const metadata = pageMeta("societies");

export const dynamic = "force-dynamic";

/* Every room gets its own colour, taken from the domain palette in a fixed
   order, so a directory of rooms is not twelve cards in one blue. */
const ROOM_HUES = DOMAINS.map((d) => DOMAIN_HUE[d.id]);
function view(s: Society, mineIds: string[]): SocietyView {
  const roster = MEMBERSHIPS.filter((m) => m.society === s.id);
  const jobs = BRICKS.filter((b) => b.society === s.id);
  const inside = jobs.filter((b) => ["verified", "settled"].includes(b.state));
  /* ⛔ ROUND NINE · THIS CARD HID THE ROSTER AND PUBLISHED THE DEAL FLOW.
     `contentWall` was never consulted — only `hideMembers` — so England & Wales
     Counsel, whose content wall is `members` and which is not mine, printed
     "26 members · 21 jobs scoped · 19 confirmed" on a page whose own copy
     eighty lines below reads: "Conversation, membership and deal flow hide
     separately. An outsider gets no count, not a zero."

     Two walls, read separately, exactly as the sentence promises. */
  const inside_ = mineIds.includes(s.id);
  const hidden = s.hideMembers && !inside_;
  const workHidden = s.contentWall !== "public" && !inside_;
  return {
    id: s.id, name: s.name, blurb: s.blurb,
    hue: ROOM_HUES[hash(s.id) % ROOM_HUES.length],
    route: s.route,
    members: hidden ? [] : roster.slice(0, 8).map((m) => m.handle),
    hidden,
    counts: {
      members: hidden ? null : roster.length,
      scoped: workHidden ? null : jobs.length,
      confirmed: workHidden ? null : inside.length,
    },
    mine: inside_,
  };
}


const ROUTES: Record<string, { label: string; how: string }> = {
  invitation: { label: "By invitation", how: "Somebody inside has to bring you, or you arrive on a private code that resolves to one room." },
  application: { label: "By application", how: "You apply and an admin decides. A refusal names the clause you failed." },
  bar: { label: "By a stated bar", how: "Clear the numbers and you are in. The bar is built from columns the product already writes." },
};

/* ⛔ ROUND 38 · N2 · a list on this page ended at a number somebody typed; the
   rung and its total sit with the list. */
export default async function Societies(
  { searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> },
) {
  const sp = await searchParams;
  const hue = SURFACE_HUE.societies;
  /* ⛔ ROUND 26 · K2 · WHICH ROOMS ARE YOURS. *It was the protagonist's nine, so
     every member arrived already inside them — the directory hid the rooms Ines
     is in, the door cards read "you are a member", and "In your rooms" counted
     98 jobs behind doors the reader has never been through.* */
  await hydrate();
  /* ⛔ ROUND 28 · L3 · THE STANDING EVENTS A MEMBER CAUSED. *Step ⑤: without
     it an act writes a row and every figure on this page is unchanged.* */
  await hydrateStanding();
  /* ⛔ ROUND 28 · L2 · and the rooms members have made. */
  await hydrateSocieties();
  const you = await youAre();
  const myIds = MEMBERSHIPS.filter((m) => m.handle === you).map((m) => m.society);
  const mine = SOCIETIES.filter((s) => myIds.includes(s.id));
  const directory = SOCIETIES.filter((s) => s.inDirectory && !myIds.includes(s.id));
  const hidden = SOCIETIES.filter((s) => !s.inDirectory && !myIds.includes(s.id));

  /* ⛔ ROUND 28 · L4 · THE PROBE ANSWERS ON THE SCALE THE BAR IS ACTUALLY
     COMPARED AGAINST. *"Try a bar before you set it" computed over
     `standingOf().score` while `barClauses` compares `trustOf().score` would be
     a preview of a different question — the precise fault the row names.* */
  const counts = ACTIVE.map((m) => {
    const s = standingOf(m.handle);
    return { delivered: s.delivered, standing: trustOf(m.handle).score, n: 1 };
  });

  const allTrail = ADMIN_TRAIL.filter((e) => e.scope !== "platform");
  const openTrail = past(sp.trail, 8, allTrail.length);
  const trail = allTrail.slice(0, openTrail.cap);

  return (
    <Shell title="The Societies" hue={hue} wide>
      {/* ⛔ ROUND 14 · S3 · AIR BETWEEN THE BANDS. Cutting the doors glossary
          pulled the directory up, so the same words landed higher — the
          side-effect this round keeps producing, where a tab gets denser above
          the fold as a consequence of getting cleaner. 30 to 44. */}
      <div style={{ display: "grid", gap: 44, paddingTop: 6 }}>

        <Doorway
          eyebrow="The Societies"
          icon="societies"
          hue={hue}
          job="Rooms that decide who gets in"
          fact="A room decides who sees and takes which work."
          /* ⛔ §J1 · `Create the room` existed and was eight hundred pixels
             down the page. It is the act this surface is for. */
          actions={<Btn href="#compose" tone="brand">Create the room</Btn>}
          /* the three figures here used to be the same three the ways carry
             eight pixels below them. The state row is now about the PLATFORM
             and the ways are about YOU, which is the difference between them. */
          state={[
            { figure: String(SOCIETIES.length), label: "rooms on the platform" },
            { figure: String(MEMBERSHIPS.length), label: "memberships held" },
            /* ⛔ ROUND 14 · S3 · SEVEN WORDS TO FOUR. The 9V note twelve lines
               below says this figure "is the tab's whole argument" — and the
               drawing under it, the nine doors, IS that argument made. The
               label does not have to make it twice. */
            { figure: String(BRICKS.filter((b) => b.society).length), label: "jobs behind a door" },
          ]}
          ways={[
            { href: "#mine", name: "Your rooms", icon: "societies", figure: String(mine.length), label: "you are a member" },
            { href: "#open", name: "Open to apply", icon: "request", figure: String(directory.length), label: "taking applications", accent: "var(--color-brand)" },
            /* "Work behind a door" duplicated the state figure's label word for
               word once that was shortened; this tile is about YOUR rooms. */
            { href: "#work", name: "In your rooms", icon: "escrow", figure: String(BRICKS.filter((b) => b.society && myIds.includes(b.society)).length), label: "jobs scoped to them" },
          ]}
          /* ⛔ 9V V-F3 · THE NINE DOORS. "184 jobs that never reached the open
              market" is the tab's whole argument and it was a bare number with
              nothing behind it. Where did the 184 go? Into nine rooms — and
              which of them you can see is the entire subject. */
          aside={<TheDoors
            behind={BRICKS.filter((b) => b.society).length}
            rooms={SOCIETIES.map((s2) => {
              const v = view(s2, myIds);
              return { id: s2.id, name: s2.name, hue: v.hue.solid, ink: inkOn(v.hue.solid),
                       mine: v.mine, route: s2.route, scoped: v.counts.scoped };
            })}
          />}
        />

        <section id="mine" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
          <H level={2} >Your rooms</H>
          {/* ⛔ ROUND 26 · K2 · A HEADING OVER AN EMPTY GRID IS NOT AN ANSWER.
              *With the protagonist's memberships it never happened; with the
              reader's it is the normal case, and `BRIEF-26` rules it so: "a
              fresh member seeing nothing is the correct answer, not a gap to
              fill".* **So it says what is true and points at the one control
              that changes it — the rooms below that take applications.** */}
          {mine.length === 0 ? (
            <Empty title="You are not in any room yet" hue={hue}>
              {/* ⛔ ROUND 26 · K5 · `npm run walk` rule 20 caught the first draft of this line:
                  "by invitation, by application, or by a bar you clear" is a schema recital — the
                  three doors are already a labelled pill on every card below. */}
              Somebody has to let you in. {directory.length} rooms are taking applications now, and each
              one says below what it tests.
            </Empty>
          ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(304px, 1fr))", gap: 14 }}>
            {mine.map((s, i) => (
              <div key={s.id} className="arrive" style={{ ["--delay" as string]: `${Math.min(i * 40, 220)}ms` }}>
                <SocietyCard s={view(s, myIds)} />
              </div>
            ))}
          </div>
          )}
        </section>

        <section id="work" style={{ display: "grid", gap: 16, scrollMarginTop: 76 }}>
          {/* ⛔ ROUND 14 · S3 · THREE CARDS EXPLAINING THREE WORDS. Every
              room card above carries its door as a labelled pill — "By a stated
              bar", "By invitation", "By application" — and this section was
              three Panels defining those three phrases, plus a count of how
              many rooms use each. Sixty words of glossary under a directory
              that had already said it five times, and each room's own page
              carries its door in full with the clause it refuses on.
              What survives is the only thing the pills cannot say: how the
              three divide. One line. */}
          <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
            {Object.entries(ROUTES).map(([k, r], i) => {
              const n = SOCIETIES.filter((x) => x.route === k).length;
              return <span key={k}>{i > 0 && " · "}<b style={{ fontWeight: 650 }}>{r.label}</b> {n}</span>;
            })}
          </span>
        </section>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 22, alignItems: "start" }} className="soc-grid">
          <section id="compose" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
            <H level={2} >
              Build a room
            </H>
            <Panel>
              <div style={{ display: "grid", gap: 20 }}>
                {/* ⛔ ROUND 28 · L2 · TWO UNCONTROLLED INPUTS AND A CONTROL THAT
                    WROTE NOTHING. *`components/OpenARoom.tsx` carries why it is
                    a client component and what the old line promised.* */}
                <OpenARoom />
                <Probe counts={counts} />
              </div>
            </Panel>
          </section>

          <div style={{ display: "grid", gap: 16 }}>
            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>The wall a room may not build</Label>
                <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                  Conversation, membership and deal flow hide separately. An outsider gets no count, not a zero.
                </span>
                <div style={{ padding: 16, borderRadius: "var(--r-sm)", background: "var(--color-verified-room)", display: "grid", gap: 7 }}>
                  <span style={{ display: "inline-flex", gap: 9, alignItems: "center", fontSize: 13, fontWeight: 700, color: "var(--color-verified-deep)" }}>
                    <Seal size={16} /> What it can never hide
                  </span>
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                    A confirmed delivery, landing on both public records.
                  </span>
                </div>
              </div>
            </Panel>

            <Panel>
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Earned discovery</Label>
                <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.55 }}>
                  Invitation-only until ten members and one filled job. Then the directory. Capped at fifty.
                </span>
                <StackBar height={14} showLegend parts={[
                  { label: "in the directory", value: SOCIETIES.filter((s) => s.inDirectory).length, hue: hue.solid },
                  { label: "not yet discoverable", value: SOCIETIES.filter((s) => !s.inDirectory).length, hue: "var(--color-sunk)" },
                ]} />
              </div>
            </Panel>

            <Panel tone="sunk">
              <div style={{ display: "grid", gap: 10 }}>
                <Label>Rooms you cannot see from here</Label>
                <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5 }}>
                  {hidden.length} rooms exist that are not in the directory and that you are not in. This page will
                  tell you they exist and will not tell you anything else about them.
                </span>
              </div>
            </Panel>
          </div>
        </div>

        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} >
            The trail
          </H>
          <div style={{ display: "grid", gap: 8 }}>
            {trail.map((e) => (
              <div key={e.id} style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: 14, alignItems: "center", padding: "13px 18px", borderRadius: "var(--r-sm)", background: "var(--color-surface)" }}>
                <Chip>{e.kind}</Chip>
                <span style={{ display: "grid", gap: 3, minWidth: 0 }}>
                  <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    {/* ⛔ ROUND 29 · N4 · `noLink` WAS A LEFTOVER HERE. *The six
                        `noLink` sites the row defends exist because they sit
                        inside another anchor — this row is a plain `div` inside
                        none, so the flag bought nothing and cost every person on
                        the trail their door.* **Driven: 78 of 78 faces on
                        `/societies` led nowhere.** */}
                    <MemberName handle={e.actor} size={13} squareSize={18} />
                    <span style={{ color: "var(--color-ink-3)", fontSize: 11.5 }}>→</span>
                    <MemberName handle={e.subject} size={13} squareSize={18} />
                    <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>in {SOCIETIES.find((s) => s.id === e.scope)?.name ?? e.scope}</span>
                  </span>
                  <span style={{ fontSize: 13, color: "var(--color-ink-3)" }}>{e.detail}</span>
                </span>
                <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{date(e.at)}</span>
              </div>
            ))}
          </div>
        </section>

        {directory.length > 0 && (
          <section id="open" style={{ display: "grid", gap: 14, scrollMarginTop: 76 }}>
            <H level={2} >In the directory</H>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(304px, 1fr))", gap: 14 }}>
              {directory.map((s, i) => (
                <div key={s.id} className="arrive" style={{ ["--delay" as string]: `${Math.min(i * 40, 220)}ms` }}>
                  <SocietyCard s={view(s, myIds)} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
      <style>{`@media (max-width: 1000px) { .soc-grid { grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </Shell>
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
