import Link from "next/link";
import { Shell } from "@/components/Shell";
import { SplitLines } from "@/components/SplitLines";
import { TheClose } from "@/components/TheClose";
import { closes } from "@/lib/house";
import { Room, Shelf, Tile } from "@/components/Room";
import { SpringNum, Dial, StackBar, Deplete, Area, Columns, Reveal, Stagger, StaggerItem } from "@/components/draw";
import { Label, Btn, Chip, H, StateMark, DomainMark } from "@/components/prim";
import { SURFACES, JOBS, TOTAL_OBJECTIVES } from "@/lib/surfaces";
import { SURFACE_STATUS } from "@/lib/manifest";
import { atlas } from "@/lib/atlas";
import { SURFACE_HUE, DOMAIN_HUE, STATE_HUE, STATE_MEANS, inkOn } from "@/lib/palette";
import { BRICKS, ME, MEMBER_BY_HANDLE, ACTIVE } from "@/lib/seed";
import { NOW, DAY, DOMAIN_BY_ID, DOMAINS } from "@/lib/taxonomy";
import { standingOf } from "@/lib/standing";
import { edges } from "@/lib/network";
/* ⛔ ROUND THREE ⑨ · TEN DEAD IMPORTS. `Seal`, `MemberName`, `Panel`,
   `Icon`, `IconName`, `VENTURES`, `SOCIETIES`, `priceReference` and `date` were
   imported and referenced zero times in the body — each one a module pulled into
   the bundle of the founder's own index for nothing. (`NOW` was on that list and
   is not any more: the overdue count below reads it, which is the right way to
   answer a dead import — use it or delete it, never leave it.) */
import { settledSeries } from "@/lib/consensus";
import { visibleBricks } from "@/lib/market";
import { totalGbp, until, money } from "@/lib/fmt";
import { BRICK_STATES, type BrickState } from "@/lib/types";

const mfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

export const dynamic = "force-dynamic";

/* Routes no objective asked for. INVENTED.md says why each exists. */
const EXTRA = [
  /* ⛔ ROUND THREE · THIS DESCRIBED A MECHANISM THAT DOES NOT EXIST. "The bricks
     assemble into the mark as you scroll" — there is no such animation on
     /welcome and there never was. The index is the founder's only window onto
     this build, so a line in it that describes something the product does not do
     is the most expensive kind of wrong. It says what the page actually is. */
  /* ⛔ ROUND 14 · THIS DESCRIPTION WENT FALSE WHEN ROUND THIRTEEN DELETED WHAT
     IT DESCRIBED. It read "…and the eight newest open jobs with the test each
     one must pass" — that table came off the door, because it was the door
     justifying itself with jobs. The index is the founder's only window and a
     line in it describing something the product does not do is the most
     expensive kind of wrong; round three wrote that sentence about this exact
     entry, and the entry went stale again the moment the door changed. 36 words
     to 18, and true. */
  { href: "/welcome", name: "The front face", n: "1 page", d: "What a stranger sees: the twelve fields as a board, what has settled as a strip, and the twenty places named." },
  { href: "/market/cut", name: "The Market's lenses", n: "9 pages", d: "Each a question somebody arrives with, including jobs cut after nobody took them." },
  { href: "/money/owed", name: "Money's four positions", n: "7 pages", d: "Owed, owing, held and settled, each with the jobs behind the figure." },
  { href: "/consensus/prices", name: "The Consensus layers", n: "3 pages", d: "What a field pays, the views you keep, and where the record runs out." },
  { href: "/record/bea/followers", name: "Followers and following", n: "2 pages per person", d: "Who follows somebody, ordered by standing, and who they follow." },
];

const LOOP: { state: BrickState; who: string }[] = [
  { state: "open", who: "Anyone can take it" },
  { state: "held", who: "One person now owns the clock" },
  { state: "delivered", who: "They say it is done" },
  { state: "verified", who: "Somebody who is not them agrees" },
  { state: "settled", who: "The money moves" },
];

