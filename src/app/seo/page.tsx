import Link from "next/link";
import { pageMeta } from "@/lib/surfaces";
import { youAre } from "@/lib/db/session";
import { hydrate } from "@/lib/db/members";
import { Shell } from "@/components/Shell";
import { Doorway } from "@/components/Doorway";
import { Panel, Label, H, Btn, Refusal, DomainMark } from "@/components/prim";
import { HouseGate } from "@/components/HouseGate";
import { SpringNum, FigText } from "@/components/draw";
import { GeoFig } from "@/components/GeoFig";
import { Countersign } from "@/components/Countersign";
import { ActBtn } from "@/components/ActBtn";
import { markets, gaps, signedScanBrick, unseenSearches, shortfall, MEDIAN, BUSINESS, isHouse, geoSubject } from "@/lib/house";
import { SCAN, READ_SURFACES, DARK_SURFACES } from "@/lib/geo/observe";
import { creditsOf, PRICE } from "@/lib/credits";
import { SURFACE_HUE, DOMAIN_HUE } from "@/lib/palette";
import { DOMAIN_BY_ID } from "@/lib/taxonomy";
import { money, ago, compact } from "@/lib/fmt";
import { isFresh } from "@/lib/db/fresh";

export const metadata = pageMeta("seo");

export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;
const mfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

