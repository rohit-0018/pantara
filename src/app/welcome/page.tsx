import Link from "next/link";
import { MarkGrid } from "@/components/Mark";
import { Canvas } from "@/components/Canvas";
import { Statement } from "@/components/Statement";
import { BRICKS, MEMBERS } from "@/lib/seed";
import { edges } from "@/lib/network";
import { standingOf } from "@/lib/standing";
import { DOMAINS, DOMAIN_BY_ID } from "@/lib/taxonomy";
import { DOMAIN_HUE, STATE_HUE } from "@/lib/palette";
import { totalGbp, money, ago, until } from "@/lib/fmt";
import { SettledStrip } from "@/components/SettledStrip";
import { BRICK_STATES } from "@/lib/types";
import { THIN, DISTRIBUTION_FLOOR } from "@/lib/consensus";

export const dynamic = "force-dynamic";
const mfig = (v: number) => { const m = money(v); return `£${m.figure}${m.unit}`; };

/* ── THE FRONT FACE, THIRD BUILD ────────────────────────────────────────────
   Rejected twice, and the second rejection came with a measurement: the page
   painted six colours while the platform defines fifty-six, and NOT ONE of the
   twelve domain hues was on it. That was not a taste failure. I had taken the
   SYSTEM from Superlative, Superlative's system is monochrome, and inheriting a
   reference's restraint is inheriting its identity.

   ⛔ So the boundary, held this time: STRUCTURE, COMPOSITION, MOTION and CODE
   come from the references. PALETTE and TYPE come from Pantara.

   Eight angles searched. Four references opened as images.

   PRIMARY — Composer (style 5bc5e717, "Algorithmic Canvas", image opened).
     A near-neutral canvas overlaid with saturated colour blocks snapped to an
     invisible modular grid, clustered asymmetrically rather than tiled. A
     monumental display word runs straight through them, and the blocks sit over
     the letterforms in MULTIPLY, so the type takes each block's colour where
     they cross. Copy left, one pill CTA, nav reduced to text links and a single
     filled pill. Its own rule, kept: "utilise the vibrant accent colours
     primarily as large, overlapping or scattered geometric blocks, contrasting
     with the overall neutral canvas" — and "apply pill radius specifically to
     interactive elements to distinguish them as actionable".
   SECOND — Raw Materials (3b1f007e, image opened). A fixed rail of NUMBERED,
     saturated, generously rounded tiles, one per section, each its own hue, plus
     a status strip reading "you are now entering ( X )". Our rail is the twelve
     fields, and every tile is a door into that field's market.
   THIRD — The Pop Manifesto (137e85e2). Flat, high-saturation colour FIELDS used
     to separate sections, so the page moves THROUGH the palette as you scroll
     rather than sitting on one ground.

   PANTARA SUPPLIES: the twelve domain hues, the five radius tokens, Archivo for
   display, Inter for text, JetBrains Mono for figures, and the mark.

   ⛔ DELETED, per the instruction: the monolith, the Assembly, the scrim, the
   tiled dark field. Nothing invented at this desk survives onto this page.

   §INVENTED, two decisions nobody asked for:
     · the hero blocks are not decoration. Each one IS a field, and its AREA is
       set by that field's real open volume, so the colour composition is a
       live treemap of the market. The biggest block is the busiest field.
     · the door is navigable without an account. Every block and every rail tile
       is a link into that field, so a stranger can enter at Security & Audit
       rather than at the top.
   Both reversible in one commit: drop `area` from the block map for the first,
   and swap the Link for a span for the second.
   ────────────────────────────────────────────────────────────────────────── */

type SP = Record<string, string | string[] | undefined>;

