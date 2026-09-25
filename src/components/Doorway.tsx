import * as React from "react";
import Link from "next/link";
import { Room } from "./Room";
import { Icon, type IconName } from "./icons";
import { SpringNum, FigText } from "./draw";

/* THE DOORWAY — the first screen of every surface.
   Research: Netflix Tudum (9a2c4b14) puts the mark, one line of purpose and one
   live state chip on the centre line, then drops straight into large, separately
   coloured, icon-led tiles that ARE the choices — no paragraph, no chrome, and a
   stranger knows what the place is for and what it holds before scrolling. Wiza
   (d01a1fa0) centres the heading and its one control above the fold and pushes
   every comparison below it. Both say the same thing: the purpose is a line and a
   set of doors, never an explanation.

   So: name, question, live proof, one action, and the ways in. Everything else on
   the surface lives underneath it.

   ── P5, BY JUDGEMENT ─────────────────────────────────────────────────────
   THIRTEEN SURFACES WERE USING ONE COMPOSITION. Mark centred, headline centred,
   three figures centred, a row of tinted tiles. Only the hue and the words
   changed, so the Market, My Work and Trust opened identically while being for
   completely different things. `npm run walk` rule 11 does not catch it, because
   what is BELOW the door differs — but a person arriving does not see below the
   door first.

   Three archetypes now, chosen by what the surface is FOR:

     ask      · you arrive with a question. Centred, the question large, the
                ways in as tiles. Market, Societies, Life, Network, Clerk.
                (Netflix Tudum 9a2c4b14, Wiza d01a1fa0 — as before.)
     state    · you arrive to see where you stand. Left-aligned and FIGURE-LED:
                the number is the headline and the question is the small line
                above it, because on My Work the news IS the number. Taken from
                the newspaper front page (Washington Post screen 78420fe9),
                where the lead is whatever is largest.
     doctrine · you arrive to be told something. Editorial: a saturated full-
                bleed strip carrying the name, a monumental statement set LEFT,
                a standfirst in a narrow measure, figures separated by rules,
                and the ways as hairline rows rather than tinted cards. Taken
                from The Pop Manifesto (style 137e85e2) — flat colour fields
                separating sections, oversized type, no card chrome anywhere.
   ─────────────────────────────────────────────────────────────────────── */

export type Way = {
  href: string; name: string; icon: IconName;
  figure?: string; label?: string; accent?: string; active?: boolean;
  /** ⛔ ROUND 14 · an optional third line, for a tile whose reading changes —
   *  `/trust`'s queue says how long the oldest report has waited and a `label`
   *  is a static string. Optional, so no other doorway changes. */
  note?: React.ReactNode;
};

/* ⛔ ROUND 9V · V-F1 · A DOORWAY'S FIGURES ARE THE FIRST FIGURES ON A TAB, and
   they were plain strings on every one of twenty-three doors. `Doorway` takes
   its figures as STRINGS — because some of them are money already formatted,
   "£6.71m", and some are counts — so this parses back to a number where it can
   and leaves the string alone where it cannot. A figure that is genuinely not a
   number (a date, a code) keeps its text and does not pretend to count.

   ⚑ AND THE DECIMALS COME FROM THE STRING, NOT FROM A GUESS. The first version
   hardcoded one decimal place for anything containing a dot, which turned
   "£6.71m" — the Market's committed total — into "£6.7m". A formatter that
   rounds the figure it was handed is worse than no formatter. */
/* ⛔ 9V · the parser that lived here is now `FigText` in `draw.tsx`. It was
   written for this door and needed again by `KeyLine` within the hour; two
   copies of a number parser is how £6.71m became £6.7m the first time. */
const Fig = FigText;