export default async function SeoPage({ searchParams }: { searchParams: Promise<SP> }) {
  /* ⛔ ROUND 26 · K4 · WHOSE THIS IS, READ FROM THE SESSION. *Every figure,
     list and control below answered for the record's protagonist, so every
     member met somebody else's life on it.* ⚑ `npm run me` is the ledger of
     what is left; this file came off it in `K4`. */
  await hydrate();
  const you = await youAre();

  /* ⛔ ROUND 26 · K5 · whose figures these are, in one place. */
  const S = geoSubject(you, await isFresh());
  const sp = await searchParams;
  const hue = SURFACE_HUE.seo;
  const preview = one(sp, "preview") === "1";
  /* ⛔ 9V · WHAT IS BEHIND THE GATE, COUNTED. Figures, never content: how many
     markets are measured, how much search this member never appears in, and how
     many drafts are already waiting — none of which gives away the work. */
  if (!isHouse(you) && !preview) {
    return <HouseGate name="SEO & GEO" hue={hue} what="read your own figures and turn the gaps into work" preview="/seo?preview=1"
      /* ⛔ ROUND 40 · N3 · THE FIGURES ON THIS DOOR WERE NOT THE READER'S.
         > **HIS RULING, 2026-09-25: "No invented figures on a screen that asks for money."**
         *Driven: this gate quoted "8 markets already measured", "4.1m searches a month" and "9 jobs drafted, not posted" — every one of them read off the fixture,
         to a member who has nothing of their own behind it.* ⛑ **What replaces
         them is not a number** — the row's END — *and `HouseGate` renders no
         strip at all when `behind` is absent, so nothing reads zero in their
         place.* ⚑ *`withheld` is the component's own answer for a door with no
         worked example: show the SHAPE, never a borrowed instance.* */
      withheld={{ shape: "rows", note: "Your own figures read against where you are invisible, the findings ranked as gaps, and jobs drafted from them — either from a conversation or on their own. ⛔ The note carried a market count too, and it came off the fixture like the three above it." }} />;
  }

  const ms = markets();
  const gs = gaps();
  const cr = creditsOf(you);
  const drafts = gs.flatMap((g) => g.drafts);
  const unposted = drafts.filter((d) => !d.posted);
  const worst = ms[0];
  const lostTotal = gs.reduce((t, g) => t + g.lost, 0);
  /* ⛔ §2 · THE HEADLINE FIGURE WAS THE WRONG QUANTITY BY 4.4×.
     It printed `Σ gap.lost` = 872k under the label "monthly searches you never
     appear in". `house.ts` defines `lost` as `searches × (MEDIAN − visibility)`
     — the SHORTFALL AGAINST THE MEDIAN, and only in the markets below it. What
     you never appear in is `Σ searches × (1 − visibility)` across all eight:
     3,792,552. The tab printed 872k under a label naming 3.8m, in the Doorway,
     as the second-largest figure on the surface — in a file whose model opens
     "NOTHING HERE INVENTS A FIGURE IT CANNOT POINT AT". Both quantities are
     real and both are now on the page, each under its own words. */
  const unseen = unseenSearches();
  /* your own best market — the second wall. `ms` is sorted worst-first. */
  const best = ms[ms.length - 1]?.visibility ?? 0;
  /* ⛔ THE SMALLEST MOVE THIS SCAN CAN SEE, taken across the eight markets
     rather than stated. `detectable` is twice the standard error of a
     difference of two proportions — it is what 160 answers buy you. */
  const res = [...ms.map((m) => m.change.detectable)].sort((a, z) => a - z);
  const resolution = Math.round(res[Math.floor(res.length / 2)] ?? 0);
  /* ⛔ G6 · WHAT A REAL SCAN WOULD ACTUALLY TAKE, added up from the surfaces
     rather than asserted — 160 calls a market across eight markets, at each
     engine's own per-call price. Change a surface's price and this follows. */
  const scanCalls = SCAN.calls * ms.length;
  const scanPounds = ((SCAN.pencePerMarket * ms.length) / 100).toFixed(2);
  /* ⛔ ROUND 31 · P3 · THE SUBTITLE WAS A CLAIM, NOT PROSE. *`BUSINESS.name` is
     a hard-coded worked example — "Ostium Hydration" — and this page put it on
     the Shell's `sub` line, where every other surface puts the subject the
     reader is looking at. On an empty store it was the last surface naming
     something this product had never heard of, and it named it in the one place
     a reader reads as "this is yours".*
     ⛔ **AND RENAMING THE EXAMPLE IS NOT THE FIX — IT IS THE RE-ROLL LANDMINE.**
     *Driven: changing that one string moved **2,566 rows** — 2,483 GEO
     observations and 78 control readings — because the name feeds a stream key.
     `CLAUDE.md` §①: anything keyed to a value that can change is a re-roll
     waiting for a commit.* **The example stays exactly as it is; what changes is
     that a fresh store is not told it owns it.** ⛑ *That a display name is a
     GEO stream key is a real landmine and is filed in `FOUND-NOT-FIXED.md`.* */
  const fresh = await isFresh();
  const subject = fresh ? "Nothing scanned yet" : BUSINESS.name;

  return (
    <Shell title="SEO & GEO" sub={subject} hue={hue} wide>
      <div style={{ display: "grid", gap: 26, paddingTop: 6 }}>
        {preview && !isHouse(you) && (
          <div style={{
            display: "flex", justifyContent: "space-between", gap: 14, alignItems: "center", flexWrap: "wrap",
            padding: "12px 17px", borderRadius: "var(--r-card)", background: hue.room, color: hue.deep,
          }}>
            <span style={{ fontSize: 13, fontWeight: 650 }}>You are looking at House without being on it. These are a worked example, not your figures.</span>
            <Btn href="/premium" size="sm" tone="brand">See what House opens</Btn>
          </div>
        )}

        <Doorway
          shape="doctrine"
          eyebrow="SEO & GEO"
          icon="consensus"
          hue={hue}
          job="Where nobody can find you"
          fact={fresh
            ? `Search and answer engines, read against what a business sells. Nothing has been scanned for this
               account yet — the figures below are a worked example, and the name in them is not yours.`
            : `Search and answer engines, read against what ${BUSINESS.name} sells. The Analyst looks at this
               on its own, and what it finds it writes up as work rather than as a chart.`}
          state={[
            { figure: `${Math.round(worst.visibility * 100)}%`, label: `of ${worst.reading.denominator} answers in ${worst.name} named ${S.who} — ${worst.reading.numerator} did` },
            { figure: compact(unseen), label: `searches a month ${S.who} ${S.verb("miss", "misses")}` },
            { figure: compact(lostTotal), label: `of them recoverable by reaching the ${Math.round(MEDIAN * 100)}% median` },
            { figure: String(unposted.length), label: `jobs drafted and waiting on ${S.yours ? "you" : S.who}` },
          ]}
          /* ⛔ §J1 · ONE PRIMARY, NOT TWO. This door offered `See what House
             opens` and `Ask it about a market` in the same fill, side by side,
             and a reader with two equally loud choices has been given a
             decision instead of a direction. The buy-door is the primary on a
             locked surface; asking the Analyst is a way onward, and the
             Analyst is already the bar across the top of every screen. */
          actions={<>
            <Btn href="/flows" tone="ghost">What runs on these figures</Btn>
            <Btn href="/analyst" tone="ghost">Ask it about a market</Btn>
          </>}
        />

        {/* ── where you are visible ──────────────────────────────────────── */}
        <section style={{ display: "grid", gap: 16 }}>
          <H level={2} sub={`Each market against the median competitor at ${Math.round(MEDIAN * 100)}%. Worst first, because that is the order the work is in.`}>
            Every market, read this month
          </H>
          <div style={{ display: "grid", gap: 0 }}>
            {/* ⛔ §5 · AT 390 THE VISUALISATION DID NOT EXIST. The four tracks
                `minmax(0,220px) minmax(0,1fr) 108px 96px` plus 48px of gap need
                472px; the content box at 390 is 354px, so `minmax(0,220px)` took
                everything left and the `1fr` bar column resolved to EXACTLY ZERO
                on all eight rows. Measured at HEAD: track.width 0, fill.width 0,
                tick.width 2 — a phone showed a 2px black dash eight times,
                reading as a bullet point, with the `%` overflowing into the
                Searches column and the header wrapping to five lines so the word
                "Searches" never appeared at all.
                The columns are a class now, so a narrow screen can give the bar
                its own full-width row instead of nothing. And the `%` takes its
                OWN column — §6, below. */}
            <div className="seo-grid seo-head">
              {["Market", `Against the ${Math.round(MEDIAN * 100)}% median`, "Visible", "Searches", "Change this month"].map((h2) => (
                <span key={h2}>{h2}</span>
              ))}
            </div>
            {ms.map((m, i) => {
              /* ⛔ §15 · `Market.versus` — the distance from the median, the single
                 quantity this whole tab exists to show — was computed on every
                 market and read by NOTHING, while the surface recomputed the same
                 comparison inline beside it. It is the comparison now. */
              const short = m.versus < 0;
              /* ⛔ ROUND 12 · G1 · THIS RECONSTRUCTED LAST MONTH FROM A RANDOM.
                 `const pts = m.visibility - m.visibility / (1 + m.trend)` was
                 arithmetic on a seeded draw — the model stored a PROPORTIONAL
                 change, so the surface had to undo it to print points, and the
                 whole exercise recovered a month that never happened. There are
                 two real runs now, thirty days apart, and `trend` is the points
                 between them. */
              const pts = m.trend;
              /* ⛔ §12 · SEVERITY IS DEPTH IN THIS TAB'S OWN HUE, NOT TWO
                 BORROWED STATE COLOURS. The bar was painted `--color-disputed`
                 below 12% and `--color-delivered` below 38%. `palette.ts`
                 STATE_MEANS says what those mean everywhere else in this
                 product: disputed is "the two sides disagree, money is frozen",
                 delivered is "done, waiting on the other party's tick". A market
                 you are invisible in is neither a dispute nor a delivery, and
                 spending two of the eight state colours on a severity scale is
                 how a colour stops meaning one thing.

                 One hue, three depths. The tab's Jade gets darker as the gap
                 gets worse, and a market at or above the median goes pale —
                 because it is fine, and a row that is fine should not shout in
                 the same voice as one that is not.

                 ⛔ AND `tint` fills while `tintInk` writes: the solid measured
                 2.05:1 as 11.5px text on paper. */
              const tint = m.visibility < 0.12 ? hue.deep
                : short ? hue.solid
                : `color-mix(in srgb, ${hue.solid} 34%, var(--color-sunk))`;
              const tintInk = short ? hue.deep : "var(--color-ink-2)";
              return (
                <div key={m.id} className="seo-grid seo-row" style={{
                  ["--delay" as string]: `${Math.min(280, i * 30)}ms`,
                }}>
                  <span className="seo-name">
                    <b>{m.name}</b>
                    <i>{m.region}</i>
                  </span>
                  <span className="seo-bar">
                    <span aria-hidden className="seo-track" />
                    {/* ⛔ THE SIGNATURE — THE WALL, AND THE VOID.
                        This tab is the only one in the product whose subject is a
                        thing that is NOT there. My Work draws what you hold, the
                        Race draws where you stand, the Consensus draws what a
                        price is, the Network draws who reaches whom — and this
                        one was drawing an absence as empty paper: measured, the
                        narrowest dead track on any row was 284px at 1440 (India's
                        was 787px, 96% of the cell) and 100% of the column at 390.

                        So the dead track becomes the finding. One continuous ink
                        wall floor-to-ceiling at the median — the field — and a
                        hairline at your own best market, because a line you have
                        already cleared once is an argument rather than a verdict.
                        The bars grow toward the wall, and the distance a bar does
                        NOT cover is filled: a panel of the market's own severity
                        running from where the bar stops to where the wall stands,
                        with the searches it costs printed inside it.

                        A market past the wall has no void and prints nothing. It
                        is not news. The eye reads one object — a wall with four
                        bites taken out of it, biggest at the top.

                        ⛔ IT IS LEGIBLE AT REST WITH NO MOTION AT ALL: the walls
                        are backgrounds, the voids are backgrounds, the figures are
                        text. That is the only way it could answer §11 rather than
                        inherit it. */}
                    {short && (
                      <span aria-hidden className="seo-void" style={{
                        left: `${m.visibility * 100}%`,
                        width: `${(MEDIAN - m.visibility) * 100}%`,
                        background: `color-mix(in srgb, ${tint} 16%, var(--color-paper))`,
                      }}>
                        {(MEDIAN - m.visibility) * 100 >= 8 && (
                          <i className="fig" style={{ color: tintInk }}>{compact(shortfall(m))} missed</i>
                        )}
                      </span>
                    )}
                    <span aria-hidden className="seo-fill" style={{ width: `${m.visibility * 100}%`, background: tint }} />
                    <span aria-hidden className="seo-wall" style={{ left: `${MEDIAN * 100}%` }} />
                    {/* the second wall: your own best market. A line you cleared
                        once is a different kind of claim from a line you have not. */}
                    {best > MEDIAN && (
                      <span aria-hidden className="seo-best" style={{ left: `${best * 100}%` }} />
                    )}
                    {short && (MEDIAN - m.visibility) * 100 < 8 && (
                      <span aria-hidden className="fig seo-void-out" style={{ left: `${MEDIAN * 100}%`, color: tintInk }}>
                        {compact(shortfall(m))} missed
                      </span>
                    )}
                    {/* ⛔ §11 · THE BAR NO LONGER ANIMATES ITS OWN VALUE.
                        It carried `.grow-x`, whose `backwards` fill paints the
                        `from` keyframe — so at the first painted frame all eight
                        bars were `scaleX(0)`, width 0px, and stayed under their
                        true width for 644ms. Standing rule 1: no figure may
                        display its animation start value, and a bar IS the
                        figure. The row's entrance is the motion here; the data
                        is correct from the first frame the browser paints. */}

                  </span>
                  {/* ⛔ §6 · THE `%` LABEL SWALLOWED THE MEDIAN TICK ON THE TWO
                      ROWS WHERE THE COMPARISON IS THE FINDING. Measured: the
                      label spanned 654.2→681.9 and the tick sits at 663.6→665.6
                      (United States); 662.4→690.1 for South Africa. The label
                      carried zIndex 2 and the tick carried auto. The old comment
                      claimed the arrangement solved the collision; it caused it.
                      A figure that floats on top of the mark it is being compared
                      against has to move, and the place it belongs is its own
                      column — which is also what makes the rows scan as a
                      table (19–86: tight tabular alignment). */}
                  {/* ⛔ G1 · A SHARE CARRIES ITS DENOMINATOR, and `SCREENS.md`
                      has claimed this row does since round sixteen — "visibility
                      as a share with its denominator" — while the model behind it
                      was a literal with no denominator to carry. */}
                  {/* ⛔ ROUND 12 · G13 · THE FIGURE IS THE DOOR. The whole
                      promise of this module is that a number walks back to the
                      answers under it, and a number you cannot press is a
                      promise in a comment. */}
                  <Link href={`/evidence/${m.id}`} className="seo-pct-door" aria-label={`Read the ${m.reading.denominator} answers behind ${m.name}'s ${Math.round(m.visibility * 100)}%`}>
                    <GeoFig point={m.reading} className="fig seo-pct" tone={tintInk} />
                  </Link>
                  <span className="fig seo-searches">{compact(m.searches)}</span>
                  {/* ⛔ solid as 13px text on paper — 2.50:1 measured. A trend
                      figure is text and takes the writing tone. */}
                  {/* ⛔ §3 · THIS PRINTED A PERCENTAGE OF A PERCENTAGE AS IF IT
                      WERE POINTS. `trend` is a PROPORTIONAL change on last
                      month's visibility, and the cell said "▲ 7%" 124px to the
                      right of a cell saying "4%" meaning share of searches. Two
                      different kinds of percent, printed identically, in adjacent
                      columns, with no unit on either — India's "▲ 7%" meant it
                      moved from 3.74% to 4.0%, and a reader of
                      `India · 4% · 2.0m · ▲ 7%` reads "up seven points" in an
                      eleven-point market. SYSTEM-9 §⑤.3: a figure carries its
                      denominator. Both columns are POINTS OF SHARE now, which is
                      the one unit this tab is about, and the figure says `pts`. */}
                  {/* ⛔ ROUND 12 · AND SEVEN OF THESE EIGHT SAY `flat`, WHICH IS
                      THE FINDING. Four models answering the same forty questions
                      twice do not answer the same way twice; the difference
                      between two readings of an unchanged market is noise, and a
                      column that paints every wobble green is lying quietly,
                      every month, where nobody is looking. A move is printed
                      when it is bigger than what this many answers can see. */}
                  <span className="fig seo-trend" style={{
                    color: m.change.mark !== "moved" ? "var(--color-ink-3)"
                      : pts >= 0 ? "var(--color-verified-deep)" : "var(--color-disputed-deep)",
                    fontWeight: m.change.mark === "moved" ? 700 : 500,
                  }}>
                    {m.change.mark === "moved"
                      ? `${pts >= 0 ? "▲" : "▼"} ${Math.abs(pts * 100).toFixed(1)} pts`
                      : m.change.mark === "flat" ? "flat" : "unreadable"}
                  </span>
                </div>
              );
            })}
          </div>
          {/* ⛔ ROUND 12 · G1 · ONE SENTENCE FOR EIGHT ROWS, WHICH IS THE
              SUBTRACTION. Every row could carry its own resolution and its own
              sample; the table would then say the same thing eight times in
              11.5px. The threshold is computed across the eight rather than
              asserted — change the scan size and this sentence changes with
              it. */}
          <p className="seo-source">
            Forty questions, four engines, {SCAN.calls} answers a market. That many spot a move of about{" "}
            {resolution} points — under that, you are reading noise.
          </p>
        </section>

        {/* ── what it found, and what it wrote ───────────────────────────── */}
        <section style={{ display: "grid", gap: 16 }}>
          <H level={2} sub="Every finding names the number it was read from.">
            What the Analyst found, and the work it wrote
          </H>

          <div style={{ display: "grid", gap: 14 }}>
            {gs.map((g, gi) => (
              <div key={g.id} className="seo-gap" style={{
                borderRadius: "var(--r-card)", overflow: "hidden", background: "var(--color-surface)",
                ["--delay" as string]: `${Math.min(240, gi * 60)}ms`,
              }}>
                <div style={{
                  padding: "14px 18px", display: "flex", gap: 14, alignItems: "baseline", flexWrap: "wrap",
                  /* §12 · the same scale as the bars above, so a finding and
                     the row that produced it are the same colour. `deep` rather
                     than `solid`, because this band carries white TEXT: Jade
                     solid against white is 4.02:1 and its deep is 8.98. */
                  /* ⛔ ROUND 12 · THE NARROW BAND WENT UNDER ITS FLOOR WHEN THE
                     READING BECAME REAL. It was `color-mix(hue.solid 70%, ink)`
                     and no market had been `narrow` with white text on it until
                     South Africa landed at 26%; measured then, 4.02:1 on the
                     15px headline and 3.34:1 on the 11.5px age beside it, against
                     floors of 4.5 and 4.5.

                     ⛔ AND IT WAS THE `open` BRANCH, NOT THE `narrow` ONE — a
                     branch that had never rendered until the reading became
                     real, so its colour had never been measured against
                     anything. `ROUND-15`, once more: a path with no data is a
                     path nothing has tested. Three depths between the hue's own
                     solid and its deep, and all three carry white text. */
                  background: g.severity === "wide" ? hue.deep
                    : g.severity === "open" ? `color-mix(in srgb, ${hue.deep} 80%, ${hue.solid})`
                    : `color-mix(in srgb, ${hue.deep} 55%, ${hue.solid})`,
                  color: "#fff",
                }}>
                  <span style={{ fontSize: 15, fontWeight: 700, letterSpacing: "-0.02em" }}>{g.headline}</span>
                  <span className="fig" style={{
                    fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase",
                    /* a 22%-white wash over the band lightened the ground just
                       enough to take white text to 3.99:1. An opaque pill with
                       the hue's own deep on it reads as a tag and measures 8.98. */
                    padding: "3px 8px", borderRadius: "var(--r-pill)", background: "#fff", color: hue.deep,
                  }}>{g.auto ? "found on its own" : "found in a conversation"}</span>
                  <span className="fig" style={{ marginLeft: "auto", fontSize: 11.5, color: "rgba(255,255,255,.85)" }}>{ago(g.found)}</span>
                </div>

                <div style={{ padding: "15px 18px 18px", display: "grid", gap: 14 }}>
                  <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "baseline" }}>
                    <span style={{ fontSize: 13, color: "var(--color-ink-2)", lineHeight: 1.5, maxWidth: "62ch" }}>
                      Read from {g.measure}.
                    </span>
                    <span style={{ display: "grid", gap: 1, marginLeft: "auto" }}>
                      <FigText value={compact(g.lost)} size={20} weight={800} className="fig" />
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>searches a month {S.who} {S.verb("miss", "misses")}</span>
                    </span>
                  </div>

                  {/* ⛔ §14 · THE TAB REFUSES TO RECOMMEND WORK IT CANNOT
                      DEFEND, AND SHOWS THE ARITHMETIC IT REFUSED ON. There was a
                      floor on READING — the refusal panel below says a market
                      under a thousand monthly searches is left unread — and none
                      at all on RECOMMENDING, so South Africa's gap of 880
                      searches a month carried £18,000 of work, the same £18,000
                      the United States carried at 28× the volume. A refusal
                      names its own clause (standing rule 7) and this one names
                      its number too. */}
                  {g.tooSmall ? (
                    <Refusal label="Nothing written against this one">{g.tooSmall}</Refusal>
                  ) : (
                  <div style={{ display: "grid", gap: 10 }}>
                    {/* §AG8 · WHERE A BLOCK IS THE RIGHT SHAPE, IT MAKES ONE.
                        Entering a market you are invisible in has an order in
                        it — the pages have to exist before anything can be read
                        on them — and four loose postings lose exactly the part
                        nobody can reconstruct afterwards. */}
                    <span style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--color-ink-3)" }}>
                        {g.shape === "block"
                          ? `It wrote one project — ${g.blockName}, ${g.drafts.length} bricks in order`
                          : `It wrote ${g.drafts.length} ${g.drafts.length === 1 ? "job" : "jobs"} from this, each standing alone`}
                      </span>
                      {g.shape === "block" && (
                        <span style={{
                          fontSize: 11.5, fontWeight: 650, padding: "2px 8px", borderRadius: "var(--r-pill)",
                          background: "var(--color-brand-deep)", color: "var(--color-oink)",
                        }}>one block</span>
                      )}
                      {/* ⛔ ROUND 12 · THE CLERK'S TALLY, BESIDE THE ANALYST'S.
                          Two machines, two counts, and the reader can see they
                          did not agree — which is the whole reason they do not
                          confer. */}
                      <span className="fig" style={{ marginLeft: "auto", fontSize: 11.5, color: "var(--color-ink-3)" }}>
                        {g.sig.signed} to sign · {g.sig.narrowed} narrowed · {g.sig.refused} refused
                      </span>
                    </span>

                    {/* ⛔ ROUND 12 · G10 + G11 · THE GRID OF SEVEN EQUALLY LOUD
                        `Post it at £X` FILLS IS GONE. Measured on the rendered
                        page: the India card carried four of them, every one a
                        domain-deep fill at the same weight — four primaries in
                        one card, which is none (`BRIEF-16` J1, at card level).
                        The lines are a stack now, each with its verdict, the
                        line anybody can check, and the diff where the Clerk
                        changed one; the ONE loud control belongs to the block,
                        at the foot, which is `SCREENS.md` rule ②. */}
                    <Countersign
                      rows={g.sig.rows}
                      marketName={g.market}
                      /* ⛔ ROUND 12 · THE ONE LINE HE HAS ALREADY SIGNED. Its
                          work is the comparison pages, so the row that names
                          that field says where the brick went instead of
                          offering an override for a job already in the market. */
                      postedAs={(() => {
                        const brick = signedScanBrick(g.proposal.market);
                        const line = g.sig.rows.find((r) => r.brick.field === "localisedPages");
                        return brick && line ? { [line.brick.code]: brick.code } : {};
                      })()}
                    />

                    <span style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                      <Link
                        href={g.shape === "block" ? "/make?t=make" : `/market?d=${g.drafts[0]?.domain ?? "GR"}`}
                        className="seo-post" style={{
                          display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 40,
                          padding: "0 16px", borderRadius: "var(--r-xs)", background: hue.deep, color: "#fff",
                          fontSize: 13, fontWeight: 650,
                        }}>
                        {g.shape === "block"
                          ? `Open the project · ${mfig(g.sig.totalGbp)}`
                          : `Post it at ${mfig(g.sig.totalGbp)}`}
                      </Link>
                      <span style={{ fontSize: 11.5, color: "var(--color-ink-3)" }}>
                        £{g.perSearch?.toFixed(2)} a month for every search it recovers.
                      </span>
                    </span>
                  </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
          <Panel hue={hue}>
            <div style={{ display: "grid", gap: 10 }}>
              <Label tone={hue.deep}>What a scan costs</Label>
              {/* ⛔ ROUND 12 · G6 · THIS PARAGRAPH SAID `12 credits` TWELVE
                  PIXELS ABOVE A BUTTON SAYING `12 credits`, which is `BRIEF-16`
                  J4 — a figure repeated in prose beside its own control. Sixty
                  words down to twenty; the price lives on the control, where
                  `ROUND-15` put it, and the control now carries the OTHER price
                  as well. */}
              <span style={{ fontSize: 13, lineHeight: 1.5 }}>
                Every read comes out of the same pool as the Analyst, the Clerk and your flows.
                You have <SpringNum value={cr.left} size={13} weight={750} /> left.
              </span>

              {/* ⛔ G5 AND G6, ON THE FACE OF IT RATHER THAN IN A COMMENT.
                  Four surfaces are read and two are deliberately not, and the
                  two that are not are the ones worth a ground here — a reader
                  scanning this is looking for what was left out, and a ground on
                  all six would distinguish nothing (`ROUND-14` §②). */}
              <div style={{ display: "grid", gap: 7 }}>
                <span className="seo-read">
                  {READ_SURFACES.map((s2) => <b key={s2.id}>{s2.surfaceName}</b>)}
                </span>
                <span className="seo-dark">
                  {DARK_SURFACES.map((s2) => <i key={s2.id}>{s2.surfaceName} — not read</i>)}
                </span>
                <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                  An API answer is not what a person sees. It never joins these figures.
                </span>
              </div>
              {/* ⛔ §13 · THE TAB STATED A PRICE FOR AN ACTION IT DOES NOT
                  OFFER. "A full read of every market is 12 credits… You have 189
                  left" — and zero controls on the page could spend them. The
                  only thing that runs a read is a flow STEP, and this panel's
                  one link went to /flows. A price list for a button that does
                  not exist. §1: the tab had 0 buttons, 0 inputs, 0 disclosures,
                  and eleven anchors, so the one thing a member could do with any
                  figure on this surface was leave the page.

                  This is the tab's first control, and it declares what it is
                  (walk rule 18): it does not re-read the markets — nothing on
                  this preview can — so it says where it writes instead of
                  printing a confirmation for something that did not happen. On
                  House it becomes an `onAct`. The price comes off `PRICE.seoScan`
                  and the balance off the same pool, so the tab and the flow
                  canvas cannot quote different numbers. */}
              {/* ⛔ ROUND 12 · G6 · THIS BUTTON SAID `Queued` AND NOTHING WAS.
                  It offered a scan priced in credits — and a scan is 160 calls
                  a market against four engines that charge for them. **Those
                  calls are HIS money, spent outside Pantara.** The comment
                  above it already admitted nothing here re-reads the markets.

                  ⛔ SO IT IS DARK, AND IT SAYS SO IN FIGURES. `ROUND-15` decided
                  this shape: a control states what it will take BEFORE the
                  press, counted against what is on screen — *including when it
                  would reach nobody, which is the case that disables it*. Both
                  currencies, because there are two: credits inside Pantara and
                  pounds outside it. His ruling on the module was that no tier
                  buys autonomy; this is the same sentence about a wallet. */}
              <span style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <ActBtn
                  kind="decides"
                  tone="solid"
                  label={`Read all eight markets · ${PRICE.seoScan} credits`}
                  ask={`Eight markets, ${scanCalls.toLocaleString("en-GB")} calls to four engines on your own account with each — £${scanPounds} of your money, outside Pantara, on top of ${PRICE.seoScan} of your ${cr.left} credits. Connect those accounts first: nothing here calls out until you do.`}
                  done="Held"
                  records="the scan, waiting on your credits and your engine accounts"
                />
                <Btn href="/flows?preview=1" size="sm">See the flow that reads them</Btn>
              </span>
              <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                These answers are seeded. No engine has been called.
              </span>
              {/* ⛔ ROUND 12 · THE BRANCH SAID THE WRONG THING, AND IT HAS SINCE
                  ROUND NINE. Its condition is *you do not have enough credits*
                  and its sentence was "A read is not run on part of the markets.
                  It runs on all eight or it does not run." — true, and about a
                  different subject entirely. Measured on the rendered page:
                  `creditsOf()` reads `allowance 360, spent 379, left 0`, so this
                  is the branch that actually fires, and the one fact a reader
                  needs from it is how short they are. `BRIEF-4` §T: a refusal
                  names its own clause. */}
              {cr.left < PRICE.seoScan && (
                <span style={{ fontSize: 11.5, color: "var(--color-ink-2)", lineHeight: 1.45 }}>
                  You are <b className="fig">{PRICE.seoScan - cr.left}</b> credits short of this. Press it and the scan
                  waits; it runs when you have them.
                </span>
              )}
            </div>
          </Panel>
          <Panel tone="sunk">
            <div style={{ display: "grid", gap: 12 }}>
              <Label>What it will not tell you</Label>
              {[
                ["Why a competitor ranks", "It can read where you are absent. It cannot read somebody else's decisions, and it will not guess at them."],
                ["A number from too little", "A market under a thousand monthly searches in your categories is left unread rather than given a percentage."],
                ["Anything it did not measure", "Every line above names the figure behind it. A finding with no measurement is not written."],
              ].map(([t, d]) => <Refusal key={t} label={t}>{d}</Refusal>)}
            </div>
          </Panel>
        </section>
      </div>
    </Shell>
  );
}