export default async function Welcome({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  /* ⛔ ROUND THREE · INVENTION ② · WHICH SIDE ARE YOU ON.
     `CLAUDE.md`'s first line is "anyone can ask for anything and anyone can
     offer anything in return", and the front door had ONE door: "Get started"
     and "Look around first", neither of which asks the only question that
     matters on arrival. The twelve fields are read one way — what is open to
     take — and a person who came here to HIRE reads a board that answers
     somebody else's question.
     It is a query parameter and two real links, so the server renders the
     default complete and correct and nothing is gated behind JavaScript. An
     unknown value falls back rather than throwing, which is what `walk` rule 19
     drives every parameter to check. */
  const sideRaw = Array.isArray(sp.side) ? sp.side[0] : sp.side;
  const side: "do" | "need" = sideRaw === "need" ? "need" : "do";

  const settled = BRICKS.filter((b) => b.state === "settled");
  const open = BRICKS.filter((b) => b.state === "open");
  const paid = settled.reduce((t, b) => t + totalGbp(b.consideration), 0);
  /* §AA4 · this was every member and was labelled "with a record", while the
     home page said 59 and meant people who have actually delivered something.
     A record is deliveries. */
  const people = MEMBERS.filter((m) => !m.removed && standingOf(m.handle).delivered > 0).length;
  const E = edges();

  /* Every field, with what is actually open in it. The hero's composition is
     built from this and from nothing else. */
  const fields = DOMAINS.map((d) => {
    const mine = open.filter((b) => b.domain === d.id);
    /* the OTHER side of the same twelve rows: who has finished work here, and
       what it settled at. Zero new data — `BRICKS` and `totalGbp` are already
       imported for the first reading. */
    const done = settled.filter((b) => b.domain === d.id);
    const prices = done.map((b) => totalGbp(b.consideration)).sort((a, z) => a - z);
    const median = prices.length ? prices[Math.floor(prices.length / 2)] : 0;
    return {
      id: d.id, name: d.name,
      n: mine.length,
      gbp: mine.reduce((t, b) => t + totalGbp(b.consideration), 0),
      /* people who have actually delivered here, not people who list it */
      people: new Set(done.map((b) => b.holder).filter(Boolean)).size,
      settledN: done.length,
      median,
      hue: DOMAIN_HUE[d.id].solid,
      room: DOMAIN_HUE[d.id].room,
      deep: DOMAIN_HUE[d.id].deep,
    };
  }).sort((a, z) => z.gbp - a.gbp);

  /* §9 · two different superlatives, each read off the figure that supports it.
     `fields` is sorted by value, so `fields[0]` is the richest, never the busiest. */
  const richest = fields[0];
  const busiest = [...fields].sort((a, z) => z.n - a.n)[0];
  const deepest = [...fields].sort((a, z) => z.people - a.people || z.settledN - a.settledN)[0];
  const totalOpen = fields.reduce((t, f) => t + f.n, 0);

  /* ⛔ ROUND THREE §6 · A STRANGER COULD READ THE ENTIRE FRONT DOOR AND NEVER
     SEE ONE JOB. 900px of it held zero text elements and 34% of it was the
     hero's own sentence retyped one word at a time. Two real objects go into
     that space: what has SETTLED, moving, and what is OPEN, as rows. */
  const strip = [...settled]
    .sort((a, z) => (z.settledAt ?? 0) - (a.settledAt ?? 0))
    .slice(0, 14)
    .map((b) => {
      const h = DOMAIN_HUE[b.domain];
      return {
        code: b.code, domain: b.domain, hue: h.solid, deep: h.deep, room: h.room,
        gbp: totalGbp(b.consideration),
        label: mfig(totalGbp(b.consideration)),
        who: DOMAIN_BY_ID[b.domain]?.name ?? b.domain,
        when: b.settledAt ? ago(b.settledAt) : "",
      };
    });

  /* the eight newest open jobs, as rows in the product's own grammar. The
     ACCEPTANCE TEST leads, because it is the line no competitor's listing has
     and it is the whole argument of this product in one sentence per row. */
  const board = [...open]
    .sort((a, z) => z.postedAt - a.postedAt)
    .slice(0, 8)
    .map((b) => ({
      code: b.code, title: b.title, domain: b.domain,
      hue: DOMAIN_HUE[b.domain],
      gbp: totalGbp(b.consideration),
      due: until(b.deadline),
      test: b.criteria[0]?.text ?? null,
      tests: b.criteria.length,
    }));

  /* §13 · all eight, not `slice(0, 5)` */
  const flow = BRICK_STATES.map((st) => ({
    st, hue: STATE_HUE[st], n: BRICKS.filter((b) => b.state === st).length,
  }));

  const refusals = [
    ["You cannot close a job alone", "Two ticks close it — the holder that the work was handed over as agreed, the issuer that it works. Neither side can tick for the other, and there is no third party to appeal to."],
    ["A machine never concludes", "Automatic checks restrict, flag and queue. Removing a member and releasing held money are decisions a person takes, on a row that cannot be deleted."],
    ["Money buys capacity, never position", "No match, search result or board moves because somebody paid. No category opens."],
    ["A thin record is not priced", `Under ${THIN} settlements a field carries no median, and under ${DISTRIBUTION_FLOOR} it carries no distribution — left blank rather than given a number nobody can stand behind.`],
  ];

  return (
    <div style={{ background: "var(--color-paper)", color: "var(--color-ink)", minHeight: "100dvh" }}>

      {/* ── nav: text links and one filled pill (Composer) ───────────────── */}
      <header style={{
        position: "relative", zIndex: 30,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "20px clamp(16px, 3.4vw, 44px)",
      }}>
        <Link href="/welcome" style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
          <MarkGrid size={26} n={2} filled={[0, 3]} />
          <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: "-0.02em" }}>Pantara</span>
        </Link>
        <nav style={{ display: "flex", gap: "clamp(12px, 1.8vw, 26px)", alignItems: "center" }}>
          <Link href="/market" className="nav-wide" style={{ fontSize: 14, fontWeight: 500, color: "var(--color-ink-2)" }}>Market</Link>
          <Link href="/trust" className="nav-wide" style={{ fontSize: 14, fontWeight: 500, color: "var(--color-ink-2)" }}>How it holds</Link>
          <Link href="/" style={{ fontSize: 14, fontWeight: 500, color: "var(--color-ink-2)" }}>Sign in</Link>
          <Link href="/onboarding" style={{
            display: "inline-flex", alignItems: "center", height: 40, padding: "0 22px",
            borderRadius: "var(--r-pill)", background: "var(--color-ink)", color: "var(--color-paper)",
            fontSize: 14, fontWeight: 650,
          }}>Join</Link>
        </nav>
      </header>

      {/* ── the algorithmic canvas ───────────────────────────────────────── */}
      <Canvas
        fields={fields}
        stats={{ paid: mfig(paid), open: open.length, people, edges: E.length, settled: settled.length }}
      />

      {/* ── §AB2 · what Pantara is, read by scrolling ────────────────────
          He said the copy after the title was not relevant. This is the whole
          product in one sentence, and the way you read it IS the animation. */}
      <Statement
        stage="125vh"
        kicker="What this is"
        /* ⛔ §10 · THE ONE ACCENT THAT MATTERS NEVER FIRED. The matcher strips
           non-letters from each word before comparing, so the copy's "tick,"
           becomes "tick" — which is not "ticks". Confirmed on the rendered page:
           `both` and `record` painted brand; `tick` was plain ink. The product's
           whole argument is that nothing counts until both of you tick it, and
           that was the single word the emphasis missed. */
        accentWords={["tick", "both", "record"]}
        /* ⛔ §6 · 34% OF THE PAGE WAS THE HERO'S OWN SENTENCE, RETYPED ONE WORD
           AT A TIME. The hero says "a market for work… nothing counts until both
           of you tick it"; this said the same thing at length, 1,800px lower,
           on blank paper. The scroll-resolve mechanism is right and stays — it
           is sourced and its at-rest note is one of the better comments in the
           repo — but it now carries the thing the hero CANNOT say, which is what
           happens after the tick. */
        text="A closed row stays on both records with its price, its date and the test it passed. Nobody can delete it, nobody can edit it, and it is the only thing anyone has to read to know what you have actually done."
      />

      {/* ── what has settled, and what is open ────────────────────────────
          §6 · a stranger could read this entire page and never see one job. */}
      <section style={{ padding: "clamp(24px, 3vw, 40px) 0 0" }}>
        <div style={{ padding: "0 clamp(16px, 3.4vw, 44px)" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 18, flexWrap: "wrap", paddingBottom: 14 }}>
            <h2 className="display" style={{ fontSize: "clamp(22px, 2.6vw, 34px)", letterSpacing: "-0.03em" }}>
              {settled.length.toLocaleString("en-GB")} closed, {open.length} open right now
            </h2>
            <span style={{ fontSize: 13.5, color: "var(--color-ink-2)", maxWidth: "40ch", lineHeight: 1.5 }}>
              Every bar below is a job that closed, as wide as it settled for and in the colour of its
              field. Every row under it is one you could take today.
            </span>
          </div>
        </div>
        <SettledStrip items={strip} total={settled.length} />

        <div style={{ padding: "clamp(18px, 2.4vw, 30px) clamp(16px, 3.4vw, 44px) 0" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto" }}>
            <div className="wb-head">
              <span>job</span><span>what closing it means</span>
              <span style={{ textAlign: "right" }}>price</span>
              <span style={{ textAlign: "right" }}>due</span>
            </div>
            {board.map((b) => (
              <Link key={b.code} href={`/brick/${b.code}`} className="wb-row" style={{ ["--wb-hue" as string]: b.hue.solid, ["--wb-deep" as string]: b.hue.deep }}>
                <span className="wb-job">
                  <b className="fig">{b.code}</b>
                  <i>{b.title}</i>
                </span>
                {/* ⛔ THE ACCEPTANCE TEST LEADS. It is the line no other market's
                    listing carries, and it is this product's whole argument in
                    one sentence per row: a job is not an opinion, it is a test
                    somebody wrote down before the work started. */}
                <span className="wb-test">
                  {b.test ?? "No test written yet — this one cannot be claimed until there is."}
                  {b.tests > 1 && <em> · {b.tests - 1} more</em>}
                </span>
                <span className="fig wb-price">{mfig(b.gbp)}</span>
                <span className="fig wb-due" data-late={b.due.overdue ? "" : undefined}>{b.due.label}</span>
              </Link>
            ))}
            <div className="wb-foot">
              <span>Eight of the {open.length} open now, newest first.</span>
              <Link href="/market">See all {open.length} open →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── the rail: twelve numbered tiles, each a door (Raw Materials) ─── */}
      <section style={{ padding: "clamp(40px, 6vw, 88px) clamp(16px, 3.4vw, 44px)" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "grid", gap: 26 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 24, flexWrap: "wrap" }}>
            {/* §1 · the heading said "Twelve fields, and a price in each" over a
                grid where two of the twelve read £0. A heading is a claim and it
                has to be true of the data under it, so it counts what is there
                and names what is not. */}
            <h2 className="display" style={{ fontSize: "clamp(28px, 4.2vw, 58px)", letterSpacing: "-0.03em", maxWidth: "15ch" }}>
              {side === "need"
                ? `Twelve fields. ${fields.filter((f) => f.people > 0).length} have somebody who has finished work in them`
                : fields.filter((f) => f.n > 0).length === fields.length
                ? "Twelve fields, and a price in each"
                : `Twelve fields. ${fields.filter((f) => f.n > 0).length} have work in them today`}
            </h2>
            <span style={{ fontSize: 14, color: "var(--color-ink-2)", maxWidth: "34ch", lineHeight: 1.5 }}>
              Every colour on this page is a field. Open one and you are in its market — no account, no
              form, nothing hidden until you sign. An empty one opens the Workshop instead, because the
              answer to a field with no work in it is somebody posting the first job.
            </span>
          </div>

          {/* ⛔ INVENTION ② · THE SWITCH DOES NOT NAVIGATE — IT RE-READS.
              Two real links so the whole thing works with no JavaScript and the
              server renders the default complete. The board is the same twelve
              rows either way; what changes is the question they answer. */}
          <div className="wsw" role="group" aria-label="Which side of the market you are on">
            <Link href="/welcome?side=do" className="wsw-opt" data-on={side === "do" ? "" : undefined} aria-current={side === "do" ? "true" : undefined}>
              I can do something
              <i>what is open to take</i>
            </Link>
            <Link href="/welcome?side=need" className="wsw-opt" data-on={side === "need" ? "" : undefined} aria-current={side === "need" ? "true" : undefined}>
              I need something
              <i>who has finished work here, and at what price</i>
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(188px, 1fr))", gap: 12 }}>
            {fields.map((f, i) => (
              <Link key={f.id}
                href={side === "need"
                  ? (f.people === 0 ? `/make?t=make&d=${f.id}` : `/network?m=fields`)
                  : (f.n === 0 ? `/make?t=make&d=${f.id}` : `/market?d=${f.id}`)}
                aria-label={side === "need"
                  ? (f.people === 0
                      ? `${f.name} — nobody has finished work here yet, post the first job`
                      : `${f.name} — ${f.people} people with settled work, ${f.settledN} settled`)
                  : (f.n === 0
                      ? `${f.name} — nothing open yet, post the first job`
                      : `${f.name} — ${f.n} jobs open, ${mfig(f.gbp)}`)}
                className="rail-tile" style={{
                /* ⛔ ROUND NINE · white on a domain SOLID measured 2.22:1 for
                   Design and 2.36:1 for Introductions — the twelve fields are a
                   ladder of lightnesses and the pale end cannot carry white.
                   Each tile takes its field's own `deep` as ink on its `room`,
                   which is the rule everywhere else in the product and reads as
                   twelve coloured cards either way. */
                background: f.room, color: f.deep,
                borderRadius: "var(--r-card)", padding: "16px 18px 18px",
                display: "grid", gap: 4, alignContent: "space-between", minHeight: 148,
              }}>
                {/* ⛔ ROUND THREE · MY OWN ROUND-TWO FIX, CAUGHT BY THE LENS I
                    WROTE AFTER IT. I reached for `opacity` to make a secondary
                    line quieter on the tile's `room` ground. Opacity on the INK
                    is a contrast change and the old lens could not see it —
                    composited, these read 3.25:1 to 3.53:1 against a floor of
                    4.5. A quieter line is a different colour, not a faded one. */}
                <span className="fig" style={{ fontSize: 11.5, fontWeight: 700, color: f.deep }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span style={{ display: "grid", gap: 6 }}>
                  <span className="display" style={{ fontSize: 21, lineHeight: 1.08, letterSpacing: "-0.02em" }}>{f.name}</span>
                  {/* ⛔ ROUND THREE §1 · TWO OF THE TWELVE FIELDS HAVE NO WORK
                      IN THEM AND BOTH WERE SOLD AS DOORS. Measured at HEAD:
                      Growth `£0 · 0 open` and Compliance `£0 · 0 open`, each a
                      <Link> into an empty result, each announcing its own
                      emptiness eighteen pixels under a heading that reads
                      "Twelve fields, and a price in each" and a line that reads
                      "Open one and you are in its market". The heading is false
                      for two of twelve ON THE PAGE THAT PRINTS IT.
                      ⛔ And it is not a one-off: round two measured Growth at
                      "£53.1k · 4 open", so the seed has moved since and ANY field
                      can empty at any time. SYSTEM-9 §⑤ rule 5 — an empty state
                      says what fills it and who fills it. `£0` says neither, so
                      an empty field stops selling a market it has not got and
                      offers the thing a person can actually do about it. */}
                  {side === "need" ? (
                    /* ⛔ AND THE REFUSAL IS A CONDITION ON THE READ, not a
                       caption over one that already happened (standing rule 7).
                       A field with fewer settlements than the floor does not get
                       a price with a disclaimer under it — it gets no price, and
                       the clause that withheld it, by name and by number. */
                    f.people === 0 ? (
                      <span style={{ display: "grid", gap: 3 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 650, lineHeight: 1.35 }}>Nobody has finished work here yet</span>
                        <span style={{ fontSize: 11.5, fontWeight: 600, lineHeight: 1.35 }}>Post the first job →</span>
                      </span>
                    ) : f.settledN < THIN ? (
                      <span style={{ display: "grid", gap: 3 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 650, lineHeight: 1.35 }}>
                          {f.people} {f.people === 1 ? "person" : "people"}, {f.settledN} settled
                        </span>
                        <span style={{ fontSize: 11.5, fontWeight: 600, lineHeight: 1.35 }}>
                          Under {THIN} settlements, so no median →
                        </span>
                      </span>
                    ) : (
                      <span style={{ display: "grid", gap: 3 }}>
                        <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                          <span className="fig" style={{ fontSize: 15, fontWeight: 700 }}>{mfig(f.median)}</span>
                          <span style={{ fontSize: 12, fontWeight: 600, color: f.deep }}>median</span>
                        </span>
                        <span style={{ fontSize: 11.5, fontWeight: 600 }}>
                          {f.people} {f.people === 1 ? "person" : "people"} · {f.settledN} settled
                          {f.settledN < DISTRIBUTION_FLOOR && ", no spread"}
                        </span>
                      </span>
                    )
                  ) : f.n === 0 ? (
                    <span style={{ display: "grid", gap: 3 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 650, lineHeight: 1.35 }}>Nothing open here yet</span>
                      <span style={{ fontSize: 11.5, fontWeight: 600, lineHeight: 1.35 }}>
                        Be the first to post one →
                      </span>
                    </span>
                  ) : (
                  <span style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                    <span className="fig" style={{ fontSize: 15, fontWeight: 700 }}>{mfig(f.gbp)}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: f.deep }}>{f.n} open</span>
                  </span>
                  )}
                </span>
              </Link>
            ))}
          </div>

          {/* the strip Raw Materials runs under its rail, pointed at the record */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18,
            background: "var(--color-ink)", color: "var(--color-paper)",
            borderRadius: "var(--r-pill)", padding: "11px 22px", flexWrap: "wrap",
          }}>
            {/* ⛔ ROUND THREE §9 · "THE BUSIEST FIELD" WAS THE WRONG FIELD, AND
                THE FIGURE BESIDE IT MEANT NOTHING. Rendered verbatim: "You are
                now entering ( Capital ) — the busiest field on the record today
                12 / 12". `fields` is sorted by VALUE, so `fields[0]` is the most
                valuable: Capital carries 6 open jobs and £4.56m; Protocol
                Engineering carries 16. And `12 / 12` is twelve of twelve fields
                existing — a figure with no question behind it, on the page that
                teaches a stranger how this product states figures.
                SYSTEM-9 §⑤ rule 3: a figure carries its denominator. Both
                superlatives are now read off the data that supports them, and
                the number counts what is actually open. */}
            {/* the strip follows the reading too — in the hiring reading the
                busiest field is the one with the most people who have actually
                finished something, which is a different field and a different
                claim. A control that changes twelve rows and leaves the sentence
                under them answering the other question is half a control. */}
            <span style={{ fontSize: 13, fontWeight: 600 }}>
              {side === "need"
                ? `You are now entering ( ${deepest.name} ) — ${deepest.people} people have finished work in it, more than any other field`
                : `You are now entering ( ${busiest.name} ) — ${busiest.n} of the ${totalOpen} jobs open right now are in it, more than any other field`}
            </span>
            <span className="fig" style={{ fontSize: 12, color: "var(--color-paper)" }}>
              {side === "need"
                ? `${deepest.settledN} settled, median ${mfig(deepest.median)}`
                : richest.id === busiest.id
                ? `£${mfig(busiest.gbp).slice(1)} on the table`
                : `${richest.name} is the biggest at ${mfig(richest.gbp)}`}
            </span>
          </div>
        </div>
      </section>

      {/* ── a saturated field, Pop Manifesto: the five states ────────────── */}
      {/* ⛔ ROUND THREE §7 · THE TWO SATURATED BANDS ARE ROOMS AND DID NOT SAY
          SO. Both were full-bleed fields of one colour with 0px corners, and
          `--r-room` — the 40px radius SYSTEM-9's grammar reserves for exactly
          this — was used ZERO times on the page. This is the one page a stranger
          reads the grammar from, and it broke it twice. The bands keep their
          saturation (the Pop Manifesto reference is about colour, not about
          bleeding to the viewport edge) and take the radius the rest of the
          product would give them. */}
      <section style={{ padding: "0 clamp(16px, 3.4vw, 44px)" }}>
      <div style={{ maxWidth: 1400, margin: "0 auto", background: DOMAIN_HUE.TK.solid, color: "var(--color-ink)", borderRadius: "var(--r-room)", padding: "clamp(44px, 6.5vw, 96px) clamp(20px, 3.4vw, 44px)" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "grid", gap: 32 }}>
          <div style={{ display: "grid", gap: 12, maxWidth: 760 }}>
            <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase" }}>How a job travels</span>
            {/* ⛔ ROUND THREE §13 · "FIVE STATES, AND NO OTHERS" WAS FALSE, AND
                THE PAGE CONTRADICTED IT 600px LOWER. `BRICK_STATES.slice(0, 5)`
                against EIGHT in `types.ts` — `disputed`, `expired` and
                `returned` were simply cut, and the refusals band below then
                asserted "there is no third party to appeal to" while
                `palette.ts` glosses disputed as "the two sides disagree, money
                is frozen". On a page headed "The refusals are the product", a
                false absolute is the most expensive line on it. All eight are
                shown: five are the path a job takes and three are the ways it
                ends without settling, which is a more honest thing to put on a
                front door than a lifecycle with the failures deleted. */}
            <h2 className="display" style={{ fontSize: "clamp(30px, 5vw, 70px)", letterSpacing: "-0.035em", lineHeight: 1 }}>
              {flow.length} states, and no others
            </h2>
            <p style={{ fontSize: 16, lineHeight: 1.5, maxWidth: "48ch" }}>
              A job is posted with a price, a deadline and a test. It is held, delivered, and then both
              parties tick. Nothing counts until the other side agrees it works — and the last three are
              the ways that does not happen, because a lifecycle with its failures removed is a brochure.
            </p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(178px, 1fr))", gap: 10 }}>
            {flow.map(({ st, hue, n }, i) => (
              <div key={st} style={{
                background: "var(--color-ink)", color: "var(--color-paper)",
                borderRadius: "var(--r-sm)", padding: "18px 18px 20px",
                display: "grid", gap: 10, alignContent: "space-between", minHeight: 158,
              }}>
                <span className="fig" style={{ fontSize: 11.5, fontWeight: 700, color: "rgba(255,255,255,.72)" }}>{String(i + 1).padStart(2, "0")}</span>
                <span style={{ display: "grid", gap: 8 }}>
                  <span aria-hidden style={{ width: 34, height: 6, borderRadius: "var(--r-pill)", background: hue.solid, display: "block" }} />
                  <span className="display" style={{ fontSize: 22, letterSpacing: "-0.02em" }}>{hue.label}</span>
                  {/* ⛔ "solid fills, deep writes" IS A RULE ABOUT A LIGHT
                      GROUND. This card is `--color-ink`. The solid read 3.73:1
                      and `deep` made it worse (2.51) — on a dark ground it is
                      `room` that writes. I reached for `deep` by reflex and the
                      lens caught it in one run, which is the argument for
                      having the lens. */}
                  <span className="fig" style={{ fontSize: 14, fontWeight: 700, color: hue.room }}>{n} right now</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      </section>

      {/* ── the refusals, on ink ─────────────────────────────────────────── */}
      <section style={{ padding: "clamp(28px, 4vw, 52px) clamp(16px, 3.4vw, 44px) 0" }}>
      <div style={{ maxWidth: 1400, margin: "0 auto", background: "var(--color-ink)", color: "var(--color-paper)", borderRadius: "var(--r-room)", padding: "clamp(44px, 6.5vw, 96px) clamp(20px, 3.4vw, 44px)" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "grid", gap: 32 }}>
          <div style={{ display: "grid", gap: 12, maxWidth: 780 }}>
            <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: DOMAIN_HUE.GR.solid }}>
              What it refuses to do
            </span>
            <h2 className="display" style={{ fontSize: "clamp(30px, 5vw, 70px)", letterSpacing: "-0.035em", lineHeight: 1 }}>
              The refusals are the product
            </h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(268px, 1fr))", gap: 12 }}>
            {refusals.map(([t, d], i) => {
              const tint = [DOMAIN_HUE.SC, DOMAIN_HUE.IN, DOMAIN_HUE.FE, DOMAIN_HUE.CP][i].solid;
              return (
                <div key={t} style={{
                  borderRadius: "var(--r-sm)", padding: "20px 20px 22px",
                  background: "rgba(255,255,255,.05)", display: "grid", gap: 10, alignContent: "start",
                }}>
                  <span aria-hidden style={{ width: 28, height: 28, borderRadius: "var(--r-xs)", background: tint, display: "block" }} />
                  <span className="display" style={{ fontSize: 19, lineHeight: 1.16, letterSpacing: "-0.015em" }}>{t}</span>
                  <span style={{ fontSize: 13.5, lineHeight: 1.5, color: "rgba(255,255,255,.66)" }}>{d}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      </section>

      {/* ── the close ────────────────────────────────────────────────────── */}
      <section style={{ padding: "clamp(52px, 8vw, 120px) clamp(16px, 3.4vw, 44px)" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "grid", gap: 26, justifyItems: "start" }}>
          <h2 className="display" style={{ fontSize: "clamp(34px, 6.4vw, 92px)", letterSpacing: "-0.04em", lineHeight: 0.98, maxWidth: "13ch" }}>
            Say what you want. Take what you want.
          </h2>
          <p style={{ fontSize: 17, color: "var(--color-ink-2)", lineHeight: 1.5, maxWidth: "46ch" }}>
            Six answers and you have a record. Everything after that is work other people can see you
            finished.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/onboarding" style={{
              display: "inline-flex", alignItems: "center", gap: 10, height: 52, padding: "0 30px",
              borderRadius: "var(--r-pill)", background: "var(--color-ink)", color: "var(--color-paper)",
              fontSize: 15.5, fontWeight: 650,
            }}>Start with six answers <span aria-hidden>→</span></Link>
            <Link href="/market" style={{
              display: "inline-flex", alignItems: "center", height: 52, padding: "0 28px",
              borderRadius: "var(--r-pill)", background: "var(--color-surface)", color: "var(--color-ink)",
              fontSize: 15.5, fontWeight: 650,
            }}>Look around first</Link>
          </div>
        </div>
      </section>

      <footer style={{ borderTop: "1px solid var(--color-line)", padding: "22px clamp(16px, 3.4vw, 44px)" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", justifyContent: "space-between", gap: 18, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>Pantara · a market where the record is the product</span>
          <span className="fig" style={{ fontSize: 12.5, color: "var(--color-ink-3)" }}>{settled.length} settled · {people} members</span>
        </div>
      </footer>
    </div>
  );
}