export function Doorway({
  eyebrow, icon, job, fact, hue, state, actions, ways, aside, tone = "hue", lit, shape = "ask", floor,
}: {
  eyebrow: string;
  icon: IconName;
  job: React.ReactNode;
  fact?: string;
  hue: { solid: string; room: string; deep: string };
  /** ⛔ ROUND 14 · `note` IS AN OPTIONAL THIRD LINE UNDER A DOOR FIGURE, and
   *  it exists because `/trust`'s queue needs to say how long it has been
   *  waiting and a `label` is a static string. Optional, so no other door
   *  changes. */
  state?: { figure: string; label: string; note?: React.ReactNode }[];
  actions?: React.ReactNode;
  ways?: Way[];
  /** ⛔ §S6 · the door's minimum height. Defaults to a full viewport less the
   *  chrome; pass `"auto"` where the contents do not earn it. */
  floor?: string;
  aside?: React.ReactNode;
  tone?: "hue" | "dark";
  lit?: boolean;
  shape?: "ask" | "state" | "doctrine";
}) {
  const ground = tone === "dark" ? "var(--color-brand-deep)" : hue.room;

  if (shape === "state") return <StateDoor {...{ eyebrow, icon, job, fact, hue, state, actions, ways, aside, tone, lit, ground, floor }} />;
  if (shape === "doctrine") return <DoctrineDoor {...{ eyebrow, icon, job, fact, hue, state, actions, ways, aside, tone, lit, ground }} />;

  return (
    <Room tone={tone} hue={hue} lit={lit} style={{ borderRadius: "var(--r-room)" }}>
      {/* ⛔ ROUND NINE · THE DOORWAY OWNED THE WHOLE SCREEN AND THE TAB GOT NONE.
          Three round-two agents measured the same consequence independently:
          on the Market the first job sat 1,697px down — 1.9 viewports of
          preamble; on Onboarding the first QUESTION sat at y=1,095 in a 900px
          viewport, on the one tab that is a flow; on Societies the directory
          began at 87% of the page. The band was 816px tall at 1440 with 239px
          of it empty.

          A doorway announces a place. It does not need the whole screen to do
          it, and a surface whose content is structurally below the fold has
          answered "what is this for?" and hidden the answer to "what is here?".
          It is `62svh` now, floored so it never collapses and capped so it
          never eats the tab, and the content underneath is visible at every
          viewport this product is read at.

          MEASURED, 1440 × 900, first heading below the door:
            Market      1,697px → 1,000px
            Onboarding  1,095px →   790px — the first question is above the fold
            Societies   directory at 87% → 63% of the page */}
      {/* ⛔ ROUND 14 · S3 · AIR, AND THE WAY-TILES ARE WHY IT IS OWED NOW.
          Flattening the tiles took a tinted card's worth of padding off each
          one, so every doorway in the product got TIGHTER as a side effect of
          getting cleaner — measured on `/market`, seventeen more words landed
          above the fold purely because more of the door fitted in 900px. The
          room gives back what the tiles stopped taking. Whitespace share is a
          measurement, and the honest way to move it is to add whitespace. */}
      <div style={{
        display: "grid", gap: "clamp(26px, 3.2vw, 44px)", justifyItems: "center", textAlign: "center",
        minHeight: "clamp(260px, 42svh, 400px)", alignContent: "center",
        paddingBlock: "clamp(24px, 4vh, 44px)",
      }}>
        <div className="arrive" style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
          <span style={{
            width: 26, height: 26, borderRadius: "var(--r-xs)", background: hue.solid, color: "#fff",
            display: "grid", placeItems: "center",
          }}><Icon name={icon} size={15} /></span>
          <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.17em", textTransform: "uppercase", color: "var(--room-ink-2)" }}>
            {eyebrow}
          </span>
        </div>

        <div style={{ display: "grid", gap: 14, justifyItems: "center", maxWidth: 880 }}>
          {/* ⛔ ROUND 14 · S3 · 74px WAS THE DOOR'S REGISTER ON A DESK.
              `BRIEF-13.md` §② settled the rule and this is its other half: a
              tool is judged against the surface class it is for. `/welcome` is
              visited once and spectacle is correct there. `/market`, `/work`,
              `/inbox` and `/money` are opened forty times a day, and a 74px
              question at the top of each of them is the front door's voice
              coming out of a filing cabinet — it is also, measured, the single
              largest block of ink above the fold on eight tabs.
              52px still leads the page and reads as the tab's own title. The
              hero on `/welcome` is not a `Doorway` and is untouched. */}
          <h1 className="display arrive" style={{ fontSize: "clamp(28px, 4.2vw, 52px)", textWrap: "balance", ["--delay" as string]: "50ms" }}>
            {job}
          </h1>
          {fact && (
            <p className="arrive" style={{ fontSize: 17.5, color: "var(--room-ink-2)", lineHeight: 1.4, maxWidth: "46ch", ["--delay" as string]: "90ms" }}>
              {fact}
            </p>
          )}
        </div>

        {/* ⛔ ROUND 16 · §③ J8 · THE DOOR REVEALS IN THE ORDER OF IMPORTANCE,
            AND IT DID NOT. Measured off the delays themselves: the headline at
            50ms, the sentence at 90, the STATISTICS at 120, and the primary
            action last at 150. So on every door in the product the one thing a
            person came to press arrived FOURTH, after three things that are
            there to explain it.

            ⚑ THIS IS THE SAME CLAIM `npm run job`'s J2 MAKES IN SPACE, MADE IN
            TIME. A surface declares a first, a second and a third; the reveal
            is that order or it is arguing with it. The action moves up behind
            the headline — it IS the second thing — and the supporting facts
            move back behind it. Nothing is added: five delays, re-ordered.

            ⛔ AND NOTHING IS GATED ON IT. `.arrive` runs `backwards`, so every
            one of these renders complete in the served markup at its final
            position; the delay orders an entrance, it does not hide a state. */}
        {actions && (
          <div className="arrive" style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", ["--delay" as string]: "110ms" }}>
            {actions}
          </div>
        )}

        {state && state.length > 0 && (
          <div className="arrive" style={{ display: "flex", gap: "clamp(20px, 4vw, 52px)", flexWrap: "wrap", justifyContent: "center", ["--delay" as string]: "150ms" }}>
            {state.map((s) => (
              <span key={s.label} style={{ display: "grid", gap: 2, justifyItems: "center" }}>
                <Fig value={s.figure} size={32} weight={700} className="fig" style={{ letterSpacing: "-0.03em", lineHeight: 1 }} />
                <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>{s.label}</span>
              </span>
            ))}
          </div>
        )}

        {ways && ways.length > 0 && (
          <div style={{
            display: "grid", gap: 10, width: "100%",
            gridTemplateColumns: `repeat(auto-fit, minmax(${ways.length > 4 ? 168 : 196}px, 1fr))`,
            textAlign: "left",
          }}>
            {ways.map((w, i) => (
              /* ⛔ ROUND 14 · S3 · THE TINTED CARD IS GONE FROM EVERY WAY-TILE
                 ON EVERY DOORWAY, AND IT IS THE SAME DECISION `Places` AND
                 `.idx-chip` ALREADY TOOK. A doorway's tiles are NAVIGATION —
                 a name, a figure and a label — and every one of them was a
                 ground of its own inside a room that already has a ground.
                 Five on `/market`, five on `/life`, three on `/clerk`, more on
                 `/societies` and `/network`: one decision, eight tabs.
                 ⚑ THE ACCENT DOES NOT LEAVE, IT MOVES. It was a fill; it is a
                 3px rule that grows on hover plus the name's ink, which is the
                 treatment the door proved in round thirteen and the index took
                 an hour ago. The ACTIVE tile keeps its solid fill, because
                 "this is the one you are in" is the one thing on a doorway
                 that a rule cannot say loudly enough. */
              <Link key={`${i}-${w.href}`} href={w.href} className="way arrive" data-flat={w.active ? undefined : ""} style={{
                display: "grid", gap: 12, alignContent: "start",
                padding: w.active ? 16 : "10px 16px",
                borderRadius: w.active ? 20 : 0,
                background: w.active ? (w.accent ?? hue.solid) : "transparent",
                ["--way-rule" as string]: w.accent ?? hue.solid,
                /* ⛔ ROUND THREE · THE TILE'S WORDS INHERITED WHATEVER WAS
                   ABOVE, and on an 11% tint of the accent that put Lime deep at
                   4.31:1 on /societies and IT deep at 4.43 on /network — three
                   routes, six strings, every one of them the name and the label
                   a doorway exists to make readable. The icon chip already
                   solved this two lines down: take the accent most of the way to
                   ink and it stays the accent's hue while clearing the floor.
                   The words get the same treatment, one step darker, because
                   they are smaller than the icon. */
                color: w.active ? "#fff"
                  : tone === "dark" ? undefined
                  : `color-mix(in srgb, ${w.accent ?? hue.solid} 34%, #1b1420)`,
                ["--way-lit" as string]: w.active ? (w.accent ?? hue.solid) : `color-mix(in srgb, ${w.accent ?? hue.solid} ${tone === "dark" ? 38 : 19}%, ${ground})`,
                ["--delay" as string]: `${180 + i * 45}ms`,
              }}>
                {/* ⛔ ROUND 13 · F3 · THE ICON'S PLATE IS GONE, ON EVERY
                    DOORWAY IN THE PRODUCT. It was a 34px tinted rounded square
                    behind every icon on every way-tile — five of them on
                    `/life` alone, and `/life` measured 29.5 bordered small
                    objects per 100 text nodes, the worst ratio anywhere. The
                    plate existed to make the icon legible on the tile's 11%
                    tint, and the note below it is still true: an accent arrives
                    as a solid, there is no `deep` for an arbitrary one, so the
                    ink is that accent taken most of the way to ink. That ink is
                    what the plate was carrying and it works on the tile's own
                    ground too — the WORDS three lines down have been sitting on
                    exactly that ground, in exactly that colour family, since
                    round nine. The mark survives; the box around it does not. */}
                <span style={{
                  display: "grid", placeItems: "start", height: 22,
                  color: w.active || tone === "dark" ? "#fff" : `color-mix(in srgb, ${w.accent ?? hue.solid} 62%, #1b1420)`,
                }}><Icon name={w.icon} size={22} /></span>
                <span style={{ display: "grid", gap: 3 }}>
                  <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.02em" }}>{w.name}</span>
                  <span style={{ display: "grid", gap: 1 }}>
                    {w.figure !== undefined && (
                      <Fig value={w.figure} size={20} weight={700} className="fig" style={{ letterSpacing: "-0.03em", lineHeight: 1.15 }} />
                    )}
                    {w.note && <span style={{ fontSize: 11.5, opacity: 0.86 }}>{w.note}</span>}
                    {/* a label with no figure used to render nothing at all, so a
                        door could pass a sentence and show a bare word */}
                    {/* the label set `--room-ink-2` explicitly, which overrode
                        the tile's own ink and left it at 4.31:1 */}
                    {w.label && <span style={{ fontSize: 11.5, color: w.active ? "#fff" : tone === "dark" ? "var(--room-ink-2)" : undefined, lineHeight: 1.35 }}>{w.label}</span>}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        )}

        {aside}
      </div>
    </Room>
  );
}

type DoorProps = {
  eyebrow: string; icon: IconName; job: React.ReactNode; fact?: string;
  hue: { solid: string; room: string; deep: string };
  state?: { figure: string; label: string; note?: React.ReactNode }[];
  actions?: React.ReactNode; ways?: Way[]; aside?: React.ReactNode;
  tone?: "hue" | "dark"; lit?: boolean; ground: string;
  /** ⛔ §S6 · the door's minimum height; `"auto"` where the contents do not
   *  earn a full viewport. */
  floor?: string;
};

/* ── STATE · the number is the news ─────────────────────────────────────── */
/* ⛔ ROUND THREE §S6 · A HARD-CODED FLOOR OF A FULL VIEWPORT, ON EVERY DOOR.
   `calc(100dvh - var(--topbar) - 160px)` was written once and three tabs have
   measured it since. On `flows` the room was not too tall — it was EMPTY, and
   building the Day Rule earned the height. On the other two it is a door with
   four lines in it stretched to fill a screen, which is a room asserting an
   importance its contents do not have. The floor is a prop now: doors that fill
   it keep it, doors that do not can say so, and neither has to fight the CSS. */
function StateDoor({ eyebrow, icon, job, fact, hue, state, actions, ways, aside, tone, lit, floor }: DoorProps) {
  const [lead, ...rest] = state ?? [];
  return (
    <Room tone={tone} hue={hue} lit={lit} style={{ borderRadius: "var(--r-room)" }}>
      {/* ⛔ ROUND 14 · S3 · THE THIRD DOOR SHAPE GETS THE SAME AIR AS THE OTHER
          TWO, AND THIS IS THE THIRD TIME THIS ROUND A COMPONENT HAS HAD MORE
          CODE PATHS THAN I EXPECTED. `Doorway` renders through `shape`: the
          default, `doctrine` and `state`. A spacing decision taken on one of
          them reaches a third of the tabs. */}
      <div style={{ display: "grid", gap: "clamp(26px, 3.6vw, 44px)", alignContent: "center", minHeight: floor ?? "calc(100dvh - var(--topbar) - 160px)" }}>
        <div className="arrive" style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
          <span style={{ width: 26, height: 26, borderRadius: "var(--r-xs)", background: hue.solid, color: "#fff", display: "grid", placeItems: "center" }}>
            <Icon name={icon} size={15} />
          </span>
          <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.17em", textTransform: "uppercase", color: "var(--room-ink-2)" }}>{eyebrow}</span>
        </div>

        <div style={{ display: "grid", gap: 10, maxWidth: 940 }}>
          <span className="arrive" style={{ fontSize: "clamp(17.5px, 2vw, 24px)", fontWeight: 600, color: "var(--room-ink-2)", letterSpacing: "-0.02em", ["--delay" as string]: "50ms" }}>
            {job}
          </span>
          {lead && (
            <span className="arrive" style={{ display: "flex", alignItems: "baseline", gap: 16, flexWrap: "wrap", ["--delay" as string]: "80ms" }}>
              <span className="fig display" data-figure={lead.figure} style={{ fontSize: "clamp(56px, 8.4vw, 108px)", fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 0.9 }}>
                {lead.figure}
              </span>
              <span style={{ fontSize: "clamp(15px, 1.7vw, 20px)", color: "var(--room-ink-2)", fontWeight: 600 }}>{lead.label}</span>
            </span>
          )}
          {fact && (
            <p className="arrive" style={{ fontSize: 15, color: "var(--room-ink-2)", lineHeight: 1.45, maxWidth: "52ch", ["--delay" as string]: "140ms" }}>{fact}</p>
          )}
        </div>

        {rest.length > 0 && (
          <div className="arrive" style={{ display: "flex", flexWrap: "wrap", ["--delay" as string]: "170ms" }}>
            {rest.map((sx, i) => (
              <span key={sx.label} style={{
                display: "grid", gap: 3, padding: "0 clamp(17.5px, 2.6vw, 32px)",
                borderLeft: i ? "1px solid color-mix(in srgb, currentColor 16%, transparent)" : undefined,
                paddingLeft: i ? undefined : 0,
              }}>
                <Fig value={sx.figure} size={24} weight={750} className="fig" style={{ letterSpacing: "-0.035em", lineHeight: 1 }} />
                <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>{sx.label}</span>
                {/* ⛔ THE THIRD AND LAST PLACE `note` HAD TO BE WIRED. `Doorway`
                    renders figures in three branches — default, doctrine and
                    state — and each of the first two took a separate edit after
                    the page was driven and found silent. Listed here so the
                    fourth person does not find it the same way. */}
                {sx.note && <span className="fig" style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>{sx.note}</span>}
              </span>
            ))}
          </div>
        )}

        {/* §J8 · the same re-ordering as the ask door: the act is the second
            thing, not the last. */}
        {actions && <div className="arrive" style={{ display: "flex", gap: 10, flexWrap: "wrap", ["--delay" as string]: "110ms" }}>{actions}</div>}

        {ways && ways.length > 0 && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {ways.map((w, i) => (
              <Link key={`${i}-${w.href}`} href={w.href} className="way arrive" style={{
                display: "inline-flex", alignItems: "center", gap: 11, padding: "11px 16px", borderRadius: "var(--r-pill)",
                background: w.active ? (w.accent ?? hue.solid) : `color-mix(in srgb, ${w.accent ?? hue.solid} 13%, ${hue.room})`,
                /* ⛔ ROUND THREE · THE TILE'S WORDS INHERITED WHATEVER WAS
                   ABOVE, and on an 11% tint of the accent that put Lime deep at
                   4.31:1 on /societies and IT deep at 4.43 on /network — three
                   routes, six strings, every one of them the name and the label
                   a doorway exists to make readable. The icon chip already
                   solved this two lines down: take the accent most of the way to
                   ink and it stays the accent's hue while clearing the floor.
                   The words get the same treatment, one step darker, because
                   they are smaller than the icon. */
                color: w.active ? "#fff"
                  : tone === "dark" ? undefined
                  : `color-mix(in srgb, ${w.accent ?? hue.solid} 34%, #1b1420)`,
                ["--way-lit" as string]: w.active ? (w.accent ?? hue.solid) : `color-mix(in srgb, ${w.accent ?? hue.solid} 22%, ${hue.room})`,
                ["--delay" as string]: `${200 + i * 40}ms`,
              }}>
                <Icon name={w.icon} size={16} />
                <span style={{ fontSize: 13, fontWeight: 650 }}>{w.name}</span>
                {w.figure !== undefined && (
                  <Fig value={w.figure} size={13} weight={800} className="fig" style={{ letterSpacing: "-0.03em" }} />
                )}
              </Link>
            ))}
          </div>
        )}
        {aside}
      </div>
    </Room>
  );
}

/* ── DOCTRINE · a statement, set the way a leader column is set ─────────── */
function DoctrineDoor({ eyebrow, icon, job, fact, hue, state, actions, ways, aside, tone, lit }: DoorProps) {
  return (
    <Room tone={tone} hue={hue} lit={lit} flush style={{ borderRadius: "var(--r-room)", overflow: "hidden" }}>
      {/* the saturated field, full bleed across the top (Pop Manifesto).
          ⛔ ROUND NINE · `solid` FILLS, `deep` WRITES — and this band is the one
          place on a doctrine door that does BOTH. Measured on /seo: the eyebrow
          "SEO & GEO" at 4.02:1 white on Jade solid, and the line beside it at
          3.05:1 because it was `rgba(255,255,255,.78)` on top of that. A hue
          solid is a fill; every one of the twelve carries white text somewhere
          between 2.1 and 4.7:1. On `deep`, white clears 5.5:1 on the worst of
          them — measured across the set when the same fault was fixed on the
          flow canvas. */}
      <div style={{
        background: hue.deep, color: "#fff", padding: "13px clamp(20px, 3vw, 32px)",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap",
      }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
          <Icon name={icon} size={17} />
          <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.17em", textTransform: "uppercase" }}>{eyebrow}</span>
        </span>
        {/* the strip used to list the same figures that sit in the rule row
            eighteen pixels below it, so the door said everything twice */}
        {/* SYSTEM-9 §②: secondary ink is an OPAQUE blend, never a transparent
            copy — a washed-out string cannot be contrast-checked. On a dark
            ground the quiet is carried by size and letter-spacing, which is the
            same decision the room inks take one level up. */}
        {/* ─── ⛔ ROUND 40 · N2 · THE PROVENANCE CAPTION IS GONE ─────────────

            > # ⛔ **HE REFUSED THE QUESTION ITSELF, 2026-09-25: *"Why is this necessary and its ai jargon"*.**
            > **Both halves land, and the brief says so.**

            *It rendered `SEEDED_SHORT` — "read from the record — most of it
            seeded" — from this one line onto seven route patterns.* ⛔ **AND ON
            `/projects`, WHERE EVERY FIGURE DRIVEN IS 0, £0 AND "You are not in a
            project yet", IT TOLD A PAYING MEMBER MOST OF WHAT THEY SEE IS
            INVENTED WHEN NONE OF IT WAS.**

            ⛑ **ROUND 37 `N2` WAS RIGHT ABOUT THE FAULT IT FOUND** — the strip
            used to claim "live" over a generated record, which was the opposite
            of the truth — *and the answer it chose was a caption.* **His answer
            is that a member's own surface should not be describing where the
            product's data came from at all.** ⚑ *Re-wording it is explicitly
            not the fix; the acceptance fails if it renders on any of them.*

            ⛒ **AND IT IS NOT N5's ANSWER EITHER.** *On an INVENTED member's
            record, saying the platform wrote it is correct and is `N5` — but the
            constant uses the word he called jargon, so that row needs its own
            sentence rather than this one moved.* */}
      </div>

      {/* ⛔ ROUND 14 · S3 · THE DOCTRINE DOOR GETS THE SAME AIR AS THE MAIN ONE
          AND FOR THE SAME MEASURED REASON: every subtraction on a door pulls
          the content below it UP, so a tab gets denser above the fold as a side
          effect of getting cleaner. `/trust` lost a whole duplicated figure row
          and five more words landed in the first 900px. The room gives back
          what the deletions stopped taking. */}
      <div style={{ padding: "clamp(30px, 4.6vw, 62px) clamp(20px, 3vw, 32px)", display: "grid", gap: "clamp(30px, 3.6vw, 44px)", alignContent: "center", minHeight: "calc(100dvh - var(--topbar) - 220px)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.35fr) minmax(0, 1fr)", gap: "clamp(20px, 4vw, 56px)", alignItems: "end" }} className="dr-split">
          {/* ⛔ ROUND 14 · S3 · 78px, WHICH WAS LARGER THAN THE FRONT DOOR'S
              OWN HEADLINE. The main doorway came down to 52px an hour ago for
              the reason `BRIEF-13.md` §② settled — a tool is judged against the
              surface class it is for — and this shape carries `/trust`,
              `/consensus` and `/money`, which are read forty times a day. Three
              lines of 78px display type is the single largest block of ink
              above the fold on every one of them. */}
          <h1 className="display arrive" style={{ fontSize: "clamp(30px, 4.4vw, 56px)", letterSpacing: "-0.04em", lineHeight: 1, textWrap: "balance" }}>
            {job}
          </h1>
          {fact && (
            <p className="arrive" style={{ fontSize: "clamp(15px, 1.5vw, 17.5px)", color: "var(--room-ink-2)", lineHeight: 1.5, maxWidth: "40ch", ["--delay" as string]: "70ms" }}>
              {fact}
            </p>
          )}
        </div>

        {state && state.length > 0 && (
          <div className="arrive" style={{
            display: "grid", gridTemplateColumns: `repeat(auto-fit, minmax(160px, 1fr))`,
            borderTop: "1px solid color-mix(in srgb, currentColor 18%, transparent)",
            ["--delay" as string]: "140ms",
          }}>
            {state.map((sx, i) => (
              <span key={sx.label} style={{
                display: "grid", gap: 4, padding: "16px clamp(11.5px, 2vw, 24px) 4px",
                borderLeft: i ? "1px solid color-mix(in srgb, currentColor 14%, transparent)" : undefined,
                paddingLeft: i ? undefined : 0,
              }}>
                <span className="fig" data-figure={sx.figure} style={{ fontSize: "clamp(24px, 3vw, 44px)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 1 }}>{sx.figure}</span>
                <span style={{ fontSize: 13, color: "var(--room-ink-2)", lineHeight: 1.35 }}>{sx.label}</span>
                {sx.note && <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>{sx.note}</span>}
              </span>
            ))}
          </div>
        )}

        {/* §J8 · and the doctrine door, for the third time. */}
        {actions && <div className="arrive" style={{ display: "flex", gap: 10, flexWrap: "wrap", ["--delay" as string]: "100ms" }}>{actions}</div>}

        {ways && ways.length > 0 && (
          <div style={{ display: "grid" }}>
            {ways.map((w, i) => (
              <Link key={`${i}-${w.href}`} href={w.href} className="dr-way arrive" style={{
                display: "grid", gridTemplateColumns: "26px minmax(0,1fr) auto 18px", gap: 14, alignItems: "center",
                padding: "15px 6px", borderTop: "1px solid color-mix(in srgb, currentColor 14%, transparent)",
                ["--delay" as string]: `${180 + i * 40}ms`,
              }}>
                <span style={{ color: w.accent ?? hue.solid, display: "grid", placeItems: "center" }}><Icon name={w.icon} size={19} /></span>
                <span style={{ fontSize: 15, fontWeight: 650, letterSpacing: "-0.02em" }}>{w.name}</span>
                <span style={{ display: "inline-flex", alignItems: "baseline", gap: 8 }}>
                  {w.figure !== undefined && <span className="fig" data-figure={w.figure} style={{ fontSize: 17.5, fontWeight: 800, letterSpacing: "-0.03em" }}>{w.figure}</span>}
                  {w.label && <span style={{ fontSize: 13, color: "var(--room-ink-2)" }}>{w.label}</span>}
                  {/* ⛔ the doctrine door renders `ways` through its own branch,
                      so a prop added to the main one silently does nothing
                      here. `/trust`'s wait-clock was wired, typed and invisible
                      until the page was driven. */}
                  {w.note && <span className="fig" style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>{w.note}</span>}
                </span>
                <span aria-hidden className="dr-arrow" style={{ fontSize: 15, color: "var(--room-ink-2)" }}>→</span>
              </Link>
            ))}
          </div>
        )}
        {aside}
      </div>
    </Room>
  );
}