export default function Home() {
  const s = standingOf(ME);
  const mine = BRICKS.filter((b) => b.holder === ME && ["held", "delivered", "disputed"].includes(b.state))
    .sort((a, z) => a.deadline - z.deadline);
  /* ⛔ ROUND THREE ③ · THE INDEX AND THE MARKET COUNTED DIFFERENT THINGS AND
     BOTH CALLED IT "OPEN". `/` read `BRICKS` raw and said 75; `/market` reads
     `visibleBricks()` — public, plus the rooms you are in, plus your own — and
     said 70. Five apart, on two routes one click from each other, and neither
     carried a denominator to explain the gap. The index is a signed-in surface,
     so it reads what the member can actually see, which is the same function the
     Market reads. The number is now the same number.
     ⛔ NEW-7 · and `[...open]`, because `Array.prototype.sort` MUTATES: `open`
     was re-ordered by `opens` before `byDomain` read it three lines later. Only
     counts are taken today so nothing is visibly wrong — it is a latent fault
     sitting under a line that will eventually take a `slice`. */
  /* the same definition the rail badge uses, read once: everything you hold
     that has not finished */
  const heldByMe = BRICKS.filter((b) => b.holder === ME && !["settled", "returned", "expired"].includes(b.state)).length;
  const overdue = BRICKS.filter((b) => b.holder === ME && ["held", "delivered"].includes(b.state) && b.deadline < NOW).length;
  /* delivered by you and not yet settled — the member's own money, which is the
     figure `/work` opens on and the index never carried */
  const owedToMe = BRICKS.filter((b) => b.holder === ME && ["delivered", "verified"].includes(b.state))
    .reduce((t, b) => t + totalGbp(b.consideration), 0);
  const open = visibleBricks().filter((b) => b.state === "open");
  const openNow = [...open].sort((a, z) => z.opens - a.opens).slice(0, 10);
  const settled = BRICKS.filter((b) => b.state === "settled");
  const settledValue = settled.reduce((t, b) => t + totalGbp(b.consideration), 0);
  const withRecord = ACTIVE.filter((m) => standingOf(m.handle).delivered > 0).length;
  const series = settledSeries(null, 24);

  /* ⛔ ROUND THREE NEW-1 · A BAR HEADED "EVERY JOB ON PANTARA" THAT WAS NOT
     EVERY JOB, CARRIED NO TOTAL, AND PAINTED TWO OF ITS FIVE SEGMENTS IN THE
     SAME HEX.
     `STATE_HUE` defines EIGHT states; this hardcoded five, so `disputed`,
     `expired` and `returned` were absent from a bar whose heading is the word
     *every*. It printed `Open 75 · Held 36 · Delivered 18 · Both ticked 323 ·
     Settled 925` and never printed the sum — while Money's own round-two
     invention was the rule that a panel itemising a figure prints its own sum
     out loud, applied there and not to the identical fault one route away.
     ⛔ AND `STATE_HUE.verified.solid` AND `STATE_HUE.settled.solid` ARE BOTH
     `#12b76a`: 1,248 of 1,377 — 90.6% of the bar — was one colour in two pieces
     separated by a 1.5px gap. The legend distinguished them; the graphic did
     not. Confirm green means both parties ticked, and settled means the money
     moved after that, so the two are a sequence and the second is drawn in the
     hue's own `deep` — darker, the same colour family, and a boundary you can
     see. */
  const byState = BRICK_STATES.map((st) => ({
    label: STATE_HUE[st].label,
    value: BRICKS.filter((b) => b.state === st).length,
    hue: st === "settled" ? STATE_HUE[st].deep : STATE_HUE[st].solid,
  }));
  const allJobs = byState.reduce((t, x) => t + x.value, 0);

  /* ⛔ ROUND ELEVEN · FB2 · THE SAME TWELVE FIELD CODES ARE LINKS ON THE
     MARKET, and on the index they were a dead picture. Every bar is the door
     its own label already names. */
  const byDomain = DOMAINS.map((d) => ({
    label: d.id,
    value: open.filter((b) => b.domain === d.id).length,
    hue: DOMAIN_HUE[d.id].solid,
    href: `/market?d=${d.id}`,
  })).sort((a, z) => z.value - a.value);

  /* ⛔ ROUND 18 · S5 · one live fact per place, from the one file that defines
     them. Keyed here so the map does not walk a twenty-row array per chip. */
  const live = Object.fromEntries(atlas().map((a) => [a.slug, a]));
  const built = SURFACES.filter((x) => SURFACE_STATUS[x.slug].status === "built").length;
  const partial = SURFACES.filter((x) => SURFACE_STATUS[x.slug].status === "partial").length;

  return (
    <Shell title="Home" wide>
      <div style={{ display: "grid", gap: "var(--room-y)", paddingTop: 6 }}>

        {/* ── The hero room ─────────────────────────────────────────────── */}
        <Room tone="dark" lit style={{ borderRadius: "var(--r-room)" }}>
          <div style={{ display: "grid", gap: 34 }}>
            <div style={{ display: "grid", gap: 22, maxWidth: 1180 }}>
              {/* ⛔ ROUND THREE NEW-3 · THE TYPE HIERARCHY WAS EXACTLY INVERTED.
                  Measured at 1440: the `h1` at 90px read "Say what you want.
                  Take what you want. Achieve anything you want." and the
                  paragraph under it at 15px read "Every job carries a price, a
                  deadline and a name, and it closes only when both sides tick
                  it." — a ratio of 6.0×.
                  The second sentence is the only one of the two that could not
                  appear on another product. `walk` rule 15 forbids the first and
                  CANNOT CATCH IT: `jargon.mjs` is a phrase blacklist and its own
                  header says the question it cannot ask is the real one — could
                  this line appear on any product? The largest type in the
                  product was its least Pantara sentence and the smallest type
                  under it was its most. They have swapped places. */}
              {/* ⛔ ROUND 9V · V-F2 · the index's own title gets the split reveal.
                  §④ permits `splitText` on tier-1 headlines only — the front
                  door, onboarding, a tab's own title — and refuses it on body
                  text and on any dense list. This is the one headline on the
                  one surface a stranger lands on. */}
              <Reveal delay={0.06}>
                {/* ⛔ the emphasis is a PROP because `splitText` rewrites the
                    container and deletes nested markup — it came back plain
                    white the first time, which is the product's most important
                    sentence losing its only colour to the mechanism meant to
                    reveal it. And brand-ink is a LIGHT-ground token: #a32c17 on
                    the dark room is 2.63:1, where the brand itself is 6.9. */}
                {/* ⛔ ROUND 13 · V4 · THE SENTENCE HE NAMED, REPLACED.
                    It read "Every job carries a price, a deadline and a name,
                    and it closes only when both sides tick it." — eighteen
                    words, and `price`, `deadline` and `holder` are three fields
                    on the `brick` record joined with commas. It was the schema
                    with the punctuation put back in, in the largest type in the
                    product, on the first surface a stranger sees. `jargon.mjs`
                    passed it, because every word in it is an ordinary word.
                    `VOICE.md` §⑤① now names that shape and `walk` rule 20 fails
                    it.
                    Against his own specimen — "Pay extra to make extra.
                    Logical, no?" — the new one is measured: eighteen words down
                    to thirteen, one sentence up to three, and the grammatical
                    subject moves from `job` to YOU. Everything the old sentence
                    enumerated is still here; it is said instead of listed. */}
                <SplitLines className="display display-tight" style={{ fontSize: "clamp(34px, 5.8vw, 80px)" }}
                  emphasis={{ from: "when", colour: "var(--color-brand)" }}>
                  Ask for anything. Offer anything back. Money moves when you both say so.
                </SplitLines>
              </Reveal>
              <Reveal delay={0.12}>
                {/* the sub-line carries the two fields the headline stopped
                    listing — and it says them as things YOU do, not things a
                    job HAS. The count is read from the record rather than
                    written, so the boast cannot go stale. */}
                <p style={{ fontSize: "clamp(15px, 1.5vw, 20px)", color: "var(--color-oink-2)", maxWidth: "54ch", lineHeight: 1.45 }}>
                  {/* ⛔ ROUND 14 · S3 · THE SETTLED CLAUSE CAME OFF. It read
                      "925 jobs have settled here and you can read every one"
                      and the figure directly under it reads "£62.9m · settled
                      and paid" at 40px. Two statements of the same proof, one
                      of them in 15px grey. The sub says what YOU do; the
                      figures say what the record holds. */}
                  You name the price. You name the deadline. Nobody else does.
                </p>
              </Reveal>
              <Reveal delay={0.18}>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <Btn href="/market" tone="brand" size="lg">Browse the market</Btn>
                  <Btn href="/analyst" size="lg" tone="ghost">Describe what you need</Btn>
                </div>
              </Reveal>
              {/* ⛔ ROUND THREE NEW-6 · NOTHING ABOVE THE FOLD BELONGED TO THE
                  MEMBER. At 390 the first 844px was the hero and nothing else —
                  four headings and links, all of them the platform's. At 1440
                  the hero is 627px of 900 and its four figures are the
                  platform's too. The member holds 27 jobs, 3 of them overdue,
                  and £418k delivered and not yet paid, and NONE of it was on the
                  first screen of the page they land on. The page did not say
                  their name.
                  One line, above the fold, made of figures that are theirs — and
                  the overdue count leads when there is one, because that is the
                  only thing on this page that is going wrong for them right now. */}
              {heldByMe > 0 && (
                <Reveal delay={0.22}>
                  <Link href="/work" className="idx-yours">
                    {/* ⛔ ROUND 9V · V-F1 · THE MEMBER'S OWN THREE FIGURES ANIMATE.
                        These are the only numbers on the index that are about the
                        person reading it, and they were the three plain strings
                        on a page whose four platform figures already sprang.
                        `SpringNum` wraps `AnimateNumber` and keeps this product's
                        compact formatter, so £418,000 reads "£418k" and not
                        "418K". */}
                    <b>{MEMBER_BY_HANDLE[ME]?.name?.split(" ")[0] ?? "You"}</b>
                    {overdue > 0 && (
                      <em><SpringNum value={overdue} size={13} weight={700} tone="var(--color-delivered)" /> overdue</em>
                    )}
                    <span><SpringNum value={heldByMe} size={13} weight={700} /> in your hands</span>
                    {owedToMe > 0 && (
                      <span><SpringNum value={owedToMe} prefix="£" compact size={13} weight={700} /> delivered and not yet paid</span>
                    )}
                    <i aria-hidden>→</i>
                  </Link>
                </Reveal>
              )}
            </div>

            <Reveal delay={0.24}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 18, borderTop: "1px solid var(--color-oline)", paddingTop: 26 }}>
                {/* ⛔ ROUND THREE NEW-2 · TWO DOMAIN HUES SPENT AS DECORATION,
                    ON THE ONE SURFACE WHOSE JOB IS TO TEACH THE COLOUR SYSTEM.
                    "People with a record" is not a field. "Confirmed working
                    relationships" is not a field. They were painted Sky (the IT
                    domain) and Violet (the FE domain) — `SYSTEM-9 §②` and
                    `palette.ts`, in a comment written three commits earlier to
                    stop `/money` doing exactly this, both say a hue is never
                    spent on decoration.
                    None of the four is a field, so none of the four takes a
                    field's colour. The brand marks the one that is the page's
                    own subject — what is open — and the other three are the
                    room's own ink, which is what a dark room gives them. The
                    hierarchy between the four is the thing that was missing and
                    it is now a hierarchy rather than a rainbow. */}
                <HeroFig value={open.length} label="jobs open right now" hue="var(--color-brand)" />
                <HeroFig value={settledValue} label="settled and paid" prefix="£" compact hue="var(--room-ink-1, #fff)" />
                <HeroFig value={withRecord} label="people with a record" hue="var(--room-ink-1, #fff)" />
                <HeroFig value={edges().length} label="confirmed working relationships" hue="var(--room-ink-1, #fff)" />
              </div>
            </Reveal>

          </div>
        </Room>

        {/* ⛔ ROUND 18 · S4 · THE MAP IS THE SECOND THING ON THE PAGE, AND IT
            USED TO BE THE SEVENTH.

            His complaint is "cluttered and complicated to navigate" and the
            cause is the opposite of clutter: the rail has five links against
            twenty places, so everything has to be crammed into the five pages
            anybody can reach. **A front page whose answer to "where do I go"
            was below four drawings and a build report was not answering it.**

            ⚑ WHAT DID NOT MOVE, AND WHY. The hero stays first: it is the one
            screen a stranger reads before they know what any of the twenty
            places are, and `SCREENS.md` rule ① puts the primary action with the
            fact that motivates it. Everything BELOW the map is the argument —
            how a job travels, what is in the market — and an argument after the
            directions is a different page from an argument before them. */}
        {/* ── Every place ───────────────────────────────────────────────── */}
        <section style={{ display: "grid", gap: 22 }}>
          {/* ⛔ ROUND ELEVEN · FB6 · THIS SECTION CARRIED AN INTERNAL BUILD
              REPORT WHERE A HUMAN DESCRIPTION SHOULD BE. Measured: **37% of
              the index** — the brief said 24% and it has grown — and what it
              said about each place was `N short`, a count of unfinished
              SPEC objectives. **A stranger reading the index learned how many
              objectives each surface owes and nothing about what any of them
              is for.**

              The build report is not deleted: it is the founder's own
              instrument and it is still below, by name, generated from the
              manifest. What moves is the ORDER OF THE PAGE — the places are
              described first, and the report is the report. */}
          {/* ⛔ ROUND 18 · S14 · "TWENTY PLACES" WAS A LITERAL AND THE ROUND
              ADDED A TWENTY-FIRST. A heading is a claim about the thing below
              it — round three caught this exact line reading "the seventeen"
              over a grid of twenty — so it counts them. */}
          <H level={2} sub={`${SURFACES.length} places. What each one is for, and what is happening in it right now.`}>
            Every place in Pantara
          </H>
          {/* ⛔ ROUND THREE NEW-5 · 1,644px OF THE FOUNDER'S INDEX WAS A
              STRICTLY WORSE COPY OF A CONTROL THAT NEVER LEAVES THE SCREEN.
              `Nav.tsx` carries a permanent `All 20` button with ⌘K printed on
              it; `Switcher.tsx` imports the SAME `SURFACES`, filters on the SAME
              name/plain/job strings and groups by the SAME `JOBS`. So this
              section spent 36.0% of the page at 1440 and 46.1% at 390
              duplicating something that is on every route, keyboard-reachable,
              searchable and 0px tall at rest — and the duplicate was worse on
              every axis except that it carried a build status.

              ⛔ AND THE BUILD STATUS HAD ONE VALUE. `SURFACE_STATUS` is `built`
              for all twenty-one keys, so twenty cards each rendered the word
              "Built" while, twenty-nine pixels above, three chips read
              `Built 258 · Partial 14 · Stated absent 4` about OBJECTIVES — the
              same word meaning two different things on one screen.

              Navigation is not removed: every surface is still one click away,
              one line each instead of a 236px card. What replaces the 1,400px is
              the thing the switcher cannot give and the founder actually needs —
              WHICH eighteen objectives are outstanding, by name. */}
          <div style={{ display: "grid", gap: 14 }}>
            {JOBS.map((job) => {
              const items = SURFACES.filter((x) => x.job === job);
              if (!items.length) return null;
              return (
                <div key={job} style={{ display: "grid", gap: 8 }}>
                  <Label>{job}</Label>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {items.map((x) => {
                      const h = SURFACE_HUE[x.slug] ?? SURFACE_HUE.home;
                      const state = live[x.slug];
                      return (
                        <Link key={x.slug} href={`/${x.slug}`} className="idx-chip" style={{
                          ["--idx-hue" as string]: h.solid,
                          ["--idx-room" as string]: h.room,
                          ["--idx-deep" as string]: h.deep,
                        }}>
                          <span aria-hidden className="idx-dot" />
                          <b>{x.name}</b>
                          {/* ⛔ ROUND 18 · S5 · THE LIVE FACT, AND IT IS WHAT
                              MAKES THIS A MAP RATHER THAN A TABLE OF CONTENTS.
                              A description does not change; *61 jobs you could
                              take* does, and it is the thing that answers
                              "should I go there". `lib/atlas.ts` states one
                              definition per place and the rail's badges read
                              the same file, so the count beside a name and the
                              figure under it cannot disagree.
                              ⚑ A ZERO IS A READING and it stays on the page —
                              a map that only shows the busy places hides where
                              you are needed. It just stops shouting. */}
                          {state && (
                            <u className="idx-live" data-quiet={state.quiet ? "" : undefined}>
                              <b className="fig">{state.figure}</b> {state.says}
                            </u>
                          )}
                          {/* ⛔ FB6 · THE HUMAN LINE, AND IT IS THE SAME ONE
                              EVERYWHERE. `surfaces.ts`'s `plain` is what the
                              browser tab carries (B7), what the door carries
                              (FB3) and what the switcher carries. FB6's
                              instruction was *"pick one, delete two"* — this
                              is the one, and it is now four places reading a
                              single string instead of three disagreeing.
                              ⚑ The `N short` figure that stood here is gone:
                              it counted unfinished SPEC objectives, which is
                              the build report's business and not a stranger's. */}
                          <i className="idx-plain">{x.plain}</i>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ⛔ ROUND 18 · S6 · THE BUILD REPORT IS GONE FROM THIS PAGE.

              It was 24% of the index — measured twice, in round eleven and
              again in round eighteen's own audit — and **it is about our
              process, on the page a member opens most.** Round eleven folded it
              into a `<details>` and argued the fold was enough; a quarter of a
              stranger's first screen being an internal objectives table is not
              a disclosure problem, it is a subject problem.

              ⛔ IT IS MOVED, NOT LOST, AND THE FOUNDER'S WINDOW IS BETTER FOR
              IT. `MANIFEST.tsv` holds every row and `npm run spec` drives 14 of
              them against the objectives' own claims in a real browser — which
              is a harder instrument than a table that could only ever repeat
              what somebody typed into it. `THE-ORDER.md` §① is the state.

              ⚑ AND IT IS THE ONE PIECE OF THIS ROUND THAT IS PURE SUBTRACTION:
              the page's whole job is now ORIENTATION, and a report about the
              builders is the single clearest thing on it that answers a
              question no member is asking. */}
        </section>

        {/* ── How it works, drawn ───────────────────────────────────────── */}
        <section style={{ display: "grid", gap: 20 }}>
          <H level={2} >How a job travels</H>
          {/* ⛔ ROUND 18 · S4 · `TheClose` CAME DOWN OUT OF THE HERO TO SIT WITH
              THE DRAWING IT IS ABOUT. It draws how a job CLOSES; this section
              draws how a job TRAVELS, and they were four hundred pixels apart
              for no reason except the order they were built in. Moving it also
              shortens the first screen, which is what lets the map begin above
              the fold.

              ⛔ AND IT BROUGHT ITS GROUND WITH IT, BECAUSE `npm run contrast`
              SAID SO. It was tuned for the hero's dark room — `--color-oink`,
              `--color-oink-2` — and on paper five of its strings measured 2.0,
              2.05 and 3.73 against floors of 4.5. **A component that carries its
              own colours carries its own ground, or it is being moved and
              recoloured at the same time, which is two changes wearing one
              commit.** Nothing inside it changed. */}
          <Reveal delay={0.1}>
            <Room tone="dark" style={{ borderRadius: "var(--r-room)" }}>
              <TheClose rows={closes(6)} hues={DOMAIN_HUE} />
            </Room>
          </Reveal>
          <Stagger className="loop" style={{ display: "grid", gridTemplateColumns: `repeat(${LOOP.length}, minmax(0,1fr))`, gap: 12 }} gap={0.07}>
            {LOOP.map((l, i) => {
              const h = STATE_HUE[l.state];
              const n = BRICKS.filter((b) => b.state === l.state).length;
              return (
                <StaggerItem key={l.state}>
                  <Link href={`/market?s=${l.state}`}>
                    <div className="hoverable" style={{
                      background: h.room, color: h.deep, borderRadius: "var(--r-card)", padding: 18,
                      display: "grid", gap: 10, alignContent: "start", minHeight: 156, position: "relative",
                    }}>
                      <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        {/* ⛔ ROUND THREE · FOUR OF THE FIVE STEP NUMERALS WERE
                            UNREADABLE, AND THE FIFTH WAS THE ONLY ONE THAT WAS
                            NOT. White on each state's solid measured
                            4.82 · 3.31 · 2.15 · 2.62 · 2.62 — the eight state
                            hues are a ladder of lightnesses exactly as the
                            twelve field hues are, and `inkOn` asks each ground
                            which ink it can carry instead of assuming white. */}
                        <span style={{ width: 26, height: 26, borderRadius: "var(--r-xs)", background: h.solid, color: inkOn(h.solid), display: "grid", placeItems: "center", fontSize: 11.5, fontWeight: 700 }} className="fig">{i + 1}</span>
                        {i < LOOP.length - 1 && (
                          <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden className="loop-arrow" style={{ opacity: 0.4 }}>
                            <path d="M1 6h15M11.5 1.5L16.5 6l-5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                      <span style={{ fontSize: 17.5, fontWeight: 700, letterSpacing: "-0.022em" }}>{h.label}</span>
                      <span style={{ fontSize: 13, lineHeight: 1.4, color: "var(--room-ink-2)" }}>{STATE_MEANS[l.state]}</span>
                      <span style={{ marginTop: "auto", display: "flex", alignItems: "baseline", gap: 6 }}>
                        <SpringNum value={n} size={20} weight={700} />
                        <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>now</span>
                      </span>
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </Stagger>
        </section>

        {/* ── Waiting on you ────────────────────────────────────────────── */}
        {/* ⛔ ROUND THREE ④ · TWO DEFINITIONS OF THE MEMBER'S OWN WORK ON ONE
            SCREEN. This shelf said "13 jobs, soonest first" while the rail badge
            twelve pixels away said 27 and `/work` said 27 open — three numbers
            for one question, and a reader has no way to know that 13 is a SUBSET
            rather than a contradiction. Standing rule 5: a figure carries its
            denominator. It names the condition that narrows it. */}
        {mine.length > 0 && (
          <Shelf title="Waiting on you" sub={`${mine.length} of the ${heldByMe} you hold have the clock on them — soonest first`}
            right={<Btn href="/work" size="sm">Open My Work</Btn>}>
            {mine.slice(0, 10).map((b) => {
              const h = DOMAIN_HUE[b.domain];
              const u = until(b.deadline);
              const totalDays = Math.max(1, Math.round((b.deadline - (b.claimedAt ?? b.postedAt)) / DAY));
              return (
                <Tile key={b.code} href={`/brick/${b.code}`} hue={h} title={b.title}
                  mark={<StateMark state={b.state} size="sm" />}
                  figure={
                    b.state === "held" ? (
                      <div style={{ display: "grid", gap: 7 }}>
                        <Deplete elapsed={totalDays - u.days} total={totalDays} overdue={u.overdue} over={u.overdue ? Math.abs(u.days) : 0} />
                        <span style={{ display: "flex", alignItems: "baseline", gap: 5 }}>
                          <SpringNum value={Math.abs(u.days)} size={20} weight={800} display
                            tone={u.overdue ? "var(--color-disputed)" : undefined} />
                          <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>{u.overdue ? "days over" : "days left"}</span>
                        </span>
                      </div>
                    ) : (
                      <span style={{ fontSize: 11.5, color: "var(--room-ink-2)", lineHeight: 1.4 }}>
                        {b.state === "delivered"
                          ? `Waiting on ${MEMBER_BY_HANDLE[b.issuer]?.name.split(" ")[0] ?? "the issuer"} to tick it`
                          : "Frozen until a person decides"}
                      </span>
                    )
                  }
                />
              );
            })}
          </Shelf>
        )}

        {/* ── Open right now ────────────────────────────────────────────── */}
        <Shelf title="Open right now" sub="most looked at this week"
          right={<Btn href="/market" size="sm">See all {open.length}</Btn>}>
          {openNow.map((b) => {
            const h = DOMAIN_HUE[b.domain];
            return (
              <Tile key={b.code} href={`/brick/${b.code}`} hue={h} title={b.title}
                mark={<DomainMark id={b.domain} size={26} />}
                sub={`${DOMAIN_BY_ID[b.domain].name} · ${b.opens} opens`}
                figure={<SpringNum value={totalGbp(b.consideration)} prefix="£" compact size={32} weight={800} display />}
              />
            );
          })}
        </Shelf>

        {/* ── What is in the market, drawn ──────────────────────────────── */}
        {/* ⛔ ROUND ELEVEN · N4 · 249px OF DEAD SPACE, AND THE ENTRY RECORDED
            140. The market room holds 350px of content in a 647px box because
            the column beside it — the dial and the state bar — is taller, and
            a grid row stretches both. Nothing was drawn in the difference.

            ⚑ AND THE REST OF N4 IS DELIBERATELY NOT DONE, WHICH THE ENTRY
            ITSELF ASKED FOR: *"this is the one entry that may not survive
            contact with `BRIEF-9V.md` … read the note's ① as evidence, not as
            a specification."* 9V gave this index THE CLOSE as its signature
            and FB6 has just cut the page from 5,291px to 4,079px. The first
            screen now carries **19 figures at 1440 and 7 at 390**, all read
            from the record — which is what "the hero IS the data" asked for,
            reached by a different route. Re-composing it again against a note
            written before twelve tabs were rebuilt would be building to a
            specification the product has already overtaken. */}
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.35fr) minmax(0,1fr)", gap: 20, alignItems: "start" }} className="home-2">
          <Room tone="paper" style={{ borderRadius: "var(--r-room)" }}>
            <div style={{ display: "grid", gap: 22 }}>
              <H level={3} >The market, over six months</H>
              <Area values={series.map((x) => x.value)} labels={series.map((x) => x.label)} height={120} hue="var(--color-brand)" money name="settled that week" />
              <div style={{ display: "grid", gap: 12 }}>
                <Label>Open work by field</Label>
                <Columns items={byDomain.slice(0, 12)} height={92} what="jobs open" />
              </div>
            </div>
          </Room>

          <div style={{ display: "grid", gap: 20, alignContent: "start" }}>
            <Room tone="hue" hue={SURFACE_HUE.record} style={{ borderRadius: "var(--r-room)" }}>
              <div style={{ display: "grid", gap: 18, justifyItems: "center", textAlign: "center" }}>
                <Label tone={SURFACE_HUE.record.deep}>Your standing</Label>
                <Dial score={s.score} lo={s.lo} hi={s.hi} size={148}
                  tone={SURFACE_HUE.record.solid} label="out of 100"
                  sub={`${s.lo}–${s.hi} at 90%`} empty={s.delivered === 0} />
                <div style={{ display: "flex", gap: 18 }}>
                  <Mini v={s.delivered} l="delivered" />
                  <Mini v={s.acceptedBy} l="accepted their work" />
                  <Mini v={s.failed} l="failed" />
                </div>
                <Btn href="/record" size="sm">Open your record</Btn>
              </div>
            </Room>

            <Room tone="paper" style={{ borderRadius: "var(--r-room)" }}>
              <div style={{ display: "grid", gap: 14 }}>
                {/* NEW-1 · the heading says *every* and the figure beside it is
                    the sum of the segments, so the claim is checkable by adding
                    up the legend — which is what "a panel itemising a figure
                    prints its own sum out loud" means. */}
                <H level={3} sub={`${allJobs.toLocaleString("en-GB")} jobs, in all ${byState.length} states a job can be in`}>
                  Every job on Pantara
                </H>
                <StackBar showLegend parts={byState} height={16} />
              </div>
            </Room>
          </div>
        </div>

        {/* ── And what was built that SPEC does not number ────────────────
            The index has to be honest about everything, not only the parts the
            specification counts. These are pages with their own routes that no
            objective asked for. */}
        <section style={{ display: "grid", gap: 14 }}>
          <H level={2} sub="Routes with no objective behind them. They exist because somebody would reach for them.">
            {/* ⛔ ROUND THREE ⑦ · "BUILT BEYOND THE SEVENTEEN" WHILE THE GRID
                UNDER IT RENDERED TWENTY. `SURFACES.length` has been 20 since
                the briefs added three, and the heading was written when it was
                17 and never read again. A heading is a claim about the thing
                below it; this one counts it. */}
            Built beyond the {SURFACES.length}
          </H>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(258px, 1fr))", gap: 12 }}>
            {EXTRA.map((x, i) => (
              <Link key={x.href} href={x.href} className="arrive" style={{ ["--delay" as string]: `${Math.min(i * 34, 200)}ms` }}>
                <div className="hoverable" style={{
                  background: "var(--color-surface)", borderRadius: "var(--r-card)", padding: 17,
                  display: "grid", gap: 8, alignContent: "start", height: "100%",
                }}>
                  <span style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                    <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.02em" }}>{x.name}</span>
                    {/* ⛔ NOT every `.fig` is a figure. `x.n` is a LABEL — "AD1", "§W" —
                        not a quantity, and V-F1 asks for AnimateNumber on figures.
                        Animating a reference would be spending the mechanism on
                        something that does not change. */}
                    <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>{x.n}</span>
                  </span>
                  <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.42 }}>{x.d}</span>
                  <span className="fig" style={{ fontSize: 11.5, color: "var(--color-ink-3)", marginTop: "auto" }}>{x.href}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      <style>{`
        @media (max-width: 1000px) { .home-2 { grid-template-columns: minmax(0,1fr) !important; } }
        /* ⛔ ROUND THREE ⑧ · THIS IS WHERE THE LOOP STOPPED BEING A LOOP.
           At 860 the arrows were set to display:none and at 520 the grid went to
           one column, so a phone got five cards in a stack with NOTHING between
           them — measured, 0 of 4 arrows painted, 939px of sequence with no
           sequence marker. A five-step lifecycle whose only marker of order
           disappears on the width most people read it at is a list.
           The narrow rule lives in globals now, where the arrow turns ninety
           degrees instead of vanishing: below 860 the eye is travelling down, so
           the mark travels down with it. */
      `}</style>
    </Shell>
  );
}

function HeroFig({ value, label, prefix, compact, hue }: { value: number; label: string; prefix?: string; compact?: boolean; hue: string }) {
  return (
    <div style={{ display: "grid", gap: 5 }}>
      <SpringNum value={value} prefix={prefix} compact={compact} size={44} weight={800} tone={hue} display />
      <span style={{ fontSize: 13, color: "var(--color-oink-2)", maxWidth: "22ch", lineHeight: 1.35 }}>{label}</span>
    </div>
  );
}

function Mini({ v, l }: { v: number; l: string }) {
  return (
    <span style={{ display: "grid", gap: 1, justifyItems: "center" }}>
      <SpringNum value={v} size={17.5} weight={700} />
      <span style={{ fontSize: 11.5, color: "var(--room-ink-2)" }}>{l}</span>
    </span>
  );
}
